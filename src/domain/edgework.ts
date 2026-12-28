import type { EdgeworkState, IndicatorName, PortType } from '../types/copilot';
import { INDICATOR_NAMES, PORT_TYPES } from './constants';

export interface EdgeworkAnalysis {
  normalizedSerial: string;
  hasSerial: boolean;
  digits: number[];
  letters: string[];
  hasVowel: boolean;
  lastDigit: number | null;
  isLastDigitEven: boolean | null;
  isLastDigitOdd: boolean | null;
  largestDigit: number | null;
  smallestOddDigit: number | null;
  digitSum: number;
  totalBatteries: number;
  batteryHolders: number;
  litList: IndicatorName[];
  unlitList: IndicatorName[];
  litCount: number;
  unlitCount: number;
  hasLitCar: boolean;
  hasUnlitCar: boolean;
  totalPorts: number;
  hasDuplicatePort: boolean;
  duplicatePorts: PortType[];
  hasSerialPort: boolean;
  hasParallelPort: boolean;
  hasRj45Port: boolean;
  hasDvidPort: boolean;
  hasPs2Port: boolean;
  hasRcaPort: boolean;
}

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function analyzeEdgework(edgework: EdgeworkState): EdgeworkAnalysis {
  const normalizedSerial = edgework.serial.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits: number[] = [];
  const letters: string[] = [];

  for (const ch of normalizedSerial) {
    if (ch >= '0' && ch <= '9') {
      digits.push(Number(ch));
    } else if (ch >= 'A' && ch <= 'Z') {
      letters.push(ch);
    }
  }

  const hasVowel = letters.some((ch) => VOWELS.has(ch));
  const lastDigit = digits.length > 0 ? digits[digits.length - 1] : null;
  const isLastDigitEven = lastDigit !== null ? lastDigit % 2 === 0 : null;
  const isLastDigitOdd = lastDigit !== null ? lastDigit % 2 === 1 : null;
  const largestDigit = digits.length > 0 ? Math.max(...digits) : null;
  const oddDigits = digits.filter((d) => d % 2 === 1);
  const smallestOddDigit = oddDigits.length > 0 ? Math.min(...oddDigits) : null;
  const digitSum = digits.reduce((acc, d) => acc + d, 0);

  const totalBatteries = edgework.aaBatteries + edgework.dBatteries;
  const batteryHolders = Math.ceil(edgework.aaBatteries / 2) + edgework.dBatteries;

  const litList: IndicatorName[] = [];
  const unlitList: IndicatorName[] = [];
  for (const ind of INDICATOR_NAMES) {
    const state = edgework.indicators[ind];
    if (state === 'lit') litList.push(ind);
    if (state === 'unlit') unlitList.push(ind);
  }

  const totalPorts = PORT_TYPES.reduce((acc, p) => acc + (edgework.ports[p] || 0), 0);
  const duplicatePorts = PORT_TYPES.filter((p) => (edgework.ports[p] || 0) >= 2);

  return {
    normalizedSerial,
    hasSerial: normalizedSerial.length > 0,
    digits,
    letters,
    hasVowel,
    lastDigit,
    isLastDigitEven,
    isLastDigitOdd,
    largestDigit,
    smallestOddDigit,
    digitSum,
    totalBatteries,
    batteryHolders,
    litList,
    unlitList,
    litCount: litList.length,
    unlitCount: unlitList.length,
    hasLitCar: edgework.indicators.CAR === 'lit',
    hasUnlitCar: edgework.indicators.CAR === 'unlit',
    totalPorts,
    hasDuplicatePort: duplicatePorts.length > 0,
    duplicatePorts,
    hasSerialPort: (edgework.ports.serial || 0) > 0,
    hasParallelPort: (edgework.ports.parallel || 0) > 0,
    hasRj45Port: (edgework.ports.rj45 || 0) > 0,
    hasDvidPort: (edgework.ports.dvid || 0) > 0,
    hasPs2Port: (edgework.ports.ps2 || 0) > 0,
    hasRcaPort: (edgework.ports.rca || 0) > 0,
  };
}

/** Canonical KTANE bomb clock multiplier based on strike count. */
export function getClockMultiplier(strikes: number): number {
  if (strikes <= 0) return 1.0;
  if (strikes === 1) return 1.25;
  if (strikes === 2) return 1.5;
  if (strikes === 3) return 1.75;
  return 2.0;
}
