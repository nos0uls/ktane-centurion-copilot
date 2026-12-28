import type { ModuleDefinition, ModuleRuntimeState, TurnTheKeysState } from '../types/copilot';

export interface TtkEvaluation {
  rightBeforeModules: ModuleDefinition[];
  rightAfterModules: ModuleDefinition[];
  leftBeforeModules: ModuleDefinition[];
  leftAfterModules: ModuleDefinition[];
  rightMissing: ModuleDefinition[];
  leftMissing: ModuleDefinition[];
  rightReady: boolean;
  leftReady: boolean;
  blockedReasons: Record<string, string>;
  blockedModuleIds: Set<string>;
  violatedModuleIds: Set<string>;
}

/**
 * Evaluates Turn The Keys lock & readiness rules for ACTIVE modules on the bomb.
 * Inactive vanilla modules are ignored so they don't falsely block either key.
 */
export function evaluateTurnTheKeys(
  modulesState: Record<string, ModuleRuntimeState>,
  ttkState: TurnTheKeysState,
  catalog: ModuleDefinition[],
): TtkEvaluation {
  const isActive = (m: ModuleDefinition) =>
    modulesState[m.id]?.activeOnBomb ?? m.origin === 'modded';
  const isSolved = (m: ModuleDefinition) => modulesState[m.id]?.status === 'solved';

  const activeCatalog = catalog.filter(isActive);

  const rightBeforeModules = activeCatalog.filter((m) => m.ttkRoles.includes('rightBefore'));
  const rightAfterModules = activeCatalog.filter((m) => m.ttkRoles.includes('rightAfter'));
  const leftBeforeModules = activeCatalog.filter((m) => m.ttkRoles.includes('leftBefore'));
  const leftAfterModules = activeCatalog.filter((m) => m.ttkRoles.includes('leftAfter'));

  const rightMissing = rightBeforeModules.filter((m) => !isSolved(m));
  const leftMissing = leftBeforeModules.filter((m) => !isSolved(m));

  const rightReady = !ttkState.rightTurned && rightMissing.length === 0;
  const leftReady = !ttkState.leftTurned && ttkState.rightTurned && leftMissing.length === 0;

  const blockedReasons: Record<string, string> = {};
  const blockedModuleIds = new Set<string>();
  const violatedModuleIds = new Set<string>();

  if (!ttkState.rightTurned) {
    for (const m of rightAfterModules) {
      blockedModuleIds.add(m.id);
      blockedReasons[m.id] = 'Сначала поверни ПРАВЫЙ ключ (Turn The Keys)';
      if (isSolved(m)) {
        violatedModuleIds.add(m.id);
      }
    }
  }

  if (!ttkState.leftTurned) {
    for (const m of leftAfterModules) {
      blockedModuleIds.add(m.id);
      blockedReasons[m.id] = ttkState.rightTurned
        ? 'Сначала поверни ЛЕВЫЙ ключ (Turn The Keys)'
        : 'Сначала поверни ПРАВЫЙ, затем ЛЕВЫЙ ключ (Turn The Keys)';
      if (isSolved(m)) {
        violatedModuleIds.add(m.id);
      }
    }
  }

  return {
    rightBeforeModules,
    rightAfterModules,
    leftBeforeModules,
    leftAfterModules,
    rightMissing,
    leftMissing,
    rightReady,
    leftReady,
    blockedReasons,
    blockedModuleIds,
    violatedModuleIds,
  };
}
