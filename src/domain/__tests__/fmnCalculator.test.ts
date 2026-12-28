import { describe, expect, it } from 'vitest';
import { calculateFmnSequence, getNextFmnStageNumber } from '../fmnCalculator';
import { createEmptyEdgework } from '../mergeState';
import type { EdgeworkState, FmnStageEntry } from '../../types/copilot';

function makeStages(displays: number[]): Record<number, FmnStageEntry> {
  const out: Record<number, FmnStageEntry> = {};
  displays.forEach((d, idx) => {
    out[idx + 1] = { displayDigit: d, manualCalcDigit: null, updatedAt: 1 };
  });
  return out;
}

function makeEdgework(overrides: Partial<EdgeworkState>): EdgeworkState {
  return { ...createEmptyEdgework(1), ...overrides };
}

describe('calculateFmnSequence', () => {
  it('Stage 1 rule 1: unlit CAR -> offset 2', () => {
    const ew = makeEdgework({
      serial: 'AB1CD9',
      indicators: { ...createEmptyEdgework().indicators, CAR: 'unlit' },
    });
    const res = calculateFmnSequence(makeStages([5]), ew, true);
    expect(res[0].offset).toBe(2);
    expect(res[0].calculatedDigit).toBe(7);
  });

  it('Stage 1 rule 2: unlit > lit -> offset 7', () => {
    const ew = makeEdgework({
      serial: 'AB1CD9',
      indicators: {
        ...createEmptyEdgework().indicators,
        MSA: 'unlit',
        NSA: 'unlit',
        SIG: 'lit',
      },
    });
    const res = calculateFmnSequence(makeStages([6]), ew, true);
    expect(res[0].offset).toBe(7);
    expect(res[0].calculatedDigit).toBe(3); // (6+7)%10
  });

  it('Stage 1 rule 3: unlit === 0 -> lit count', () => {
    const ew = makeEdgework({
      serial: 'AB1CD9',
      indicators: {
        ...createEmptyEdgework().indicators,
        SIG: 'lit',
        BOB: 'lit',
      },
    });
    const res = calculateFmnSequence(makeStages([9]), ew, true);
    expect(res[0].offset).toBe(2);
    expect(res[0].calculatedDigit).toBe(1);
  });

  it('Stage 1 rule 4: otherwise -> last digit of serial', () => {
    const ew = makeEdgework({
      serial: 'Q32EG9',
      indicators: {
        ...createEmptyEdgework().indicators,
        SIG: 'lit',
        MSA: 'unlit',
      },
    });
    const res = calculateFmnSequence(makeStages([4]), ew, true);
    expect(res[0].offset).toBe(9);
    expect(res[0].calculatedDigit).toBe(3);
  });

  it('Stage 2 rule 1: serial port and >= 3 digits -> offset 3', () => {
    const ew = makeEdgework({
      serial: 'Q32EG9', // 3 digits: 3, 2, 9
      ports: { ...createEmptyEdgework().ports, serial: 1 },
      indicators: { ...createEmptyEdgework().indicators, SIG: 'lit', MSA: 'unlit' },
    });
    const res = calculateFmnSequence(makeStages([4, 8]), ew, true);
    expect(res[1].offset).toBe(3);
    expect(res[1].calculatedDigit).toBe(1);
  });

  it('Stage 2 rules 2 & 3: prev even -> prev+1, prev odd -> prev-1', () => {
    const ewEven = makeEdgework({
      serial: 'AB2CD4', // only 2 digits, no serial port
      indicators: { ...createEmptyEdgework().indicators, SIG: 'lit', MSA: 'unlit' },
    });
    // Stage 1: display 0 + last digit 4 = 4 (even) -> Stage 2 offset = 5
    const rEven = calculateFmnSequence(makeStages([0, 3]), ewEven, true);
    expect(rEven[0].calculatedDigit).toBe(4);
    expect(rEven[1].offset).toBe(5);
    expect(rEven[1].calculatedDigit).toBe(8);

    // Stage 1: display 1 + last digit 4 = 5 (odd) -> Stage 2 offset = 4
    const rOdd = calculateFmnSequence(makeStages([1, 3]), ewEven, true);
    expect(rOdd[0].calculatedDigit).toBe(5);
    expect(rOdd[1].offset).toBe(4);
    expect(rOdd[1].calculatedDigit).toBe(7);
  });

  it('Stage 3+: zero in previous two -> largest digit of serial', () => {
    const ew = makeEdgework({
      serial: 'AB2CD8',
      indicators: { ...createEmptyEdgework().indicators, CAR: 'unlit' },
    });
    // Stage 1: display 8 + 2 = 0
    // Stage 2: display 2 + (0+1) = 3
    // Stage 3: prev2 is 0 -> offset = largest digit (8)
    const res = calculateFmnSequence(makeStages([8, 2, 5]), ew, true);
    expect(res[0].calculatedDigit).toBe(0);
    expect(res[1].calculatedDigit).toBe(3);
    expect(res[2].offset).toBe(8);
    expect(res[2].calculatedDigit).toBe(3);
  });

  it('Stage 3+: both even -> smallest odd digit (or 9 if no odd digit)', () => {
    const ewWithOdd = makeEdgework({
      serial: 'A5B3C4', // smallest odd = 3, last digit = 4
      indicators: { ...createEmptyEdgework().indicators, SIG: 'lit', MSA: 'unlit' },
    });
    // Stage 1: 0 + 4 = 4 (even)
    // Stage 2: 3 + (4+1=5) = 8 (even)
    // Stage 3: both even -> offset = 3
    const resOdd = calculateFmnSequence(makeStages([0, 3, 2]), ewWithOdd, true);
    expect(resOdd[0].calculatedDigit).toBe(4);
    expect(resOdd[1].calculatedDigit).toBe(8);
    expect(resOdd[2].offset).toBe(3);
    expect(resOdd[2].calculatedDigit).toBe(5);

    const ewNoOdd = makeEdgework({
      serial: 'A2B6C4', // no odd digits -> fallback 9
      indicators: { ...createEmptyEdgework().indicators, SIG: 'lit', MSA: 'unlit' },
    });
    const resNoOdd = calculateFmnSequence(makeStages([0, 3, 2]), ewNoOdd, true);
    expect(resNoOdd[2].offset).toBe(9);
    expect(resNoOdd[2].calculatedDigit).toBe(1);
  });

  it('Stage 3+: otherwise -> MSD of (prev1 + prev2)', () => {
    const ew = makeEdgework({
      serial: 'AB1CD5',
      indicators: { ...createEmptyEdgework().indicators, CAR: 'unlit' },
    });
    // sum < 10 case: stage1=3, stage2=5 -> 3+5=8 -> offset=8
    const rLow = calculateFmnSequence(makeStages([1, 3, 4]), ew, true);
    expect(rLow[0].calculatedDigit).toBe(3);
    expect(rLow[1].calculatedDigit).toBe(5);
    expect(rLow[2].offset).toBe(8);
    expect(rLow[2].calculatedDigit).toBe(2);

    // sum >= 10 case: stage1=7, stage2=8 -> 7+8=15 -> MSD=1
    const rHigh = calculateFmnSequence(makeStages([5, 2, 6]), ew, true);
    expect(rHigh[0].calculatedDigit).toBe(7);
    expect(rHigh[1].calculatedDigit).toBe(8);
    expect(rHigh[2].offset).toBe(1);
    expect(rHigh[2].calculatedDigit).toBe(7);
  });

  it('returns empty list after stages are cleared to null in autoCalc mode', () => {
    const ew = makeEdgework({ serial: 'Q32EG9' });
    const cleared: Record<number, FmnStageEntry> = {
      1: { displayDigit: null, manualCalcDigit: null, updatedAt: 2 },
      2: { displayDigit: null, manualCalcDigit: null, updatedAt: 2 },
    };
    expect(calculateFmnSequence(cleared, ew, true)).toEqual([]);
  });

  it('uses manualCalcDigit when autoCalc is false and advances next stage number', () => {
    const ew = makeEdgework({ serial: '' });
    const stages: Record<number, FmnStageEntry> = {
      1: { displayDigit: null, manualCalcDigit: 9, updatedAt: 1 },
    };
    const res = calculateFmnSequence(stages, ew, false);
    expect(res[0].calculatedDigit).toBe(9);
    expect(getNextFmnStageNumber(stages, false)).toBe(2);
    expect(getNextFmnStageNumber(stages, true)).toBe(1);
  });
});
