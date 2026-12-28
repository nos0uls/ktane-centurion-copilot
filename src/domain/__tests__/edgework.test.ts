import { describe, expect, it } from 'vitest';
import { analyzeEdgework, getClockMultiplier } from '../edgework';
import { createEmptyEdgework } from '../mergeState';

describe('analyzeEdgework', () => {
  it('computes serial digits, vowels, parity, batteries, indicators, and duplicate ports', () => {
    const base = createEmptyEdgework();
    const ew = analyzeEdgework({
      ...base,
      serial: ' q32eg9 ',
      aaBatteries: 3,
      dBatteries: 1,
      indicators: { ...base.indicators, SIG: 'lit', CAR: 'unlit', MSA: 'unlit' },
      ports: { ...base.ports, serial: 1, parallel: 2 },
    });

    expect(ew.normalizedSerial).toBe('Q32EG9');
    expect(ew.hasVowel).toBe(true);
    expect(ew.digits).toEqual([3, 2, 9]);
    expect(ew.lastDigit).toBe(9);
    expect(ew.isLastDigitOdd).toBe(true);
    expect(ew.largestDigit).toBe(9);
    expect(ew.smallestOddDigit).toBe(3);
    expect(ew.digitSum).toBe(14);
    expect(ew.totalBatteries).toBe(4);
    expect(ew.batteryHolders).toBe(3); // ceil(3/2)+1
    expect(ew.litCount).toBe(1);
    expect(ew.unlitCount).toBe(2);
    expect(ew.hasUnlitCar).toBe(true);
    expect(ew.totalPorts).toBe(3);
    expect(ew.hasDuplicatePort).toBe(true);
    expect(ew.duplicatePorts).toEqual(['parallel']);
    expect(ew.hasSerialPort).toBe(true);
    expect(ew.hasParallelPort).toBe(true);
    expect(ew.hasRj45Port).toBe(false);
  });

  it('handles empty serial gracefully', () => {
    const ew = analyzeEdgework(createEmptyEdgework());
    expect(ew.hasSerial).toBe(false);
    expect(ew.hasVowel).toBe(false);
    expect(ew.lastDigit).toBeNull();
    expect(ew.largestDigit).toBeNull();
    expect(ew.smallestOddDigit).toBeNull();
  });
});

describe('getClockMultiplier', () => {
  it('returns canonical KTANE strike speed multipliers', () => {
    expect(getClockMultiplier(0)).toBe(1.0);
    expect(getClockMultiplier(1)).toBe(1.25);
    expect(getClockMultiplier(2)).toBe(1.5);
    expect(getClockMultiplier(3)).toBe(1.75);
    expect(getClockMultiplier(4)).toBe(2.0);
    expect(getClockMultiplier(9)).toBe(2.0);
  });
});
