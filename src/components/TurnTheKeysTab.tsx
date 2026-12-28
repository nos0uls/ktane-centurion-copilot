import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  KeyRound,
  Lock,
  Unlock,
} from 'lucide-react';
import type {
  ModuleDefinition,
  ModuleRuntimeState,
  TurnTheKeyState,
  TurnTheKeysState,
} from '../types/copilot';
import type { TtkEvaluation } from '../domain/turnTheKeys';

interface TurnTheKeysTabProps {
  modulesState: Record<string, ModuleRuntimeState>;
  ttkState: TurnTheKeysState;
  turnTheKey: TurnTheKeyState;
  ttkEval: TtkEvaluation;
  onToggleRightTurned: () => void;
  onToggleLeftTurned: () => void;
  onUpdateTurnTheKey: (patch: Partial<Pick<TurnTheKeyState, 'targetTime' | 'turned'>>) => void;
  onSolveToggle: (moduleId: string) => void;
}

export function TurnTheKeysTab({
  modulesState,
  ttkState,
  turnTheKey,
  ttkEval,
  onToggleRightTurned,
  onToggleLeftTurned,
  onUpdateTurnTheKey,
  onSolveToggle,
}: TurnTheKeysTabProps) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-400">
        На Centurion есть два похожих модуля: <strong className="text-amber-300">Turn the Key</strong> (1 ключ — нужно повернуть ровно в указанное время) и{' '}
        <strong className="text-cyan-300">Turn the Keys</strong> (2 ключа — строгий порядок, какие модули решать до, а какие после).
      </p>

      {/* Turn The Key */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-amber-200">Turn the Key (один ключ по таймеру)</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Впиши время с экрана (ММ:СС) — оно закрепится в верхней панели у всей команды.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="ttk-timer" className="text-xs text-slate-300">
                Время:
              </label>
              <input
                id="ttk-timer"
                type="text"
                inputMode="numeric"
                value={turnTheKey.targetTime}
                onChange={(e) => onUpdateTurnTheKey({ targetTime: e.target.value.slice(0, 8) })}
                placeholder="74:12"
                className="w-24 rounded-lg border border-amber-500/50 bg-slate-950 px-2.5 py-2 text-center font-mono text-lg font-bold text-amber-300 placeholder:text-slate-700 focus:border-amber-400 focus:outline-none tabular-nums"
              />
            </div>

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={turnTheKey.turned}
                onChange={(e) => onUpdateTurnTheKey({ turned: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              Ключ повёрнут
            </label>
          </div>
        </div>
      </div>

      {/* Turn The Keys */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <KeyColumn
          title="Правый ключ (шаг 1)"
          turned={ttkState.rightTurned}
          ready={ttkEval.rightReady}
          canToggle
          accent="amber"
          beforeModules={ttkEval.rightBeforeModules}
          afterModules={ttkEval.rightAfterModules}
          modulesState={modulesState}
          onToggleTurned={onToggleRightTurned}
          onSolveToggle={onSolveToggle}
        />

        <KeyColumn
          title="Левый ключ (шаг 2)"
          turned={ttkState.leftTurned}
          ready={ttkEval.leftReady}
          canToggle={ttkState.rightTurned || ttkState.leftTurned}
          disabledHint="Сначала поверни правый ключ"
          accent="cyan"
          prerequisite={{
            label: 'Повёрнут правый ключ',
            done: ttkState.rightTurned,
          }}
          beforeModules={ttkEval.leftBeforeModules}
          afterModules={ttkEval.leftAfterModules}
          modulesState={modulesState}
          onToggleTurned={onToggleLeftTurned}
          onSolveToggle={onSolveToggle}
        />
      </div>
    </div>
  );
}

interface KeyColumnProps {
  title: string;
  turned: boolean;
  ready: boolean;
  canToggle: boolean;
  disabledHint?: string;
  accent: 'amber' | 'cyan';
  prerequisite?: { label: string; done: boolean };
  beforeModules: ModuleDefinition[];
  afterModules: ModuleDefinition[];
  modulesState: Record<string, ModuleRuntimeState>;
  onToggleTurned: () => void;
  onSolveToggle: (moduleId: string) => void;
}

function KeyColumn({
  title,
  turned,
  ready,
  canToggle,
  disabledHint,
  accent,
  prerequisite,
  beforeModules,
  afterModules,
  modulesState,
  onToggleTurned,
  onSolveToggle,
}: KeyColumnProps) {
  const [showBlocked, setShowBlocked] = useState(true);

  const borderCls = turned
    ? 'border-emerald-500/45 bg-emerald-950/15'
    : ready
      ? 'border-emerald-400/80 bg-emerald-950/20'
      : accent === 'amber'
        ? 'border-amber-500/30 bg-slate-900/60'
        : 'border-cyan-500/30 bg-slate-900/60';

  const solvedBefore = beforeModules.filter((m) => modulesState[m.id]?.status === 'solved').length;

  return (
    <div className={`space-y-4 rounded-xl border p-4 ${borderCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-100">{title}</h3>
        <button
          type="button"
          onClick={onToggleTurned}
          disabled={!canToggle}
          title={!canToggle ? disabledHint : undefined}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
            turned
              ? 'border-emerald-500/50 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/35'
              : ready
                ? 'border-emerald-400 bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
          }`}
        >
          {turned ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {turned ? 'Повёрнут' : ready ? 'Можно поворачивать!' : 'Отметить повёрнутым'}
        </button>
      </div>

      {/* Prerequisite list */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-slate-300 tabular-nums">
          Решить ДО ({solvedBefore}/{beforeModules.length}):
        </div>
        <div className="space-y-1">
          {prerequisite && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                prerequisite.done
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{prerequisite.label}</span>
            </div>
          )}
          {beforeModules.length === 0 ? (
            <div className="text-xs text-slate-500">Нет активных модулей в этом списке.</div>
          ) : (
            beforeModules.map((mod) => {
              const solved = modulesState[mod.id]?.status === 'solved';
              return (
                <div
                  key={mod.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    solved
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-800 bg-slate-950 text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSolveToggle(mod.id)}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${solved ? 'text-emerald-400' : 'text-slate-600'}`}
                    />
                    <span className={solved ? 'line-through opacity-80' : 'font-medium'}>
                      {mod.name}
                    </span>
                  </button>
                  <a
                    href={mod.manualUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 text-sky-400 hover:text-sky-300"
                    title="Открыть мануал"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Collapsible blocked / unlocked after list */}
      {afterModules.length > 0 && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setShowBlocked((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold text-slate-300 hover:text-slate-100"
          >
            <span>
              {turned
                ? `Разблокированы (${afterModules.length})`
                : `Не решать ДО поворота (${afterModules.length})`}
            </span>
            <ChevronDown className={`h-4 w-4 transition ${showBlocked ? 'rotate-180' : ''}`} />
          </button>
          {showBlocked && (
            <div className="space-y-1">
              {afterModules.map((mod) => {
                const solved = modulesState[mod.id]?.status === 'solved';
                return (
                  <div
                    key={mod.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      turned
                        ? 'border-emerald-500/25 bg-emerald-950/15 text-emerald-200'
                        : solved
                          ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                          : 'border-rose-500/30 bg-rose-950/15 text-rose-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {turned ? (
                        <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-rose-400" />
                      )}
                      <span className="font-medium">{mod.name}</span>
                      {!turned && solved && (
                        <span className="rounded bg-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                          решён раньше времени
                        </span>
                      )}
                    </div>
                    <a
                      href={mod.manualUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-sky-400 hover:text-sky-300"
                      title="Открыть мануал"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
