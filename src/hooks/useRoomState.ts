import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ModuleDefinition,
  PeerPresence,
  SharedBombState,
  SyncStatus,
  TabId,
  UserProfile,
} from '../types/copilot';
import {
  generateRoomCode,
  normalizeRoomCode,
  normalizeRoomPassword,
} from '../domain/constants';
import { createInitialBombState, mergeSharedState } from '../domain/mergeState';
import { NostrWssRoomSync } from '../sync/roomSync';
import {
  loadRoomPassword,
  loadRoomState,
  loadUserProfile,
  saveRoomPassword,
  saveRoomState,
  saveUserProfile,
} from '../sync/storage';

interface RoomCoords {
  roomId: string;
  password: string;
}

function writeHashCoords(roomId: string, password: string): void {
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.delete('room');
  nextUrl.hash = `room=${encodeURIComponent(roomId)}&key=${encodeURIComponent(password)}`;
  window.history.replaceState({}, '', nextUrl.toString());
}

function getInitialRoomCoords(): RoomCoords {
  const hashStr = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashStr);
  const queryParams = new URLSearchParams(window.location.search);

  const rawRoom = hashParams.get('room') ?? queryParams.get('room') ?? '';
  const normalizedRoom = normalizeRoomCode(rawRoom);

  if (normalizedRoom.length >= 3) {
    const rawKey = hashParams.get('key');
    const password = rawKey
      ? normalizeRoomPassword(rawKey)
      : loadRoomPassword(normalizedRoom);
    saveRoomPassword(normalizedRoom, password);
    writeHashCoords(normalizedRoom, password);
    return { roomId: normalizedRoom, password };
  }

  const roomId = generateRoomCode();
  const password = loadRoomPassword(roomId);
  writeHashCoords(roomId, password);
  return { roomId, password };
}

export function useRoomState(catalog: ModuleDefinition[], activeTab: TabId) {
  const [coords, setCoords] = useState<RoomCoords>(() => getInitialRoomCoords());
  const [profile, setProfileState] = useState<UserProfile>(() => loadUserProfile());
  const [state, setState] = useState<SharedBombState>(() =>
    loadRoomState(coords.roomId, catalog),
  );
  const [peers, setPeers] = useState<PeerPresence[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [relayCount, setRelayCount] = useState<{ open: number; total: number }>({
    open: 0,
    total: 4,
  });
  const [wrongPassword, setWrongPassword] = useState(false);

  const stateRef = useRef<SharedBombState>(state);
  const syncRef = useRef<NostrWssRoomSync | null>(null);
  const profileRef = useRef<UserProfile>(profile);
  const activeTabRef = useRef<TabId>(activeTab);

  stateRef.current = state;
  profileRef.current = profile;
  activeTabRef.current = activeTab;

  // Persist to localStorage whenever state reference actually changes
  useEffect(() => {
    saveRoomState(coords.roomId, state);
  }, [coords.roomId, state]);

  // Connect/reconnect encrypted Nostr WSS room
  useEffect(() => {
    const adapter = new NostrWssRoomSync(() => stateRef.current, {
      onRemoteState: (remote) => {
        const merged = mergeSharedState(stateRef.current, remote);
        if (merged === stateRef.current) return;
        stateRef.current = merged;
        setState(merged);
      },
      onPeersChange: (nextPeers) => {
        setPeers(nextPeers);
      },
      onStatusChange: (status, info) => {
        setSyncStatus(status);
        setSyncError(info.error);
        setRelayCount({ open: info.openRelays, total: info.totalRelays });
        setWrongPassword(info.wrongPassword);
      },
    });
    syncRef.current = adapter;
    adapter.connect(coords.roomId, coords.password, profileRef.current, activeTabRef.current);

    return () => {
      adapter.disconnect();
      if (syncRef.current === adapter) {
        syncRef.current = null;
      }
    };
  }, [coords.roomId, coords.password]);

  // Broadcast presence when profile or active tab changes
  useEffect(() => {
    syncRef.current?.broadcastPresence(profile, activeTab);
  }, [profile.name, profile.color, activeTab]);

  // Side-effect-free React state updates (safe under StrictMode)
  const updateState = useCallback(
    (updater: (prev: SharedBombState) => SharedBombState, immediate = true) => {
      const prev = stateRef.current;
      const next = updater(prev);
      if (next === prev) return;
      stateRef.current = next;
      setState(next);
      syncRef.current?.broadcastState(next, immediate);
    },
    [],
  );

  const updateProfile = useCallback((patch: Partial<Omit<UserProfile, 'clientId'>>) => {
    setProfileState((prev) => {
      const cleaned: UserProfile = {
        ...prev,
        ...patch,
        name: (patch.name ?? prev.name).trim().slice(0, 24) || 'Эксперт',
      };
      saveUserProfile(cleaned);
      return cleaned;
    });
  }, []);

  const switchRoom = useCallback(
    (rawRoomId: string, rawPassword?: string) => {
      const roomId = normalizeRoomCode(rawRoomId) || generateRoomCode();
      const password =
        rawPassword !== undefined && rawPassword.trim().length > 0
          ? normalizeRoomPassword(rawPassword)
          : loadRoomPassword(roomId);
      saveRoomPassword(roomId, password);
      writeHashCoords(roomId, password);

      if (roomId !== coords.roomId) {
        const loaded = loadRoomState(roomId, catalog);
        stateRef.current = loaded;
        setState(loaded);
      }
      setCoords({ roomId, password });
    },
    [catalog, coords.roomId],
  );

  const resetBomb = useCallback(() => {
    updateState(
      (prev) => createInitialBombState(catalog, prev.resetEpoch + 1),
      true,
    );
  }, [catalog, updateState]);

  const getInviteUrl = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    url.hash = `room=${encodeURIComponent(coords.roomId)}&key=${encodeURIComponent(coords.password)}`;
    return url.toString();
  }, [coords.roomId, coords.password]);

  return {
    roomId: coords.roomId,
    roomPassword: coords.password,
    profile,
    state,
    peers,
    syncStatus,
    syncError,
    relayCount,
    wrongPassword,
    updateState,
    updateProfile,
    switchRoom,
    resetBomb,
    getInviteUrl,
  };
}
