import { useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  ChevronDown,
  Delete,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import type { EdgeworkState, FmnState, UiMode } from '../types/copilot';
import type { EdgeworkAnalysis } from '../domain/edgework';
import {
  calculateFmnSequence,
  clampCheckedCount,
  getNextFmnStageNumber,
} from '../domain/fmnCalculator';

interface FmnTabProps {
  fmn: FmnState;
  edgework: EdgeworkState;
  ew: EdgeworkAnalysis;
  uiMode: UiMode;
  onToggleAutoCalc: (autoCalc: boolean) => void;
  onSetStageDisplay: (stageNumber: number, digit: number | null) => void;
  onSetStageManualCalc: (stageNumber: number, digit: number | null) => void;
  onDeleteLastStage: () => void;
  onSetCheckedCount: (count: number) => void;
  onClearFmn: () => void;
}

export function FmnTab({
  fmn,
  edgework,
  ew,
  uiMode,
  onToggleAutoCalc,
  onSetStageDisplay,
  onSetStageManualCalc,
  onDeleteLastStage,
  onSetCheckedCount,
  onClearFmn,
}: FmnTabProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [showTable, setShowTable] = useState(uiMode === 'full');

  const stages = calculateFmnSequence(fmn.stages, edgework, fmn.autoCalc);
  const nextStageNum = getNextFmnStageNumber(fmn.stages, fmn.autoCalc);
  const checkedCount = clampCheckedCount(fmn.checkedCount, stages.length);

  const handleDigitInput = (digit: number) => {
    if (fmn.autoCalc) {
      onSetStageDisplay(nextStageNum, digit);
    } else {
      onSetStageManualCalc(nextStageNum, digit);
    }
    // Intentionally do NOT auto-focus the text input so tapping buttons on mobile won't pop the keyboard
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow Alt+1..5 / Ctrl+1..5 global shortcuts to pass through without inserting fake digits
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      handleDigitInput(Number(e.key));
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      onDeleteLastStage();
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Fallback for Android/mobile virtual keyboards that fire e.key === 'Unidentified'
    const digits = e.target.value.replace(/[^0-9]/g, '');
    if (digits.length > 0) {
      handleDigitInput(Number(digits[digits.length - 1]));
    }
  };

  const readoutGroups: Array<{ startIdx: number; items: typeof stages }> = [];
  for (let i = 0; i < stages.length; i += 3) {
    readoutGroups.push({
      startIdx: i,
      items: stages.slice(i, i + 3),
    });
  }

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-100">Forget Me Not — счётчик стадий</h2>
          <p className="text-xs text-slate-400 tabular-nums">
            После каждого решённого модуля нажимай цифру с экрана FMN. Записано:{' '}
            <strong className="text-sky-300">{stages.length}</strong> · Озвучено:{' '}
            <strong className="text-emerald-300">{checkedCount}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onToggleAutoCalc(true)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition ${
                fmn.autoCalc
                  ? 'bg-sky-600/30 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Автоматически считает итоговую цифру по правилам FMN (для тренировок)"
            >
              <Calculator className="h-3.5 w-3.5" />
              Автоподсчёт
            </button>
            <button
              type="button"
              onClick={() => onToggleAutoCalc(false)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition ${
                !fmn.autoCalc
                  ? 'bg-amber-600/30 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Только запись вручную (для официального зачёта Challenge Bombs)"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Вручную
            </button>
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/60 px-2.5 py-1 text-xs">
              <span className="text-rose-200">Очистить?</span>
              <button
                type="button"
                onClick={() => {
                  onClearFmn();
                  setConfirmClear(false);
                }}
                className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-500"
              >
                Да
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded bg-slate-700 px-2 py-0.5 text-slate-200"
              >
                Нет
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={stages.length === 0}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-400 hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Очистить
            </button>
          )}
        </div>
      </div>

      {/* Warning if auto-calc without serial */}
      {fmn.autoCalc && !ew.hasSerial && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Для автоподсчёта сначала заполни вкладку <strong>Edgework</strong> (серийник, индикаторы и порт Serial).
          </span>
        </div>
      )}

      {/* Fast Entry Bar + Touch-friendly keypad */}
      <div className="space-y-3 rounded-xl border border-sky-500/30 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="fmn-fast-entry" className="text-xs font-semibold text-sky-300">
              Стадия #{nextStageNum} {fmn.autoCalc ? '(цифра с экрана)' : '(готовая цифра)'}:
            </label>
            <input
              id="fmn-fast-entry"
              type="text"
              inputMode="numeric"
              value=""
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              placeholder="0–9"
              className="h-11 w-16 rounded-lg border border-sky-500/50 bg-slate-950 text-center font-mono text-xl font-bold text-white placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onDeleteLastStage}
            disabled={stages.length === 0}
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-40"
          >
            <Delete className="h-4 w-4" />
            Шаг назад
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigitInput(d)}
              className="flex h-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 font-mono text-lg font-bold text-slate-100 transition hover:border-sky-500 hover:bg-sky-500/20 hover:text-sky-200 active:scale-95 sm:h-10 sm:w-10"
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Readout Panel (grouped by 3) */}
      {stages.length > 0 && (
        <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-emerald-300">
              Финальная диктовка (жми на цифру, чтобы отметить озвученной)
            </span>
            <button
              type="button"
              onClick={() => onSetCheckedCount(0)}
              className="text-slate-400 hover:text-slate-200"
            >
              Сбросить отметки
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {readoutGroups.map((group) => (
              <div
                key={group.startIdx}
                className="flex flex-col rounded-lg border border-slate-800 bg-slate-950/90 px-2 py-1.5"
              >
                <span className="mb-1 text-center font-mono text-[10px] text-slate-500 tabular-nums">
                  {group.startIdx + 1}–{group.startIdx + group.items.length}
                </span>
                <div className="flex items-center gap-1.5">
                  {group.items.map((st) => {
                    const isChecked = st.stageNumber <= checkedCount;
                    return (
                      <button
                        key={st.stageNumber}
                        type="button"
                        onClick={() =>
                          onSetCheckedCount(
                            st.stageNumber === checkedCount
                              ? st.stageNumber - 1
                              : st.stageNumber,
                          )
                        }
                        title={`Стадия ${st.stageNumber}: ${st.ruleReason}`}
                        className={`h-10 w-9 rounded-md font-mono text-lg font-bold tabular-nums transition sm:h-9 sm:w-8 ${
                          isChecked
                            ? 'bg-emerald-600/25 text-emerald-400/50 line-through'
                            : st.calculatedDigit === null
                              ? 'bg-slate-800 text-slate-500'
                              : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35'
                        }`}
                      >
                        {st.calculatedDigit ?? '?'}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Stage History Table */}
      {stages.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60">
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-xs font-medium text-slate-300 hover:text-slate-100"
          >
            <span>История и правка стадий ({stages.length})</span>
            <ChevronDown className={`h-4 w-4 transition ${showTable ? 'rotate-180' : ''}`} />
          </button>

          {showTable && (
            <div className="overflow-x-auto border-t border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Экран</th>
                    <th className="px-3 py-2">Правило</th>
                    <th className="px-3 py-2">Итог</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {stages.map((st) => {
                    const isChecked = st.stageNumber <= checkedCount;
                    return (
                      <tr
                        key={st.stageNumber}
                        className={isChecked ? 'bg-emerald-950/10 opacity-60' : 'hover:bg-slate-800/40'}
                      >
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-400 tabular-nums">
                          #{st.stageNumber}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={st.displayDigit ?? ''}
                            onChange={(e) => {
                              const v = e.target.value.replace(/[^0-9]/g, '');
                              onSetStageDisplay(st.stageNumber, v === '' ? null : Number(v));
                            }}
                            className="h-8 w-10 rounded border border-slate-700 bg-slate-950 text-center font-mono text-sm font-bold text-slate-100 focus:border-sky-500 focus:outline-none tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-1.5 font-mono text-[11px] text-slate-300">
                          {st.ruleReason}
                        </td>
                        <td className="px-3 py-1.5">
                          {fmn.autoCalc ? (
                            <span
                              className={`inline-flex h-8 w-10 items-center justify-center rounded font-mono text-base font-bold tabular-nums ${
                                st.calculatedDigit !== null
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              {st.calculatedDigit ?? '?'}
                            </span>
                          ) : (
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={st.manualCalcDigit ?? ''}
                              onChange={(e) => {
                                const v = e.target.value.replace(/[^0-9]/g, '');
                                onSetStageManualCalc(st.stageNumber, v === '' ? null : Number(v));
                              }}
                              className="h-8 w-10 rounded border border-amber-500/50 bg-slate-950 text-center font-mono text-sm font-bold text-emerald-300 focus:border-amber-400 focus:outline-none tabular-nums"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
