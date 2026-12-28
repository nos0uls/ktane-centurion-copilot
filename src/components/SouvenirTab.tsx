import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search, X } from 'lucide-react';
import type {
  ModuleDefinition,
  ModuleRuntimeState,
  SouvenirNoteEntry,
} from '../types/copilot';

type SouvenirFilter = 'missingSolved' | 'allActive' | 'withNotes';

interface SouvenirTabProps {
  catalog: ModuleDefinition[];
  modulesState: Record<string, ModuleRuntimeState>;
  souvenirNotes: Record<string, SouvenirNoteEntry>;
  onUpdateNote: (moduleId: string, text: string) => void;
}

export function SouvenirTab({
  catalog,
  modulesState,
  souvenirNotes,
  onUpdateNote,
}: SouvenirTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SouvenirFilter>('missingSolved');

  const activeSouvenirModules = useMemo(
    () =>
      catalog.filter((m) => {
        // Centurion spawns only 1 Souvenir module, so it never asks about itself.
        if (!m.souvenirSupported || m.id === 'SouvenirModule') return false;
        return modulesState[m.id]?.activeOnBomb ?? m.origin === 'modded';
      }),
    [catalog, modulesState],
  );

  const missingSolvedCount = useMemo(
    () =>
      activeSouvenirModules.filter(
        (m) => modulesState[m.id]?.status === 'solved' && !(souvenirNotes[m.id]?.text ?? '').trim(),
      ).length,
    [activeSouvenirModules, modulesState, souvenirNotes],
  );

  const withNotesCount = useMemo(
    () =>
      activeSouvenirModules.filter((m) => (souvenirNotes[m.id]?.text ?? '').trim().length > 0)
        .length,
    [activeSouvenirModules, souvenirNotes],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSouvenirModules.filter((m) => {
      const note = (souvenirNotes[m.id]?.text ?? '').trim();
      const solved = modulesState[m.id]?.status === 'solved';
      if (filter === 'missingSolved' && !(solved && !note)) return false;
      if (filter === 'withNotes' && !note) return false;
      if (q) {
        const hay = `${m.name} ${m.souvenirQuestions.join(' ')} ${note}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [activeSouvenirModules, modulesState, souvenirNotes, filter, search]);

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <p className="text-xs text-slate-400">
          В конце бомбы модуль <strong className="text-purple-300">Souvenir</strong> спрашивает детали уже решённых модулей. Записывай их сюда сразу после решения — чтобы потом не гадать по памяти.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти модуль по названию или вопросу…"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Очистить поиск"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setFilter('missingSolved')}
              className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-3 py-1 font-medium transition ${
                filter === 'missingSolved'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                  : missingSolvedCount > 0
                    ? 'bg-amber-950/30 text-amber-300'
                    : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Ждут заметки ({missingSolvedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('withNotes')}
              className={`min-h-8 rounded-lg px-3 py-1 font-medium transition ${
                filter === 'withNotes'
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              Записаны ({withNotesCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('allActive')}
              className={`min-h-8 rounded-lg px-3 py-1 font-medium transition ${
                filter === 'allActive'
                  ? 'bg-purple-500/20 text-purple-200 ring-1 ring-purple-500/40'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              Все ({activeSouvenirModules.length})
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-slate-800 p-10 text-center">
          <p className="text-sm text-slate-400">
            {filter === 'missingSolved'
              ? 'Здесь автоматически появятся модули с вопросами для Souvenir сразу после того, как вы отметите их решёнными.'
              : filter === 'withNotes'
                ? 'Пока нет сохранённых ответов для Souvenir.'
                : 'Ничего не найдено.'}
          </p>
          {filter !== 'allActive' && (
            <button
              type="button"
              onClick={() => setFilter('allActive')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-purple-300 hover:border-purple-500/50"
            >
              Показать все {activeSouvenirModules.length} модулей заранее
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filtered.map((mod) => {
            const note = souvenirNotes[mod.id]?.text ?? '';
            const isSolved = modulesState[mod.id]?.status === 'solved';
            const missingAfterSolve = isSolved && !note.trim();

            return (
              <div
                key={mod.id}
                className={`space-y-2 rounded-xl border p-3.5 ${
                  missingAfterSolve
                    ? 'border-amber-500/50 bg-amber-950/20'
                    : note.trim()
                      ? 'border-purple-500/40 bg-purple-950/15'
                      : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">{mod.name}</span>
                    {mod.origin === 'vanilla' && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        Vanilla
                      </span>
                    )}
                  </div>
                  {isSolved ? (
                    missingAfterSolve ? (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        <AlertTriangle className="h-3 w-3" /> Запиши
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Готово
                      </span>
                    )
                  ) : (
                    <span className="text-[10px] text-slate-500">Не решён</span>
                  )}
                </div>

                <ul className="space-y-0.5 text-xs text-purple-200/85">
                  {mod.souvenirQuestions.map((q, idx) => (
                    <li key={idx}>• {q}</li>
                  ))}
                </ul>

                <input
                  type="text"
                  value={note}
                  onChange={(e) => onUpdateNote(mod.id, e.target.value)}
                  placeholder="Записать ответ…"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-purple-400 focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
