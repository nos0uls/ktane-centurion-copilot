import type { ModuleDefinition, SharedBombState, UserProfile } from '../types/copilot';
import {
  generateClientId,
  generateRoomPassword,
  pickPeerColor,
} from '../domain/constants';
import { createInitialBombState, isValidSharedState } from '../domain/mergeState';

const ROOM_KEY_PREFIX = 'ktane-copilot:v2:room:';
const ROOM_PASS_PREFIX = 'ktane-copilot:v2:pass:';
const PROFILE_KEY = 'ktane-copilot:v2:profile';

export function loadRoomState(roomId: string, catalog: ModuleDefinition[]): SharedBombState {
  const key = `${ROOM_KEY_PREFIX}${roomId}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createInitialBombState(catalog);
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSharedState(parsed)) {
      console.warn(`[storage] Invalid saved state for room "${roomId}", resetting cleanly.`);
      return createInitialBombState(catalog);
    }
    const base = createInitialBombState(catalog, parsed.resetEpoch);
    return {
      ...base,
      ...parsed,
      edgework: {
        ...base.edgework,
        ...parsed.edgework,
        indicators: { ...base.edgework.indicators, ...parsed.edgework.indicators },
        ports: { ...base.edgework.ports, ...parsed.edgework.ports },
      },
      fmn: {
        ...base.fmn,
        ...parsed.fmn,
        stages: { ...parsed.fmn.stages },
      },
      modules: { ...base.modules, ...parsed.modules },
      souvenir: { ...parsed.souvenir },
    };
  } catch (err) {
    console.error(`[storage] Failed to load room "${roomId}":`, err);
    return createInitialBombState(catalog);
  }
}

export function saveRoomState(roomId: string, state: SharedBombState): void {
  const key = `${ROOM_KEY_PREFIX}${roomId}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch (err) {
    console.error(`[storage] Failed to save room "${roomId}":`, err);
  }
}

export function loadRoomPassword(roomId: string): string {
  const key = `${ROOM_PASS_PREFIX}${roomId}`;
  try {
    const saved = window.localStorage.getItem(key);
    if (saved && saved.trim().length > 0) return saved.trim();
  } catch (err) {
    console.error(`[storage] Failed to load password for room "${roomId}":`, err);
  }
  const generated = generateRoomPassword();
  saveRoomPassword(roomId, generated);
  return generated;
}

export function saveRoomPassword(roomId: string, password: string): void {
  const key = `${ROOM_PASS_PREFIX}${roomId}`;
  try {
    window.localStorage.setItem(key, password.trim());
  } catch (err) {
    console.error(`[storage] Failed to save password for room "${roomId}":`, err);
  }
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      const name =
        typeof parsed.name === 'string' && parsed.name.trim().length > 0
          ? parsed.name.trim().slice(0, 24)
          : `Эксперт ${Math.floor(10 + Math.random() * 89)}`;
      return {
        clientId:
          typeof parsed.clientId === 'string' && parsed.clientId.length >= 8
            ? parsed.clientId
            : generateClientId(),
        name,
        color: typeof parsed.color === 'string' ? parsed.color : pickPeerColor(name),
        uiMode: parsed.uiMode === 'full' ? 'full' : 'simple',
        welcomeDismissed: Boolean(parsed.welcomeDismissed),
      };
    }
  } catch (err) {
    console.error('[storage] Failed to load user profile:', err);
  }
  const fallbackName = `Эксперт ${Math.floor(10 + Math.random() * 89)}`;
  const profile: UserProfile = {
    clientId: generateClientId(),
    name: fallbackName,
    color: pickPeerColor(fallbackName),
    uiMode: 'simple',
    welcomeDismissed: false,
  };
  saveUserProfile(profile);
  return profile;
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('[storage] Failed to save user profile:', err);
  }
}
