import { describe, expect, it } from 'vitest';
import {
  claimToggleAction,
  fmnDeleteLastAction,
  fmnSetManualAction,
  solveToggleAction,
  toggleLeftKeyAction,
  toggleRightKeyAction,
} from '../bombActions';
import { createInitialBombState } from '../mergeState';
import { CENTURION_MODULES } from '../../data/centurionModules';
import type { UserProfile } from '../../types/copilot';

const alice: UserProfile = {
  clientId: 'client-aaa',
  name: 'Эксперт',
  color: '#38bdf8',
  uiMode: 'simple',
  welcomeDismissed: true,
};

const bob: UserProfile = {
  clientId: 'client-bbb',
  name: 'Эксперт', // intentionally identical display name!
  color: '#fbbf24',
  uiMode: 'simple',
  welcomeDismissed: true,
};

describe('bombActions', () => {
  it('tracks claims by clientId so identical nicknames do not collide', () => {
    const modId = CENTURION_MODULES[0].id;
    let state = createInitialBombState(CENTURION_MODULES);

    state = claimToggleAction(state, modId, alice);
    expect(state.modules[modId].claimedById).toBe('client-aaa');
    expect(state.lamportClock).toBe(1);

    // Bob has the same display name, so clicking claim takes over instead of releasing Alice's claim
    state = claimToggleAction(state, modId, bob);
    expect(state.modules[modId].status).toBe('claimed');
    expect(state.modules[modId].claimedById).toBe('client-bbb');

    // Bob clicking again releases his own claim
    state = claimToggleAction(state, modId, bob);
    expect(state.modules[modId].status).toBe('open');
    expect(state.modules[modId].claimedById).toBeNull();
  });

  it('tracks solvedById when solving and clears it when re-opening', () => {
    const modId = CENTURION_MODULES[0].id;
    let state = createInitialBombState(CENTURION_MODULES);
    state = solveToggleAction(state, modId, alice.clientId, alice.name);
    expect(state.modules[modId].solvedById).toBe(alice.clientId);
    expect(state.modules[modId].solvedByName).toBe(alice.name);

    state = solveToggleAction(state, modId, bob.clientId, bob.name);
    expect(state.modules[modId].status).toBe('open');
    expect(state.modules[modId].solvedById).toBeNull();
  });

  it('returns exact same reference on no-op actions', () => {
    const modId = CENTURION_MODULES[0].id;
    let state = createInitialBombState(CENTURION_MODULES);
    state = solveToggleAction(state, modId, alice.clientId);

    const afterClaimSolved = claimToggleAction(state, modId, alice);
    expect(afterClaimSolved).toBe(state);

    const afterLeftBeforeRight = toggleLeftKeyAction(state, alice.clientId);
    expect(afterLeftBeforeRight).toBe(state);
  });

  it('enforces Turn the Keys valid transitions', () => {
    let state = createInitialBombState(CENTURION_MODULES);
    expect(toggleLeftKeyAction(state, alice.clientId).turnTheKeys.leftTurned).toBe(false);

    state = toggleRightKeyAction(state, alice.clientId);
    expect(state.turnTheKeys.rightTurned).toBe(true);

    state = toggleLeftKeyAction(state, alice.clientId);
    expect(state.turnTheKeys.leftTurned).toBe(true);

    // Un-turning Right automatically un-turns Left
    state = toggleRightKeyAction(state, alice.clientId);
    expect(state.turnTheKeys.rightTurned).toBe(false);
    expect(state.turnTheKeys.leftTurned).toBe(false);
  });

  it('deletes manual-only FMN stages cleanly', () => {
    let state = createInitialBombState(CENTURION_MODULES);
    state = { ...state, fmn: { ...state.fmn, autoCalc: false } };
    state = fmnSetManualAction(state, 1, 7, alice.clientId);
    state = fmnDeleteLastAction(state, alice.clientId);
    expect(state.fmn.stages[1].manualCalcDigit).toBeNull();
  });
});
