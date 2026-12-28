import type {
  EdgeworkState,
  SharedBombState,
  TurnTheKeyState,
  UserProfile,
} from '../types/copilot';
import { createEmptyEdgework } from './mergeState';

function nextStamp(prev: SharedBombState, actorId: string) {
  const ts = prev.lamportClock + 1;
  return { ts, stamp: { updatedAt: ts, updatedBy: actorId } };
}

export function claimToggleAction(
  prev: SharedBombState,
  moduleId: string,
  profile: UserProfile,
): SharedBombState {
  const cur = prev.modules[moduleId] ?? {
    status: 'open' as const,
    claimedById: null,
    claimedByName: null,
    activeOnBomb: true,
    updatedAt: 0,
  };
  if (cur.status === 'solved') return prev;
  const releasing = cur.status === 'claimed' && cur.claimedById === profile.clientId;
  const { ts, stamp } = nextStamp(prev, profile.clientId);
  return {
    ...prev,
    lamportClock: ts,
    modules: {
      ...prev.modules,
      [moduleId]: {
        ...cur,
        status: releasing ? 'open' : 'claimed',
        claimedById: releasing ? null : profile.clientId,
        claimedByName: releasing ? null : profile.name,
        ...stamp,
      },
    },
  };
}

export function solveToggleAction(
  prev: SharedBombState,
  moduleId: string,
  actorId: string,
  actorName?: string,
): SharedBombState {
  const cur = prev.modules[moduleId] ?? {
    status: 'open' as const,
    claimedById: null,
    claimedByName: null,
    activeOnBomb: true,
    updatedAt: 0,
  };
  const nextSolved = cur.status !== 'solved';
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    modules: {
      ...prev.modules,
      [moduleId]: {
        ...cur,
        status: nextSolved ? 'solved' : 'open',
        claimedById: null,
        claimedByName: null,
        solvedById: nextSolved ? actorId : null,
        solvedByName: nextSolved ? (actorName ?? cur.claimedByName ?? null) : null,
        ...stamp,
      },
    },
  };
}

export function toggleVanillaActiveAction(
  prev: SharedBombState,
  moduleId: string,
  actorId: string,
): SharedBombState {
  const cur = prev.modules[moduleId] ?? {
    status: 'open' as const,
    claimedById: null,
    claimedByName: null,
    activeOnBomb: false,
    updatedAt: 0,
  };
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    modules: {
      ...prev.modules,
      [moduleId]: {
        ...cur,
        activeOnBomb: !cur.activeOnBomb,
        ...stamp,
      },
    },
  };
}

export function updateSouvenirNoteAction(
  prev: SharedBombState,
  moduleId: string,
  text: string,
  actorId: string,
): SharedBombState {
  if ((prev.souvenir[moduleId]?.text ?? '') === text) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    souvenir: {
      ...prev.souvenir,
      [moduleId]: { text, ...stamp },
    },
  };
}

export function updateNeedyAction(
  prev: SharedBombState,
  value: string,
  actorId: string,
): SharedBombState {
  if (prev.needyName.value === value) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    needyName: { value, ...stamp },
  };
}

export function updateEdgeworkAction(
  prev: SharedBombState,
  updater: (ew: EdgeworkState) => EdgeworkState,
  actorId: string,
): SharedBombState {
  const nextEw = updater(prev.edgework);
  if (nextEw === prev.edgework) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    edgework: { ...nextEw, ...stamp },
  };
}

export function clearEdgeworkAction(prev: SharedBombState, actorId: string): SharedBombState {
  const { ts } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    edgework: createEmptyEdgework(ts, actorId),
  };
}

export function updateNotesAction(
  prev: SharedBombState,
  text: string,
  actorId: string,
): SharedBombState {
  if (prev.notes.text === text) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    notes: { text, ...stamp },
  };
}

export function changeStrikesAction(
  prev: SharedBombState,
  delta: number,
  actorId: string,
): SharedBombState {
  const nextCount = Math.max(0, Math.min(10, prev.strikes.count + delta));
  if (nextCount === prev.strikes.count) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    strikes: { count: nextCount, ...stamp },
  };
}

export function fmnToggleAutoAction(
  prev: SharedBombState,
  autoCalc: boolean,
  actorId: string,
): SharedBombState {
  if (prev.fmn.autoCalc === autoCalc) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    fmn: { ...prev.fmn, autoCalc, ...stamp },
  };
}

export function fmnSetDisplayAction(
  prev: SharedBombState,
  stageNumber: number,
  digit: number | null,
  actorId: string,
): SharedBombState {
  const existing = prev.fmn.stages[stageNumber] ?? {
    displayDigit: null,
    manualCalcDigit: null,
    updatedAt: 0,
  };
  if (existing.displayDigit === digit) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    fmn: {
      ...prev.fmn,
      stages: {
        ...prev.fmn.stages,
        [stageNumber]: { ...existing, displayDigit: digit, ...stamp },
      },
    },
  };
}

export function fmnSetManualAction(
  prev: SharedBombState,
  stageNumber: number,
  digit: number | null,
  actorId: string,
): SharedBombState {
  const existing = prev.fmn.stages[stageNumber] ?? {
    displayDigit: null,
    manualCalcDigit: null,
    updatedAt: 0,
  };
  if (existing.manualCalcDigit === digit) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    fmn: {
      ...prev.fmn,
      stages: {
        ...prev.fmn.stages,
        [stageNumber]: { ...existing, manualCalcDigit: digit, ...stamp },
      },
    },
  };
}

export function fmnDeleteLastAction(prev: SharedBombState, actorId: string): SharedBombState {
  const filled = Object.keys(prev.fmn.stages)
    .map(Number)
    .filter((n) => {
      const st = prev.fmn.stages[n];
      return (
        Number.isInteger(n) &&
        (typeof st?.displayDigit === 'number' ||
          (!prev.fmn.autoCalc && typeof st?.manualCalcDigit === 'number'))
      );
    })
    .sort((a, b) => a - b);
  if (filled.length === 0) return prev;
  const last = filled[filled.length - 1];
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    fmn: {
      ...prev.fmn,
      stages: {
        ...prev.fmn.stages,
        [last]: { displayDigit: null, manualCalcDigit: null, ...stamp },
      },
      checkedCount: Math.min(prev.fmn.checkedCount, Math.max(0, last - 1)),
      ...stamp,
    },
  };
}

export function fmnSetCheckedAction(
  prev: SharedBombState,
  count: number,
  actorId: string,
): SharedBombState {
  const nextCount = Math.max(0, count);
  if (prev.fmn.checkedCount === nextCount) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    fmn: { ...prev.fmn, checkedCount: nextCount, ...stamp },
  };
}

export function fmnClearAction(prev: SharedBombState, actorId: string): SharedBombState {
  const keys = Object.keys(prev.fmn.stages);
  if (keys.length === 0 && prev.fmn.checkedCount === 0) return prev;
  const { ts, stamp } = nextStamp(prev, actorId);
  const cleared: SharedBombState['fmn']['stages'] = {};
  for (const k of keys) {
    cleared[Number(k)] = { displayDigit: null, manualCalcDigit: null, ...stamp };
  }
  return {
    ...prev,
    lamportClock: ts,
    fmn: {
      ...prev.fmn,
      stages: cleared,
      checkedCount: 0,
      ...stamp,
    },
  };
}

/**
 * Enforces canonical Turn the Keys ordering:
 * - Turning Right Key off automatically turns Left Key off (cannot have Left turned without Right).
 */
export function toggleRightKeyAction(prev: SharedBombState, actorId: string): SharedBombState {
  const nextRight = !prev.turnTheKeys.rightTurned;
  const nextLeft = nextRight ? prev.turnTheKeys.leftTurned : false;
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    turnTheKeys: {
      rightTurned: nextRight,
      leftTurned: nextLeft,
      ...stamp,
    },
  };
}

/** Cannot mark Left Key turned until Right Key is already turned. */
export function toggleLeftKeyAction(prev: SharedBombState, actorId: string): SharedBombState {
  if (!prev.turnTheKeys.rightTurned && !prev.turnTheKeys.leftTurned) {
    return prev;
  }
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    turnTheKeys: {
      ...prev.turnTheKeys,
      leftTurned: !prev.turnTheKeys.leftTurned,
      ...stamp,
    },
  };
}

export function updateTurnTheKeyAction(
  prev: SharedBombState,
  patch: Partial<Pick<TurnTheKeyState, 'targetTime' | 'turned'>>,
  actorId: string,
): SharedBombState {
  const nextTarget = patch.targetTime ?? prev.turnTheKey.targetTime;
  const nextTurned = patch.turned ?? prev.turnTheKey.turned;
  if (
    nextTarget === prev.turnTheKey.targetTime &&
    nextTurned === prev.turnTheKey.turned
  ) {
    return prev;
  }
  const { ts, stamp } = nextStamp(prev, actorId);
  return {
    ...prev,
    lamportClock: ts,
    turnTheKey: {
      targetTime: nextTarget,
      turned: nextTurned,
      ...stamp,
    },
  };
}
