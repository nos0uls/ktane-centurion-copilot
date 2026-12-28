import { describe, expect, it } from 'vitest';
import {
  createInitialBombState,
  isValidSharedState,
  mergeSharedState,
} from '../mergeState';
import { CENTURION_MODULES } from '../../data/centurionModules';

describe('mergeSharedState (Lamport LWW)', () => {
  it('merges concurrent edits to different modules, FMN stages, and Souvenir notes without clobbering', () => {
    const modA = CENTURION_MODULES[0].id;
    const modB = CENTURION_MODULES[1].id;

    const local = createInitialBombState(CENTURION_MODULES);
    local.lamportClock = 3;
    local.modules[modA] = {
      status: 'claimed',
      claimedById: 'a',
      claimedByName: 'Alice',
      activeOnBomb: true,
      updatedAt: 1,
      updatedBy: 'a',
    };
    local.fmn.stages[1] = { displayDigit: 4, manualCalcDigit: null, updatedAt: 2, updatedBy: 'a' };
    local.souvenir[modA] = { text: 'red', updatedAt: 3, updatedBy: 'a' };

    const remote = createInitialBombState(CENTURION_MODULES);
    remote.lamportClock = 3;
    remote.modules[modB] = {
      status: 'solved',
      claimedById: null,
      claimedByName: null,
      activeOnBomb: true,
      updatedAt: 1,
      updatedBy: 'b',
    };
    remote.fmn.stages[2] = { displayDigit: 7, manualCalcDigit: null, updatedAt: 2, updatedBy: 'b' };
    remote.souvenir[modB] = { text: 'blue', updatedAt: 3, updatedBy: 'b' };

    const merged = mergeSharedState(local, remote);

    expect(merged.modules[modA].claimedByName).toBe('Alice');
    expect(merged.modules[modB].status).toBe('solved');
    expect(merged.fmn.stages[1].displayDigit).toBe(4);
    expect(merged.fmn.stages[2].displayDigit).toBe(7);
    expect(merged.souvenir[modA].text).toBe('red');
    expect(merged.souvenir[modB].text).toBe('blue');
  });

  it('breaks equal Lamport timestamps deterministically using updatedBy (clientId)', () => {
    const modA = CENTURION_MODULES[0].id;
    const local = createInitialBombState(CENTURION_MODULES);
    local.modules[modA] = {
      status: 'claimed',
      claimedById: 'aaa',
      claimedByName: 'Alice',
      activeOnBomb: true,
      updatedAt: 5,
      updatedBy: 'aaa',
    };

    const remote = createInitialBombState(CENTURION_MODULES);
    remote.modules[modA] = {
      status: 'solved',
      claimedById: null,
      claimedByName: null,
      activeOnBomb: true,
      updatedAt: 5,
      updatedBy: 'zzz',
    };

    // 'zzz' > 'aaa' deterministically regardless of merge order
    expect(mergeSharedState(local, remote).modules[modA].status).toBe('solved');
    expect(mergeSharedState(remote, local).modules[modA].status).toBe('solved');
  });

  it('returns the exact same reference when remote brings no new changes', () => {
    const local = createInitialBombState(CENTURION_MODULES);
    const same = createInitialBombState(CENTURION_MODULES);
    expect(mergeSharedState(local, same)).toBe(local);
  });

  it('resets wholesale when remote resetEpoch is higher', () => {
    const modA = CENTURION_MODULES[0].id;
    const local = createInitialBombState(CENTURION_MODULES, 1);
    local.modules[modA] = {
      status: 'solved',
      claimedById: null,
      claimedByName: null,
      activeOnBomb: true,
      updatedAt: 50,
      updatedBy: 'aaa',
    };

    const remote = createInitialBombState(CENTURION_MODULES, 2);
    const merged = mergeSharedState(local, remote);
    expect(merged.resetEpoch).toBe(2);
    expect(merged.modules[modA].status).toBe('open');
  });
});

describe('isValidSharedState', () => {
  it('accepts valid v2 initial state', () => {
    expect(isValidSharedState(createInitialBombState(CENTURION_MODULES))).toBe(true);
  });

  it('rejects malformed payloads safely', () => {
    expect(isValidSharedState(null)).toBe(false);
    expect(isValidSharedState({ version: 1 })).toBe(false);
    expect(
      isValidSharedState({
        version: 2,
        resetEpoch: 0,
        lamportClock: 0,
        edgework: {},
        strikes: {},
        needyName: {},
        modules: [],
        fmn: {},
        souvenir: {},
        turnTheKeys: {},
        turnTheKey: {},
        notes: {},
      }),
    ).toBe(false);

    const badDigit = createInitialBombState(CENTURION_MODULES);
    badDigit.fmn.stages[1] = { displayDigit: 12, manualCalcDigit: null, updatedAt: 1 };
    expect(isValidSharedState(badDigit)).toBe(false);

    const badModule = createInitialBombState(CENTURION_MODULES);
    (badModule.modules as Record<string, unknown>).oops = { status: 'hacked' };
    expect(isValidSharedState(badModule)).toBe(false);
  });
});
