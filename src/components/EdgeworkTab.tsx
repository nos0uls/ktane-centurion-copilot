import { FilePlus2, Minus, Plus, RotateCcw } from 'lucide-react';
import type { EdgeworkState, IndicatorName, PortType, UiMode } from '../types/copilot';
import {
  INDICATOR_NAMES,
  PORT_LABELS,
  PORT_TYPES,
  SCRATCHPAD_TEMPLATE,
} from '../domain/constants';
import type { EdgeworkAnalysis } from '../domain/edgework';

interface EdgeworkTabProps {
  edgework: EdgeworkState;
  ew: EdgeworkAnalysis;
  notes: string;
  uiMode: UiMode;
  onUpdateEdgework: (updater: (prev: EdgeworkState) => EdgeworkState) => void;
  onClearEdgework: () => void;
  onUpdateNotes: (text: string) => void;
}

export function EdgeworkTab({
  edgework,
  ew,
  notes,
  uiMode,
  onUpdateEdgework,
  onClearEdgework,
  onUpdateNotes,
}: EdgeworkTabProps) {
  const isSimple = uiMode === 'simple';
  const hasAnyEdgework =
    ew.hasSerial || ew.totalBatteries > 0 || ew.litCount + ew.unlitCount > 0 || ew.totalPorts > 0;

  const cycleIndicator = (ind: IndicatorName) => {
    onUpdateEdgework((prev) => {
      const cur = prev.indicators[ind];
      const next = cur === 'none' ? 'lit' : cur === 'lit' ? 'unlit' : 'none';
      return {
        ...prev,
        indicators: { ...prev.indicators, [ind]: next },
      };
    });
  };

  const changePort = (port: PortType, delta: number) => {
    onUpdateEdgework((prev) => ({
      ...prev,
      ports: {
        ...prev.ports,
        [port]: Math.max(0, Math.min(8, (prev.ports[port] || 0) + delta)),
      },
    }));
  };

  const handleInsertTemplate = () => {
    if (!notes.trim()) {
      onUpdateNotes(SCRATCHPAD_TEMPLATE);
    } else {
      onUpdateNotes(`${notes.trimEnd()}\n\n${SCRATCHPAD_TEMPLATE}`);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Left: Edgework Input */}
      <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Внешние метки бомбы (Edgework)</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Сапёр диктует это со стенок корпуса в первые 2 минуты партии.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearEdgework}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Очистить
          </button>
        </div>

        {/* Serial Number */}
        <div className="space-y-1.5">
          <label htmlFor="ew-serial" className="text-xs font-medium text-slate-200">
            Серийный номер (наклейка с 6 символами)
          </label>
          <input
            id="ew-serial"
            type="text"
            value={edgework.serial}
            onChange={(e) =>
              onUpdateEdgework((prev) => ({
                ...prev,
                serial: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
              }))
            }
            placeholder="Q32EG9"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-xl font-bold tracking-widest text-amber-300 uppercase placeholder:text-slate-700 focus:border-amber-500 focus:outline-none tabular-nums"
          />
        </div>

        {/* Batteries */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-300">Батарейки AA (пара в держателе)</div>
            <div className="mt-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  onUpdateEdgework((prev) => ({
                    ...prev,
                    aaBatteries: Math.max(0, prev.aaBatteries - 2),
                  }))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                aria-label="Убрать 2 AA"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono text-2xl font-bold text-slate-100 tabular-nums">
                {edgework.aaBatteries}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateEdgework((prev) => ({
                    ...prev,
                    aaBatteries: Math.min(20, prev.aaBatteries + 2),
                  }))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                aria-label="Добавить 2 AA"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {!isSimple && (
              <div className="mt-2 flex justify-center gap-3 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEdgework((prev) => ({
                      ...prev,
                      aaBatteries: Math.max(0, prev.aaBatteries - 1),
                    }))
                  }
                  className="text-slate-500 hover:text-slate-300"
                >
                  −1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEdgework((prev) => ({
                      ...prev,
                      aaBatteries: Math.min(20, prev.aaBatteries + 1),
                    }))
                  }
                  className="text-slate-500 hover:text-slate-300"
                >
                  +1
                </button>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-300">Батарейки D (по 1 в держателе)</div>
            <div className="mt-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  onUpdateEdgework((prev) => ({
                    ...prev,
                    dBatteries: Math.max(0, prev.dBatteries - 1),
                  }))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                aria-label="Убрать D"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono text-2xl font-bold text-slate-100 tabular-nums">
                {edgework.dBatteries}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateEdgework((prev) => ({
                    ...prev,
                    dBatteries: Math.min(10, prev.dBatteries + 1),
                  }))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                aria-label="Добавить D"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 text-center text-[11px] text-slate-500 tabular-nums">
              Итого: {ew.totalBatteries} бат / {ew.batteryHolders} держ
            </div>
          </div>
        </div>

        {/* Indicators */}
        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Индикаторы</span>
              <span className="text-slate-500 tabular-nums">
                LIT: <strong className="text-emerald-300">{ew.litCount}</strong> · UNLIT:{' '}
                <strong className="text-amber-300">{ew.unlitCount}</strong>
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Таблички из 3 букв на корпусе: лампочка горит = LIT, не горит = UNLIT. Нажимай для смены.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {INDICATOR_NAMES.map((ind) => {
              const state = edgework.indicators[ind];
              const cls =
                state === 'lit'
                  ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-200'
                  : state === 'unlit'
                    ? 'border-amber-500/60 bg-slate-800 text-amber-200'
                    : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-700 hover:text-slate-300';
              return (
                <button
                  key={ind}
                  type="button"
                  onClick={() => cycleIndicator(ind)}
                  className={`min-h-11 rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold transition ${cls}`}
                >
                  <div>{ind}</div>
                  <div className="text-[9px] font-medium uppercase opacity-80">
                    {state === 'lit' ? 'LIT' : state === 'unlit' ? 'UNLIT' : '—'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ports & empty plates */}
        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Порты и разъёмы</span>
              <span className="text-slate-500 tabular-nums">Всего: {ew.totalPorts}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Если одинаковых портов 2 или больше, карточка подсветится янтарным.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
            {PORT_TYPES.map((port) => {
              const count = edgework.ports[port] || 0;
              return (
                <div
                  key={port}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                    count >= 2
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : count > 0
                        ? 'border-sky-500/40 bg-sky-500/10'
                        : 'border-slate-800 bg-slate-950'
                  }`}
                >
                  <span className="text-xs font-medium text-slate-200">{PORT_LABELS[port]}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => changePort(port, -1)}
                      disabled={count <= 0}
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                      aria-label={`Уменьшить ${PORT_LABELS[port]}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-4 text-center font-mono text-sm font-bold tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => changePort(port, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700"
                      aria-label={`Увеличить ${PORT_LABELS[port]}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
              <span className="text-xs font-medium text-slate-400">Пустая панель</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEdgework((prev) => ({
                      ...prev,
                      emptyPlates: Math.max(0, prev.emptyPlates - 1),
                    }))
                  }
                  disabled={edgework.emptyPlates <= 0}
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                  aria-label="Уменьшить пустые панели"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-4 text-center font-mono text-sm font-bold tabular-nums">
                  {edgework.emptyPlates}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEdgework((prev) => ({
                      ...prev,
                      emptyPlates: Math.min(8, prev.emptyPlates + 1),
                    }))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700"
                  aria-label="Увеличить пустые панели"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Summary + Shared Notes */}
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">Шпаргалка по Edgework</h2>
            <span className="text-[11px] text-slate-500">Авто-сводка</span>
          </div>

          {!hasAnyEdgework ? (
            <p className="mt-2.5 text-xs text-slate-400">
              Заполни серийник, индикаторы или порты слева — здесь появятся готовые подсказки (есть ли гласная, чётность, макс./мин. цифра, дубли портов).
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <SummaryCell
                label="Гласная в серийнике"
                value={ew.hasSerial ? (ew.hasVowel ? 'ДА' : 'НЕТ') : '—'}
                tone={ew.hasVowel ? 'emerald' : 'slate'}
              />
              <SummaryCell
                label="Посл. цифра"
                value={
                  ew.lastDigit !== null
                    ? `${ew.lastDigit} (${ew.isLastDigitEven ? 'чёт' : 'нечёт'})`
                    : '—'
                }
                tone={ew.lastDigit !== null ? 'amber' : 'slate'}
              />
              <SummaryCell
                label="Цифр / Букв"
                value={`${ew.digits.length} / ${ew.letters.length}`}
                tone="slate"
              />
              <SummaryCell
                label="Макс / Мин нечёт."
                value={`${ew.largestDigit ?? '—'} / ${ew.smallestOddDigit ?? 'нет'}`}
                tone="sky"
              />
              <SummaryCell label="Сумма цифр" value={`${ew.digitSum}`} tone="slate" />
              <SummaryCell
                label="Батарейки / Держ."
                value={`${ew.totalBatteries} / ${ew.batteryHolders}`}
                tone="slate"
              />
              <SummaryCell
                label="Lit / Unlit"
                value={`${ew.litCount} / ${ew.unlitCount}`}
                tone={ew.unlitCount > ew.litCount ? 'amber' : 'emerald'}
              />
              <SummaryCell
                label="Дубли портов"
                value={
                  ew.hasDuplicatePort
                    ? `ДА (${ew.duplicatePorts.map((p) => PORT_LABELS[p]).join(', ')})`
                    : 'НЕТ'
                }
                tone={ew.hasDuplicatePort ? 'amber' : 'slate'}
              />
              <SummaryCell
                label="Serial / Par / RJ-45"
                value={`${ew.hasSerialPort ? 'S' : '—'} / ${ew.hasParallelPort ? 'P' : '—'} / ${ew.hasRj45Port ? 'R' : '—'}`}
                tone={ew.hasSerialPort || ew.hasParallelPort ? 'emerald' : 'slate'}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-100">Общий блокнот</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Синхронизируется у всей команды в реальном времени.
              </p>
            </div>
            <button
              type="button"
              onClick={handleInsertTemplate}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-medium text-sky-300 hover:border-sky-500/40"
              title="Шаблон для продвинутых модулей Centurion"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Шаблон
            </button>
          </div>
          <textarea
            value={notes}
            onChange={(e) => onUpdateNotes(e.target.value)}
            rows={6}
            placeholder="Сюда удобно записывать промежуточные расчёты и пометки…"
            className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

function SummaryCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'emerald' | 'amber' | 'sky' | 'slate';
}) {
  const valueCls = {
    emerald: 'text-emerald-300',
    amber: 'text-amber-300',
    sky: 'text-sky-300',
    slate: 'text-slate-100',
  }[tone];

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${valueCls}`}>{value}</div>
    </div>
  );
}
