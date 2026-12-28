import type {
  EdgeworkState,
  FmnStageEntry,
  IndicatorName,
  IndicatorState,
  LwwStamp,
  ModuleDefinition,
  ModuleRuntimeState,
  PortType,
  SharedBombState,
  SouvenirNoteEntry,
} from '../types/copilot';
import { INDICATOR_NAMES, PORT_TYPES } from './constants';

export function createEmptyEdgework(updatedAt = 0, updatedBy?: string): EdgeworkState {
  const indicators = {} as Record<IndicatorName, IndicatorState>;
  for (const ind of INDICATOR_NAMES) indicators[ind] = 'none';

  const ports = {} as Record<PortType, number>;
  for (const p of PORT_TYPES) ports[p] = 0;

  return {
    serial: '',
    aaBatteries: 0,
    dBatteries: 0,
    indicators,
    ports,
    emptyPlates: 0,
    updatedAt,
    updatedBy,
  };
}

export function createInitialBombState(
  catalog: ModuleDefinition[],
  resetEpoch = 0,
): SharedBombState {
  const modules: Record<string, ModuleRuntimeState> = {};
  for (const mod of catalog) {
    modules[mod.id] = {
      status: 'open',
      claimedById: null,
      claimedByName: null,
      activeOnBomb: mod.origin === 'modded',
      updatedAt: 0,
    };
  }

  return {
    version: 2,
    resetEpoch,
    lamportClock: 0,
    edgework: createEmptyEdgework(0),
    strikes: { count: 0, updatedAt: 0 },
    needyName: { value: '', updatedAt: 0 },
    modules,
    fmn: {
      autoCalc: true,
      stages: {},
      checkedCount: 0,
      updatedAt: 0,
    },
    souvenir: {},
    turnTheKeys: {
      rightTurned: false,
      leftTurned: false,
      updatedAt: 0,
    },
    turnTheKey: {
      targetTime: '',
      turned: false,
      updatedAt: 0,
    },
    notes: { text: '', updatedAt: 0 },
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isValidStamp(v: Record<string, unknown>): boolean {
  if (!isFiniteNum(v.updatedAt)) return false;
  if (v.updatedBy !== undefined && typeof v.updatedBy !== 'string') return false;
  return true;
}

function isValidIndicatorState(v: unknown): v is IndicatorState {
  return v === 'none' || v === 'lit' || v === 'unlit';
}

function isNullableDigit(v: unknown): v is number | null {
  return v === null || (isFiniteNum(v) && Number.isInteger(v) && v >= 0 && v <= 9);
}

/** Strict deep runtime validation so malformed peer messages or corrupt storage never crash the UI. */
export function isValidSharedState(value: unknown): value is SharedBombState {
  if (!isPlainObject(value)) return false;
  if (value.version !== 2) return false;
  if (!isFiniteNum(value.resetEpoch) || value.resetEpoch < 0) return false;
  if (!isFiniteNum(value.lamportClock) || value.lamportClock < 0) return false;

  // edgework
  if (!isPlainObject(value.edgework)) return false;
  const ew = value.edgework;
  if (!isValidStamp(ew)) return false;
  if (typeof ew.serial !== 'string') return false;
  if (!isFiniteNum(ew.aaBatteries) || !isFiniteNum(ew.dBatteries) || !isFiniteNum(ew.emptyPlates)) {
    return false;
  }
  if (!isPlainObject(ew.indicators) || !isPlainObject(ew.ports)) return false;
  for (const ind of INDICATOR_NAMES) {
    if (!isValidIndicatorState(ew.indicators[ind])) return false;
  }
  for (const p of PORT_TYPES) {
    if (!isFiniteNum(ew.ports[p])) return false;
  }

  // strikes / needyName / notes
  if (!isPlainObject(value.strikes) || !isValidStamp(value.strikes) || !isFiniteNum(value.strikes.count)) {
    return false;
  }
  if (!isPlainObject(value.needyName) || !isValidStamp(value.needyName) || typeof value.needyName.value !== 'string') {
    return false;
  }
  if (!isPlainObject(value.notes) || !isValidStamp(value.notes) || typeof value.notes.text !== 'string') {
    return false;
  }

  // turnTheKeys / turnTheKey
  if (
    !isPlainObject(value.turnTheKeys) ||
    !isValidStamp(value.turnTheKeys) ||
    typeof value.turnTheKeys.rightTurned !== 'boolean' ||
    typeof value.turnTheKeys.leftTurned !== 'boolean'
  ) {
    return false;
  }
  if (
    !isPlainObject(value.turnTheKey) ||
    !isValidStamp(value.turnTheKey) ||
    typeof value.turnTheKey.targetTime !== 'string' ||
    typeof value.turnTheKey.turned !== 'boolean'
  ) {
    return false;
  }

  // modules
  if (!isPlainObject(value.modules)) return false;
  for (const entry of Object.values(value.modules)) {
    if (!isPlainObject(entry) || !isValidStamp(entry)) return false;
    if (entry.status !== 'open' && entry.status !== 'claimed' && entry.status !== 'solved') {
      return false;
    }
    if (entry.claimedById !== null && typeof entry.claimedById !== 'string') return false;
    if (entry.claimedByName !== null && typeof entry.claimedByName !== 'string') return false;
    if (
      entry.solvedById !== undefined &&
      entry.solvedById !== null &&
      typeof entry.solvedById !== 'string'
    ) {
      return false;
    }
    if (
      entry.solvedByName !== undefined &&
      entry.solvedByName !== null &&
      typeof entry.solvedByName !== 'string'
    ) {
      return false;
    }
    if (typeof entry.activeOnBomb !== 'boolean') return false;
  }

  // fmn
  if (!isPlainObject(value.fmn) || !isValidStamp(value.fmn)) return false;
  if (typeof value.fmn.autoCalc !== 'boolean' || !isFiniteNum(value.fmn.checkedCount)) {
    return false;
  }
  if (!isPlainObject(value.fmn.stages)) return false;
  for (const [k, st] of Object.entries(value.fmn.stages)) {
    const idx = Number(k);
    if (!Number.isInteger(idx) || idx < 1) return false;
    if (!isPlainObject(st) || !isValidStamp(st)) return false;
    if (!isNullableDigit(st.displayDigit) || !isNullableDigit(st.manualCalcDigit)) return false;
  }

  // souvenir
  if (!isPlainObject(value.souvenir)) return false;
  for (const entry of Object.values(value.souvenir)) {
    if (!isPlainObject(entry) || !isValidStamp(entry) || typeof entry.text !== 'string') {
      return false;
    }
  }

  return true;
}

/** Deterministic Lamport LWW comparator with clientId lexicographical tie-breaker. */
export function isRemoteNewer(local: LwwStamp, remote: LwwStamp): boolean {
  if (remote.updatedAt !== local.updatedAt) {
    return remote.updatedAt > local.updatedAt;
  }
  const rBy = remote.updatedBy ?? '';
  const lBy = local.updatedBy ?? '';
  return rBy > lBy;
}

function pickNewer<T extends LwwStamp>(local: T, remote: T): T {
  return isRemoteNewer(local, remote) ? remote : local;
}

/**
 * Pure per-record Lamport LWW merge for serverless encrypted WSS sync.
 * Immune to device wall-clock skew; returns exact `local` reference on no-op.
 */
export function mergeSharedState(
  local: SharedBombState,
  remote: SharedBombState,
): SharedBombState {
  if (remote.resetEpoch > local.resetEpoch) return remote;
  if (remote.resetEpoch < local.resetEpoch) return local;

  let changed = false;
  const maxClock = Math.max(local.lamportClock, remote.lamportClock);
  if (maxClock !== local.lamportClock) changed = true;

  const edgework = pickNewer(local.edgework, remote.edgework);
  if (edgework !== local.edgework) changed = true;

  const strikes = pickNewer(local.strikes, remote.strikes);
  if (strikes !== local.strikes) changed = true;

  const needyName = pickNewer(local.needyName, remote.needyName);
  if (needyName !== local.needyName) changed = true;

  const turnTheKeys = pickNewer(local.turnTheKeys, remote.turnTheKeys);
  if (turnTheKeys !== local.turnTheKeys) changed = true;

  const turnTheKey = pickNewer(local.turnTheKey, remote.turnTheKey);
  if (turnTheKey !== local.turnTheKey) changed = true;

  const notes = pickNewer(local.notes, remote.notes);
  if (notes !== local.notes) changed = true;

  let modules = local.modules;
  for (const [id, rMod] of Object.entries(remote.modules)) {
    const lMod = modules[id];
    const picked = lMod ? pickNewer(lMod, rMod) : rMod;
    if (picked !== lMod) {
      if (modules === local.modules) modules = { ...local.modules };
      modules[id] = picked;
      changed = true;
    }
  }

  let stages: Record<number, FmnStageEntry> = local.fmn.stages;
  for (const [k, rStage] of Object.entries(remote.fmn.stages)) {
    const idx = Number(k);
    const lStage = stages[idx];
    const picked = lStage ? pickNewer(lStage, rStage) : rStage;
    if (picked !== lStage) {
      if (stages === local.fmn.stages) stages = { ...local.fmn.stages };
      stages[idx] = picked;
      changed = true;
    }
  }

  const fmnMetaNewer = isRemoteNewer(local.fmn, remote.fmn);
  if (fmnMetaNewer) changed = true;

  let souvenir: Record<string, SouvenirNoteEntry> = local.souvenir;
  for (const [id, rNote] of Object.entries(remote.souvenir)) {
    const lNote = souvenir[id];
    const picked = lNote ? pickNewer(lNote, rNote) : rNote;
    if (picked !== lNote) {
      if (souvenir === local.souvenir) souvenir = { ...local.souvenir };
      souvenir[id] = picked;
      changed = true;
    }
  }

  if (!changed) return local;

  const fmnMeta = fmnMetaNewer ? remote.fmn : local.fmn;

  return {
    version: 2,
    resetEpoch: local.resetEpoch,
    lamportClock: maxClock,
    edgework,
    strikes,
    needyName,
    modules,
    fmn: {
      autoCalc: fmnMeta.autoCalc,
      checkedCount: fmnMeta.checkedCount,
      updatedAt: fmnMeta.updatedAt,
      updatedBy: fmnMeta.updatedBy,
      stages,
    },
    souvenir,
    turnTheKeys,
    turnTheKey,
    notes,
  };
}
