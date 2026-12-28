import type { EdgeworkState, FmnStageEntry } from '../types/copilot';
import { analyzeEdgework } from './edgework';

export interface FmnCalculatedStage {
  stageNumber: number; // 1-based
  displayDigit: number | null;
  manualCalcDigit: number | null;
  offset: number | null;
  calculatedDigit: number | null;
  ruleReason: string;
}

function isDigit(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 9;
}

/**
 * Pure canonical Forget Me Not calculator (verified against Centurion.html manual).
 */
export function calculateFmnSequence(
  stages: Record<number, FmnStageEntry>,
  edgework: EdgeworkState,
  autoCalc: boolean,
): FmnCalculatedStage[] {
  const ew = analyzeEdgework(edgework);

  const stageIndices = Object.keys(stages)
    .map(Number)
    .filter(
      (n) =>
        Number.isInteger(n) &&
        n >= 1 &&
        (isDigit(stages[n]?.displayDigit) || (!autoCalc && isDigit(stages[n]?.manualCalcDigit))),
    )
    .sort((a, b) => a - b);

  if (stageIndices.length === 0) {
    return [];
  }

  const maxStage = stageIndices[stageIndices.length - 1];
  const results: FmnCalculatedStage[] = [];

  for (let stageNumber = 1; stageNumber <= maxStage; stageNumber++) {
    const entry = stages[stageNumber];
    const displayDigit = isDigit(entry?.displayDigit) ? entry.displayDigit : null;
    const manualCalcDigit = isDigit(entry?.manualCalcDigit) ? entry.manualCalcDigit : null;

    if (!autoCalc) {
      results.push({
        stageNumber,
        displayDigit,
        manualCalcDigit,
        offset: null,
        calculatedDigit: manualCalcDigit,
        ruleReason: manualCalcDigit !== null ? 'Ручной ввод' : 'Ожидает ввод',
      });
      continue;
    }

    let offset: number | null = null;
    let ruleReason = '';

    if (stageNumber === 1) {
      if (ew.hasUnlitCar) {
        offset = 2;
        ruleReason = 'Unlit CAR → +2';
      } else if (ew.unlitCount > ew.litCount) {
        offset = 7;
        ruleReason = `Unlit (${ew.unlitCount}) > Lit (${ew.litCount}) → +7`;
      } else if (ew.unlitCount === 0) {
        offset = ew.litCount;
        ruleReason = `Нет Unlit → Lit (${ew.litCount})`;
      } else if (ew.lastDigit !== null) {
        offset = ew.lastDigit;
        ruleReason = `Посл. цифра серийника → +${ew.lastDigit}`;
      } else {
        offset = null;
        ruleReason = 'Нужен серийник';
      }
    } else if (stageNumber === 2) {
      const prev1 = results[stageNumber - 2]?.calculatedDigit ?? null;
      if (ew.hasSerialPort && ew.digits.length >= 3) {
        offset = 3;
        ruleReason = 'Serial + ≥3 цифр → +3';
      } else if (prev1 !== null) {
        if (prev1 % 2 === 0) {
          offset = prev1 + 1;
          ruleReason = `Пред. (${prev1}) чёт. → +${offset}`;
        } else {
          offset = prev1 - 1;
          ruleReason = `Пред. (${prev1}) нечёт. → +${offset}`;
        }
      } else {
        offset = null;
        ruleReason = 'Нет итога #1';
      }
    } else {
      const prev1 = results[stageNumber - 2]?.calculatedDigit ?? null;
      const prev2 = results[stageNumber - 3]?.calculatedDigit ?? null;

      if (prev1 === null || prev2 === null) {
        offset = null;
        ruleReason = 'Нет пред. стадий';
      } else if (prev1 === 0 || prev2 === 0) {
        if (ew.largestDigit !== null) {
          offset = ew.largestDigit;
          ruleReason = `Был 0 → макс. цифра (${offset})`;
        } else {
          offset = null;
          ruleReason = 'Нужен серийник';
        }
      } else if (prev1 % 2 === 0 && prev2 % 2 === 0) {
        if (!ew.hasSerial) {
          offset = null;
          ruleReason = 'Нужен серийник';
        } else if (ew.smallestOddDigit !== null) {
          offset = ew.smallestOddDigit;
          ruleReason = `Оба чёт. → мин. нечёт. (${offset})`;
        } else {
          offset = 9;
          ruleReason = 'Оба чёт., нет нечёт. → +9';
        }
      } else {
        const sum = prev1 + prev2;
        offset = sum >= 10 ? Math.floor(sum / 10) : sum;
        ruleReason = `MSD(${prev2}+${prev1}=${sum}) → +${offset}`;
      }
    }

    const calculatedDigit =
      displayDigit !== null && offset !== null ? (displayDigit + offset) % 10 : null;

    results.push({
      stageNumber,
      displayDigit,
      manualCalcDigit,
      offset,
      calculatedDigit,
      ruleReason: displayDigit === null ? 'Нет цифры экрана' : ruleReason,
    });
  }

  return results;
}

export function getNextFmnStageNumber(
  stages: Record<number, FmnStageEntry>,
  autoCalc = true,
): number {
  const nums = Object.keys(stages)
    .map(Number)
    .filter(
      (n) =>
        Number.isInteger(n) &&
        n >= 1 &&
        (isDigit(stages[n]?.displayDigit) || (!autoCalc && isDigit(stages[n]?.manualCalcDigit))),
    );
  return nums.length === 0 ? 1 : Math.max(...nums) + 1;
}

export function clampCheckedCount(checkedCount: number, stagesLength: number): number {
  return Math.max(0, Math.min(checkedCount, stagesLength));
}
