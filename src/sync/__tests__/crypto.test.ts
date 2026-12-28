import { describe, expect, it } from 'vitest';
import { decryptJson, deriveRoomSecrets, encryptJson } from '../crypto';

describe('E2EE crypto (pure JS, no crypto.subtle required)', () => {
  it('encrypts and decrypts JSON roundtrip with matching roomId & password', () => {
    const { channelTag, encKey } = deriveRoomSecrets('BOMB-7K3Q', 'SECRET99');
    expect(channelTag).toMatch(/^[0-9a-f]{64}$/);
    expect(encKey.length).toBe(32);

    const payload = { type: 'state', nested: { serial: 'Q32EG9', arr: [1, 2, 3] } };
    const encrypted = encryptJson(encKey, payload);
    expect(encrypted).not.toContain('Q32EG9');

    const dec = decryptJson(encKey, encrypted);
    expect(dec.ok).toBe(true);
    if (dec.ok) {
      expect(dec.data).toEqual(payload);
    }
  });

  it('produces same channelTag for same roomId regardless of password, but rejects wrong key', () => {
    const right = deriveRoomSecrets('BOMB-TEST', 'PASS1');
    const wrong = deriveRoomSecrets('BOMB-TEST', 'PASS2');

    expect(right.channelTag).toBe(wrong.channelTag);

    const encrypted = encryptJson(right.encKey, { hello: 'team' });
    const decWrong = decryptJson(wrong.encKey, encrypted);
    expect(decWrong).toEqual({ ok: false, reason: 'wrong_key' });
  });

  it('detects tampered ciphertext and malformed strings', () => {
    const { encKey } = deriveRoomSecrets('BOMB-TAMP', 'KEY123');
    const encrypted = encryptJson(encKey, { a: 1 });
    const flipped = encrypted.slice(0, -2) + (encrypted.endsWith('AA') ? 'BB' : 'AA');
    expect(decryptJson(encKey, flipped).ok).toBe(false);
    expect(decryptJson(encKey, 'not-valid')).toEqual({ ok: false, reason: 'invalid_format' });
  });
});
