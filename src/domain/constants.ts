import type { IndicatorName, PortType, TabId } from '../types/copilot';

export const INDICATOR_NAMES: IndicatorName[] = [
  'SND',
  'CLR',
  'CAR',
  'IND',
  'FRQ',
  'SIG',
  'NSA',
  'MSA',
  'TRN',
  'BOB',
  'FRK',
];

export const PORT_LABELS: Record<PortType, string> = {
  dvid: 'DVI-D',
  parallel: 'Parallel',
  ps2: 'PS/2',
  rj45: 'RJ-45',
  serial: 'Serial',
  rca: 'Stereo RCA',
};

export const PORT_TYPES: PortType[] = ['dvid', 'parallel', 'ps2', 'rj45', 'serial', 'rca'];

export const PEER_COLORS = [
  '#38bdf8', // sky
  '#fbbf24', // amber
  '#34d399', // emerald
  '#f472b6', // pink
  '#a78bfa', // violet
  '#fb923c', // orange
];

export const TABS: Array<{ id: TabId; label: string; shortcut: string }> = [
  { id: 'modules', label: 'Модули', shortcut: 'Alt+1' },
  { id: 'edgework', label: 'Edgework', shortcut: 'Alt+2' },
  { id: 'fmn', label: 'Forget Me Not', shortcut: 'Alt+3' },
  { id: 'souvenir', label: 'Souvenir', shortcut: 'Alt+4' },
  { id: 'ttk', label: 'Ключи (TTK)', shortcut: 'Alt+5' },
];

export const SCRATCHPAD_TEMPLATE = `=== EDGEWORK PREP (Centurion) ===
Turn the Key: время = __:__
Turn the Keys: прав. ключ / лев. ключ

Two Bits: init = __
3D Maze: R=__ C=__ dir=__
Perspective Pegs: seq = __
Caesar: shift = __
Tic Tac Toe: start row = __
Mod vs Humanity: __
Follow the Leader: __
Minesweeper: __
`;

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomFromAlphabet(length: number): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function generateRoomCode(): string {
  return `BOMB-${randomFromAlphabet(4)}`;
}

export function generateRoomPassword(): string {
  return randomFromAlphabet(6);
}

export function generateClientId(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function normalizeRoomPassword(raw: string): string {
  return raw.trim().slice(0, 64);
}

export function pickPeerColor(seed?: string): string {
  if (!seed) {
    return PEER_COLORS[Math.floor(Math.random() * PEER_COLORS.length)];
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PEER_COLORS[hash % PEER_COLORS.length];
}
