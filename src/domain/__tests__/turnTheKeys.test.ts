import { describe, expect, it } from 'vitest';
import { evaluateTurnTheKeys } from '../turnTheKeys';
import { createInitialBombState } from '../mergeState';
import { CENTURION_MODULES } from '../../data/centurionModules';

describe('evaluateTurnTheKeys', () => {
  it('ignores inactive vanilla modules and blocks rightAfter/leftAfter initially', () => {
    const state = createInitialBombState(CENTURION_MODULES);
    const ev = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);

    // Vanilla 'Wires' is inactive by default so must NOT appear in rightMissing
    expect(ev.rightMissing.some((m) => m.name === 'Wires')).toBe(false);
    expect(ev.rightReady).toBe(false);
    expect(ev.leftReady).toBe(false);

    // 'Astrology' (rightAfter) and 'Cryptography' (leftAfter) are blocked
    const astrology = CENTURION_MODULES.find((m) => m.name === 'Astrology')!;
    const crypto = CENTURION_MODULES.find((m) => m.name === 'Cryptography')!;
    expect(ev.blockedModuleIds.has(astrology.id)).toBe(true);
    expect(ev.blockedModuleIds.has(crypto.id)).toBe(true);
  });

  it('marks Right Key ready when all active rightBefore modules are solved', () => {
    const state = createInitialBombState(CENTURION_MODULES);
    const ev0 = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    for (const m of ev0.rightBeforeModules) {
      state.modules[m.id] = { ...state.modules[m.id], status: 'solved', updatedAt: 1 };
    }
    const ev1 = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    expect(ev1.rightReady).toBe(true);
    expect(ev1.leftReady).toBe(false);
  });

  it('keeps Left Key blocked until Right Key is turned even if leftBefore are solved', () => {
    const state = createInitialBombState(CENTURION_MODULES);
    const ev0 = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    for (const m of ev0.leftBeforeModules) {
      state.modules[m.id] = { ...state.modules[m.id], status: 'solved', updatedAt: 1 };
    }
    const evNoRight = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    expect(evNoRight.leftReady).toBe(false);

    // Turning Right Key unlocks rightAfter and makes Left Key ready
    state.turnTheKeys = { rightTurned: true, leftTurned: false, updatedAt: 2 };
    const evWithRight = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    expect(evWithRight.leftReady).toBe(true);
    const astrology = CENTURION_MODULES.find((m) => m.name === 'Astrology')!;
    expect(evWithRight.blockedModuleIds.has(astrology.id)).toBe(false);
  });

  it('flags solved-before-key violations', () => {
    const state = createInitialBombState(CENTURION_MODULES);
    const plumbing = CENTURION_MODULES.find((m) => m.name === 'Plumbing')!;
    state.modules[plumbing.id] = { ...state.modules[plumbing.id], status: 'solved', updatedAt: 1 };
    const ev = evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES);
    expect(ev.violatedModuleIds.has(plumbing.id)).toBe(true);
  });
});
