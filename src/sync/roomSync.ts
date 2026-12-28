import { finalizeEvent, generateSecretKey } from 'nostr-tools/pure';
import type {
  PeerPresence,
  SharedBombState,
  SyncStatus,
  TabId,
  UserProfile,
} from '../types/copilot';
import { isValidSharedState } from '../domain/mergeState';
import { decryptJson, deriveRoomSecrets, encryptJson, type RoomSecrets } from './crypto';

export const DEFAULT_RELAYS = [
  'wss://relay.primal.net',
  'wss://relay.snort.social',
  'wss://nos.lol',
  'wss://relay.damus.io',
];

const EPHEMERAL_KIND = 21077;
const HEARTBEAT_MS = 10_000;
const PEER_EXPIRE_MS = 32_000;
const MAX_SEEN_IDS = 500;
const RECONNECT_STEPS_MS = [1500, 3000, 6000, 12_000];

interface PresenceEnvelope {
  clientId: string;
  name: string;
  color: string;
  activeTab: TabId;
}

type WireEnvelope =
  | { type: 'hello'; clientId: string; presence: PresenceEnvelope }
  | { type: 'presence'; clientId: string; presence: PresenceEnvelope }
  | { type: 'state'; clientId: string; state: SharedBombState }
  | { type: 'bye'; clientId: string };

export interface RoomSyncCallbacks {
  onRemoteState: (state: SharedBombState, clientId: string) => void;
  onPeersChange: (peers: PeerPresence[]) => void;
  onStatusChange: (
    status: SyncStatus,
    info: { openRelays: number; totalRelays: number; error: string | null; wrongPassword: boolean },
  ) => void;
}

/**
 * Isolated transport interface — E2EE Nostr WSS relays (zero WebRTC, zero own server).
 * Works over port 443 WSS on GitHub Pages, mobile 4G, behind VPN, and plain HTTP LAN.
 */
export interface RoomSyncAdapter {
  connect: (roomId: string, password: string, profile: UserProfile, activeTab: TabId) => void;
  broadcastState: (state: SharedBombState, immediate?: boolean) => void;
  broadcastPresence: (profile: UserProfile, activeTab: TabId) => void;
  disconnect: () => void;
}

interface RelaySlot {
  url: string;
  ws: WebSocket | null;
  isOpen: boolean;
  retries: number;
  reconnectTimer: number | null;
}

export class NostrWssRoomSync implements RoomSyncAdapter {
  private relays: RelaySlot[] = [];
  private secretKey: Uint8Array = generateSecretKey();
  private secrets: RoomSecrets | null = null;
  private getCurrentState: () => SharedBombState;
  private callbacks: RoomSyncCallbacks;
  private peers = new Map<string, PeerPresence>();
  private seenIds = new Set<string>();
  private lastProfile: UserProfile | null = null;
  private lastTab: TabId = 'modules';
  private active = false;
  private wrongPassword = false;
  private debounceTimer: number | null = null;
  private pendingState: SharedBombState | null = null;
  private heartbeatTimer: number | null = null;
  private subId = 'ktane-sub';
  private unloadHandler: (() => void) | null = null;

  constructor(
    getCurrentState: () => SharedBombState,
    callbacks: RoomSyncCallbacks,
    private relayUrls: string[] = DEFAULT_RELAYS,
  ) {
    this.getCurrentState = getCurrentState;
    this.callbacks = callbacks;
  }

  connect(roomId: string, password: string, profile: UserProfile, activeTab: TabId): void {
    this.disconnect();
    this.active = true;
    this.wrongPassword = false;
    this.lastProfile = profile;
    this.lastTab = activeTab;
    this.secretKey = generateSecretKey();
    this.secrets = deriveRoomSecrets(roomId, password);
    this.subId = `kt-${Math.random().toString(36).slice(2, 10)}`;

    this.emitStatus(null);

    this.relays = this.relayUrls.map((url) => ({
      url,
      ws: null,
      isOpen: false,
      retries: 0,
      reconnectTimer: null,
    }));

    for (const slot of this.relays) {
      this.openRelay(slot);
    }

    this.heartbeatTimer = window.setInterval(() => {
      if (!this.active) return;
      this.pruneStalePeers();
      if (this.lastProfile) {
        this.publish({
          type: 'presence',
          clientId: this.lastProfile.clientId,
          presence: this.makePresence(this.lastProfile, this.lastTab),
        });
      }
    }, HEARTBEAT_MS);

    this.unloadHandler = () => {
      this.flushPendingState();
      if (this.lastProfile) {
        this.publish({ type: 'bye', clientId: this.lastProfile.clientId });
      }
    };
    window.addEventListener('beforeunload', this.unloadHandler);
  }

  private openRelay(slot: RelaySlot): void {
    if (!this.active || !this.secrets) return;

    try {
      const ws = new WebSocket(slot.url);
      slot.ws = ws;

      ws.onopen = () => {
        if (!this.active || slot.ws !== ws || !this.secrets) {
          ws.close();
          return;
        }
        slot.isOpen = true;
        slot.retries = 0;

        ws.send(
          JSON.stringify([
            'REQ',
            this.subId,
            { kinds: [EPHEMERAL_KIND], '#t': [this.secrets.channelTag] },
          ]),
        );

        this.emitStatus(null);

        if (this.lastProfile) {
          // Announce arrival so existing teammates immediately send back latest state
          this.sendToSlot(slot, {
            type: 'hello',
            clientId: this.lastProfile.clientId,
            presence: this.makePresence(this.lastProfile, this.lastTab),
          });
        }
      };

      ws.onmessage = (event) => {
        if (!this.active) return;
        this.handleRawMessage(String(event.data));
      };

      ws.onerror = () => {
        // onclose always follows and handles reconnection cleanly
      };

      ws.onclose = () => {
        if (slot.ws !== ws) return;
        slot.ws = null;
        slot.isOpen = false;
        if (!this.active) return;
        this.emitStatus(null);
        this.scheduleReconnect(slot);
      };
    } catch (err) {
      console.warn(`[wss] Failed to open relay ${slot.url}:`, err);
      slot.ws = null;
      slot.isOpen = false;
      this.emitStatus(null);
      this.scheduleReconnect(slot);
    }
  }

  private scheduleReconnect(slot: RelaySlot): void {
    if (!this.active || slot.reconnectTimer !== null) return;
    const delay =
      RECONNECT_STEPS_MS[Math.min(slot.retries, RECONNECT_STEPS_MS.length - 1)];
    slot.retries++;
    slot.reconnectTimer = window.setTimeout(() => {
      slot.reconnectTimer = null;
      this.openRelay(slot);
    }, delay);
  }

  private handleRawMessage(raw: string): void {
    if (!this.secrets || !this.lastProfile) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (!Array.isArray(parsed) || parsed[0] !== 'EVENT') return;
    const ev = parsed[2] as Record<string, unknown> | undefined;
    if (!ev || typeof ev.id !== 'string' || typeof ev.content !== 'string') return;
    if (ev.kind !== EPHEMERAL_KIND) return;

    if (this.seenIds.has(ev.id)) return;
    this.seenIds.add(ev.id);
    if (this.seenIds.size > MAX_SEEN_IDS) {
      const first = this.seenIds.values().next().value;
      if (first) this.seenIds.delete(first);
    }

    const dec = decryptJson(this.secrets.encKey, ev.content);
    if (!dec.ok) {
      if (dec.reason === 'wrong_key' && !this.wrongPassword) {
        this.wrongPassword = true;
        this.emitStatus(
          'В этой комнате обнаружены сообщения, но пароль не подходит. Проверь пароль комнаты.',
        );
      }
      return;
    }

    const env = dec.data as Partial<WireEnvelope> | null;
    if (!env || typeof env !== 'object' || typeof env.clientId !== 'string') return;
    if (env.clientId === this.lastProfile.clientId) return;

    if (this.wrongPassword) {
      this.wrongPassword = false;
      this.emitStatus(null);
    }

    if (env.type === 'bye') {
      this.peers.delete(env.clientId);
      this.emitPeers();
      return;
    }

    if ((env.type === 'hello' || env.type === 'presence') && env.presence) {
      this.upsertPeer(env.presence);
      if (env.type === 'hello') {
        // Reply with our current bomb state & presence so the newcomer syncs right away
        this.publish({
          type: 'state',
          clientId: this.lastProfile.clientId,
          state: this.getCurrentState(),
        });
        this.publish({
          type: 'presence',
          clientId: this.lastProfile.clientId,
          presence: this.makePresence(this.lastProfile, this.lastTab),
        });
      }
      return;
    }

    if (env.type === 'state' && isValidSharedState(env.state)) {
      this.callbacks.onRemoteState(env.state, env.clientId);
    }
  }

  private upsertPeer(p: PresenceEnvelope): void {
    if (typeof p.clientId !== 'string' || typeof p.name !== 'string' || typeof p.color !== 'string') {
      return;
    }
    this.peers.set(p.clientId, {
      clientId: p.clientId,
      name: p.name.slice(0, 24),
      color: p.color,
      activeTab: p.activeTab,
      lastSeen: Date.now(),
    });
    this.emitPeers();
  }

  private pruneStalePeers(): void {
    const cutoff = Date.now() - PEER_EXPIRE_MS;
    let removed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (peer.lastSeen < cutoff) {
        this.peers.delete(id);
        removed = true;
      }
    }
    if (removed) this.emitPeers();
  }

  private makePresence(profile: UserProfile, activeTab: TabId): PresenceEnvelope {
    return {
      clientId: profile.clientId,
      name: profile.name,
      color: profile.color,
      activeTab,
    };
  }

  private signEnvelope(envelope: WireEnvelope): string | null {
    if (!this.secrets) return null;
    try {
      const content = encryptJson(this.secrets.encKey, envelope);
      const ev = finalizeEvent(
        {
          kind: EPHEMERAL_KIND,
          created_at: Math.floor(Date.now() / 1000),
          tags: [['t', this.secrets.channelTag]],
          content,
        },
        this.secretKey,
      );
      this.seenIds.add(ev.id);
      return JSON.stringify(['EVENT', ev]);
    } catch (err) {
      console.error('[wss] Failed to sign/encrypt envelope:', err);
      return null;
    }
  }

  private sendToSlot(slot: RelaySlot, envelope: WireEnvelope): void {
    if (!slot.isOpen || !slot.ws) return;
    const frame = this.signEnvelope(envelope);
    if (!frame) return;
    try {
      slot.ws.send(frame);
    } catch (err) {
      console.warn(`[wss] Send failed on ${slot.url}:`, err);
    }
  }

  private publish(envelope: WireEnvelope): void {
    const openSlots = this.relays.filter((r) => r.isOpen && r.ws);
    if (openSlots.length === 0) return;
    const frame = this.signEnvelope(envelope);
    if (!frame) return;
    for (const slot of openSlots) {
      try {
        slot.ws?.send(frame);
      } catch (err) {
        console.warn(`[wss] Broadcast failed on ${slot.url}:`, err);
      }
    }
  }

  private flushPendingState(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.pendingState && this.lastProfile) {
      const st = this.pendingState;
      this.pendingState = null;
      this.publish({
        type: 'state',
        clientId: this.lastProfile.clientId,
        state: st,
      });
    }
  }

  broadcastState(state: SharedBombState, immediate = false): void {
    if (!this.active || !this.lastProfile) return;
    if (immediate) {
      this.pendingState = state;
      this.flushPendingState();
      return;
    }
    this.pendingState = state;
    if (this.debounceTimer === null) {
      this.debounceTimer = window.setTimeout(() => {
        this.flushPendingState();
      }, 150);
    }
  }

  broadcastPresence(profile: UserProfile, activeTab: TabId): void {
    this.lastProfile = profile;
    this.lastTab = activeTab;
    if (!this.active) return;
    this.publish({
      type: 'presence',
      clientId: profile.clientId,
      presence: this.makePresence(profile, activeTab),
    });
  }

  disconnect(): void {
    this.flushPendingState();
    if (this.active && this.lastProfile) {
      this.publish({ type: 'bye', clientId: this.lastProfile.clientId });
    }
    this.active = false;

    if (this.unloadHandler) {
      window.removeEventListener('beforeunload', this.unloadHandler);
      this.unloadHandler = null;
    }

    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    for (const slot of this.relays) {
      if (slot.reconnectTimer !== null) {
        window.clearTimeout(slot.reconnectTimer);
        slot.reconnectTimer = null;
      }
      if (slot.ws) {
        const ws = slot.ws;
        slot.ws = null;
        slot.isOpen = false;
        try {
          ws.close();
        } catch {
          // ignore close errors
        }
      }
    }
    this.relays = [];
    this.seenIds.clear();
    this.peers.clear();
    this.emitPeers();
  }

  private emitPeers(): void {
    this.callbacks.onPeersChange(Array.from(this.peers.values()));
  }

  private emitStatus(customError: string | null): void {
    const openRelays = this.relays.filter((r) => r.isOpen).length;
    const totalRelays = this.relays.length || this.relayUrls.length;
    let status: SyncStatus;
    let error: string | null = customError;

    if (this.wrongPassword) {
      status = 'error';
      error =
        customError ??
        'Неверный пароль комнаты — сообщения зашифрованы другим ключом.';
    } else if (openRelays > 0) {
      status = 'synced';
    } else if (this.relays.some((r) => r.retries >= 2)) {
      status = 'error';
      error =
        customError ??
        'Не удалось подключиться к WSS-реле. Проверь интернет или VPN.';
    } else {
      status = 'connecting';
    }

    this.callbacks.onStatusChange(status, {
      openRelays,
      totalRelays,
      error,
      wrongPassword: this.wrongPassword,
    });
  }
}
