import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, randomBytes } from '@noble/hashes/utils.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface RoomSecrets {
  channelTag: string;
  encKey: Uint8Array;
}

/**
 * Derives an opaque public channel tag (from roomId only) and an E2EE key
 * (from password + roomId). Pure JS — works on plain HTTP LAN without crypto.subtle!
 *
 * Separating channelTag and encKey allows teammates with the same roomId but
 * a wrong password to see a clear "Неверный пароль комнаты" error.
 */
export function deriveRoomSecrets(roomId: string, password: string): RoomSecrets {
  const normRoom = roomId.trim().toUpperCase();
  const normPass = password.trim();

  const channelTag = bytesToHex(sha256(encoder.encode(`ktane-centurion-v2-room:${normRoom}`)));
  const encKey = pbkdf2(
    sha256,
    encoder.encode(normPass),
    encoder.encode(`ktane-centurion-v2-salt:${normRoom}`),
    { c: 10_000, dkLen: 32 },
  );

  return { channelTag, encKey };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function encryptJson(encKey: Uint8Array, payload: unknown): string {
  const plaintext = encoder.encode(JSON.stringify(payload));
  const nonce = randomBytes(24);
  const cipher = xchacha20poly1305(encKey, nonce);
  const ciphertext = cipher.encrypt(plaintext);

  const combined = new Uint8Array(nonce.length + ciphertext.length);
  combined.set(nonce, 0);
  combined.set(ciphertext, nonce.length);
  return bytesToBase64(combined);
}

export type DecryptResult =
  | { ok: true; data: unknown }
  | { ok: false; reason: 'invalid_format' | 'wrong_key' };

export function decryptJson(encKey: Uint8Array, encoded: string): DecryptResult {
  if (typeof encoded !== 'string' || encoded.length < 32) {
    return { ok: false, reason: 'invalid_format' };
  }

  let combined: Uint8Array;
  try {
    combined = base64ToBytes(encoded);
  } catch {
    return { ok: false, reason: 'invalid_format' };
  }

  if (combined.length <= 24 + 16) {
    return { ok: false, reason: 'invalid_format' };
  }

  const nonce = combined.subarray(0, 24);
  const ciphertext = combined.subarray(24);

  try {
    const cipher = xchacha20poly1305(encKey, nonce);
    const plaintext = cipher.decrypt(ciphertext);
    const data: unknown = JSON.parse(decoder.decode(plaintext));
    return { ok: true, data };
  } catch {
    return { ok: false, reason: 'wrong_key' };
  }
}
