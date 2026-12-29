import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Hand,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Difficulty,
  ModuleDefinition,
  ModuleRuntimeState,
  PeerPresence,
  SouvenirNoteEntry,
  UiMode,
  UserProfile,
} from '../types/copilot';
import type { TtkEvaluation } from '../domain/turnTheKeys';
import { COMMON_NEEDY_OPTIONS } from '../data/centurionModules';

type ModuleFilter =
  | 'active'
  | 'open'
  | 'claimed'
  | 'solved'
  | 'souvenir'
  | 'ttk'
  | 'hard'
  | 'vanilla';

interface ModulesTabProps {
  catalog: ModuleDefinition[];
  modulesState: Record<string, ModuleRuntimeState>;
  souvenirNotes: Record<string, SouvenirNoteEntry>;
  needyName: string;
  ttkEval: TtkEvaluation;
  profile: UserProfile;
  peers: PeerPresence[];
  onClaimToggle: (moduleId: string) => void;
  onSolveToggle: (moduleId: string) => void;
  onToggleVanillaActive: (moduleId: string) => void;
  onUpdateSouvenirNote: (moduleId: string, text: string) => void;
  onUpdateNeedy: (value: string) => void;
  onChangeUiMode: (mode: UiMode) => void;
  onDismissWelcome: () => void;
  onOpenSetup: () => void;
}

const DIFF_LABELS: Record<Difficulty, string> = {
  Trivial: 'Triv',
  VeryEasy: 'VEasy',
  Easy: 'Easy',
  Medium: 'Med',
  Hard: 'Hard',
  VeryHard: 'VHard',
  Unknown: '?',
};

function diffClass(d: Difficulty): string {
  if (d === 'VeryHard') return 'bg-rose-500/20 text-rose-300 border-rose-500/35';
  if (d === 'Hard') return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
  if (d === 'Medium') return 'bg-amber-500/10 text-amber-300 border-amber-500/25';
  return 'bg-slate-800 text-slate-400 border-slate-700';
}

function isSouvenirQuestionRelevant(mod: ModuleDefinition): boolean {
  // Centurion spawns only 1 Souvenir module, so it never asks about itself.
  return mod.souvenirSupported && mod.id !== 'SouvenirModule';
}

export function ModulesTab({
  catalog,
  modulesState,
  souvenirNotes,
  needyName,
  ttkEval,
  profile,
  peers,
  onClaimToggle,
  onSolveToggle,
  onToggleVanillaActive,
  onUpdateSouvenirNote,
  onUpdateNeedy,
  onChangeUiMode,
  onDismissWelcome,
  onOpenSetup,
}: ModulesTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ModuleFilter>('active');
  const [mineOnly, setMineOnly] = useState(false);
  const [needyOpen, setNeedyOpen] = useState(false);
  const [expandedSouvenir, setExpandedSouvenir] = useState<Record<string, boolean>>({});
  const [expandedManuals, setExpandedManuals] = useState<Record<string, boolean>>({});
  const [pendingSolveConfirm, setPendingSolveConfirm] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSimple = profile.uiMode === 'simple';

  // '/' focuses module search; 'Alt+M' (or 'M' outside inputs) toggles "Моё" mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM') {
        e.preventDefault();
        setMineOnly((prev) => {
          const next = !prev;
          if (next) {
            setFilter((cur) => (cur === 'active' || cur === 'open' ? 'claimed' : cur));
          }
          return next;
        });
        return;
      }

      if (!inInput && !e.altKey && !e.ctrlKey && !e.metaKey && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const peerColorMap = useMemo(() => {
    const map = new Map<string, string>();
    map.set(profile.clientId, profile.color);
    for (const p of peers) {
      map.set(p.clientId, p.color);
    }
    return map;
  }, [peers, profile]);

  const activeVanillaCount = useMemo(
    () =>
      catalog.filter(
        (m) => m.origin === 'vanilla' && (modulesState[m.id]?.activeOnBomb ?? false),
      ).length,
    [catalog, modulesState],
  );

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((m) => {
      const st = modulesState[m.id];
      const active = st?.activeOnBomb ?? m.origin === 'modded';

      if (filter === 'vanilla') {
        if (m.origin !== 'vanilla') return false;
      } else {
        if (!active) return false;
        if (filter === 'open' && st?.status !== 'open') return false;
        if (filter === 'claimed' && st?.status !== 'claimed') return false;
        if (filter === 'solved' && st?.status !== 'solved') return false;
        if (filter === 'souvenir' && !isSouvenirQuestionRelevant(m)) return false;
        if (
          filter === 'ttk' &&
          m.ttkRoles.length === 0 &&
          m.id !== 'TurnTheKey' &&
          m.id !== 'TurnTheKeyAdvanced'
        ) {
          return false;
        }
        if (
          filter === 'hard' &&
          m.expertDifficulty !== 'Hard' &&
          m.expertDifficulty !== 'VeryHard' &&
          m.defuserDifficulty !== 'Hard' &&
          m.defuserDifficulty !== 'VeryHard'
        ) {
          return false;
        }
      }

      if (mineOnly && filter !== 'active') {
        const isMine =
          st?.claimedById === profile.clientId || st?.solvedById === profile.clientId;
        if (!isMine) return false;
      }

      if (q) {
        const hay = `${m.name} ${m.id}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [catalog, modulesState, filter, mineOnly, profile.clientId, search]);

  const handleFilterClick = (id: ModuleFilter, shiftKey: boolean) => {
    if (id === 'active') {
      setFilter('active');
      setMineOnly(false);
      return;
    }
    if (shiftKey) {
      const targetFilter = id === 'open' ? 'claimed' : id;
      setFilter(targetFilter);
      setMineOnly((prev) => (filter === targetFilter ? !prev : true));
      return;
    }
    setFilter(id);
  };

  const handleFilterDoubleClick = (id: ModuleFilter) => {
    if (id === 'active') return;
    const targetFilter = id === 'open' ? 'claimed' : id;
    if (filter === targetFilter) {
      setMineOnly((prev) => !prev);
    } else {
      setFilter(targetFilter);
      setMineOnly(true);
    }
  };

  const filterButtons: Array<{ id: ModuleFilter; label: string }> = isSimple
    ? [
        { id: 'active', label: 'Все' },
        { id: 'claimed', label: 'В работе' },
        { id: 'solved', label: 'Решённые' },
        { id: 'vanilla', label: `Ванильные (${activeVanillaCount}/2)` },
      ]
    : [
        { id: 'active', label: 'Все активные' },
        { id: 'open', label: 'Свободные' },
        { id: 'claimed', label: 'В работе' },
        { id: 'solved', label: 'Решённые' },
        { id: 'souvenir', label: 'Souvenir' },
        { id: 'ttk', label: 'Turn the Keys' },
        { id: 'hard', label: 'Hard' },
        { id: 'vanilla', label: `+ Ванильные (${activeVanillaCount}/2)` },
      ];

  const handleSolveClick = (mod: ModuleDefinition, currentlySolved: boolean) => {
    if (!currentlySolved && ttkEval.blockedModuleIds.has(mod.id)) {
      setPendingSolveConfirm((cur) => (cur === mod.id ? null : mod.id));
      return;
    }
    setPendingSolveConfirm(null);
    onSolveToggle(mod.id);
  };

  const selectedNeedyOption = COMMON_NEEDY_OPTIONS.find(
    (opt) => opt.name.toLowerCase() === needyName.trim().toLowerCase(),
  );

  return (
    <div className="space-y-4">
      {/* Dismissible 3-step welcome strip for first-time players */}
      {!profile.welcomeDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-slate-100">Впервые на Centurion?</span>
            <span>① Заполни Edgework</span>
            <span>② Ищи модуль по имени и открывай мануал</span>
            <span>③ Записывай цифры FMN и ответы Souvenir</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSetup}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Моды, версия и мануалы
            </button>
            <button
              type="button"
              onClick={onDismissWelcome}
              className="rounded-lg px-2 py-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
              aria-label="Скрыть подсказку"
            >
              Скрыть
            </button>
          </div>
        </div>
      )}

      {/* Calm 2-row Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 max-w-lg">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти модуль по названию (например, Maze или Wires)…"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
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

          {/* Collapsible Needy control */}
          <button
            type="button"
            onClick={() => setNeedyOpen((v) => !v)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              needyName.trim()
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span>Needy: {needyName.trim() || 'не выбран'}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition ${needyOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Simple / Full density switch */}
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                onChangeUiMode('simple');
                if (filter === 'open' || filter === 'souvenir' || filter === 'ttk' || filter === 'hard') {
                  setFilter('active');
                  setMineOnly(false);
                }
              }}
              className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                isSimple ? 'bg-slate-800 text-slate-100' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Простой
            </button>
            <button
              type="button"
              onClick={() => onChangeUiMode('full')}
              className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                !isSimple ? 'bg-slate-800 text-amber-200' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Полный
            </button>
          </div>
        </div>

        {/* Expanded Needy picker */}
        {needyOpen && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-xs">
            <span className="text-slate-400">Отвлекающий модуль (Needy):</span>
            {COMMON_NEEDY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateNeedy(opt.name)}
                className={`rounded-md border px-2.5 py-1 transition ${
                  needyName === opt.name
                    ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.name}
              </button>
            ))}
            <input
              type="text"
              value={needyName}
              onChange={(e) => onUpdateNeedy(e.target.value)}
              placeholder="Свой…"
              className="w-36 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            {selectedNeedyOption && (
              <a
                href={selectedNeedyOption.manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-sky-300 hover:bg-slate-700"
              >
                Мануал <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Filter pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const isActiveFilter = filter === btn.id;
            const isMineActiveHere = mineOnly && isActiveFilter && btn.id !== 'active';
            return (
              <button
                key={btn.id}
                type="button"
                onClick={(e) => handleFilterClick(btn.id, e.shiftKey)}
                onDoubleClick={() => handleFilterDoubleClick(btn.id)}
                title={
                  btn.id === 'active'
                    ? 'Показать все активные модули'
                    : 'Двойной клик или Shift+клик — режим «Моё» (Alt+M)'
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isMineActiveHere
                    ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/50'
                    : isActiveFilter
                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <span>{btn.label}</span>
                {isMineActiveHere && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-300"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          {mineOnly && filter !== 'active' && (
            <button
              type="button"
              onClick={() => setMineOnly(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
              title="Выключить режим «Моё» (Alt+M)"
            >
              <span>Только моё</span>
              <X className="h-3 w-3" />
            </button>
          )}

          <span className="ml-auto text-xs text-slate-500 tabular-nums">
            {filteredModules.length} шт.
          </span>
        </div>
      </div>

      {/* Info banner in vanilla selector mode */}
      {filter === 'vanilla' && (
        <div className="rounded-lg border border-sky-500/25 bg-sky-950/25 px-3.5 py-2.5 text-xs text-sky-200">
          В Centurion случайно выпадают <strong>2 обычных (ванильных) модуля</strong>. Отметьте те, что появились на бомбе (сейчас выбрано: {activeVanillaCount}).
        </div>
      )}

      {/* Module Cards Grid */}
      {filteredModules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-500">
          Ничего не найдено. Сбросьте поиск или переключите фильтр.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredModules.map((mod) => {
            const st = modulesState[mod.id] ?? {
              status: 'open' as const,
              claimedById: null,
              claimedByName: null,
              activeOnBomb: mod.origin === 'modded',
              updatedAt: 0,
            };
            const isSolved = st.status === 'solved';
            const isClaimed = st.status === 'claimed';
            const isClaimedByMe = isClaimed && st.claimedById === profile.clientId;
            const isBlocked = ttkEval.blockedModuleIds.has(mod.id);
            const isViolated = ttkEval.violatedModuleIds.has(mod.id);
            const isInstantDeath = mod.quirks.includes('InstantDeath');
            const isBoss = mod.bossStatus === 'FullBoss';
            const isSouvRelevant = isSouvenirQuestionRelevant(mod);
            const souvNote = souvenirNotes[mod.id]?.text ?? '';
            const needsSouvNote = isSouvRelevant && isSolved && !souvNote.trim();
            const showSouvInput = Boolean(expandedSouvenir[mod.id]) || needsSouvNote;
            const isConfirmingSolve = pendingSolveConfirm === mod.id;

            if (filter === 'vanilla') {
              return (
                <div
                  key={mod.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                    st.activeOnBomb
                      ? 'border-emerald-500/50 bg-emerald-950/25'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                  }`}
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={st.activeOnBomb}
                      onChange={() => onToggleVanillaActive(mod.id)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-emerald-500"
                    />
                    <span className="text-sm font-medium text-slate-100">{mod.name}</span>
                  </label>
                  <a
                    href={mod.manualUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                    title="Открыть мануал"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              );
            }

            let cardSurface = 'border-slate-800/90 bg-slate-900/60 hover:border-slate-700';
            if (isViolated) cardSurface = 'border-rose-500/80 bg-rose-950/35';
            else if (isSolved) cardSurface = 'border-emerald-900/60 bg-emerald-950/15 opacity-75';
            else if (isBlocked) cardSurface = 'border-rose-500/45 bg-rose-950/15';
            else if (isClaimed) cardSurface = 'border-sky-500/50 bg-sky-950/20';

            return (
              <div
                key={mod.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3 transition ${cardSurface}`}
              >
                <div className="space-y-2">
                  {/* Top row: Name + Manual link (+ collapsed alternate versions toggle) */}
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`text-sm font-semibold leading-snug ${
                        isSolved
                          ? 'text-emerald-300 line-through decoration-emerald-600/60'
                          : 'text-slate-100'
                      }`}
                    >
                      {mod.name}
                    </h3>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <a
                        href={mod.manualUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-sky-300 transition hover:bg-sky-500/15"
                        title={`Открыть основной мануал ${mod.name} на ktane.timwi.de`}
                      >
                        Мануал
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {(mod.condensedManualUrl || mod.interactiveManualUrl || mod.ruManualUrl) && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedManuals((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                          }
                          className={`rounded-md p-0.5 transition ${
                            expandedManuals[mod.id]
                              ? 'bg-slate-800 text-sky-300'
                              : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                          title="Другие версии мануала (сжатый, интерактивный, русский)"
                          aria-label={`Другие версии мануала ${mod.name}`}
                          aria-expanded={Boolean(expandedManuals[mod.id])}
                        >
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition ${expandedManuals[mod.id] ? 'rotate-180' : ''}`}
                          />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsed alternate manual versions */}
                  {expandedManuals[mod.id] && (
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-[11px]">
                      {mod.condensedManualUrl && (
                        <a
                          href={mod.condensedManualUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 text-amber-300 hover:bg-slate-800"
                        >
                          Сжатый
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                      {mod.interactiveManualUrl && (
                        <a
                          href={mod.interactiveManualUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 text-emerald-300 hover:bg-slate-800"
                        >
                          Интерактивный
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                      {mod.ruManualUrl && (
                        <a
                          href={mod.ruManualUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-0.5 text-sky-300 hover:bg-slate-800"
                        >
                          Русский
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Full-mode metadata badges (hidden in Simple mode for calm scanability) */}
                  {!isSimple && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-medium">
                      <span className={`rounded border px-1.5 py-0.5 ${diffClass(mod.defuserDifficulty)}`}>
                        D:{DIFF_LABELS[mod.defuserDifficulty]}
                      </span>
                      <span className={`rounded border px-1.5 py-0.5 ${diffClass(mod.expertDifficulty)}`}>
                        E:{DIFF_LABELS[mod.expertDifficulty]}
                      </span>
                      {mod.origin === 'vanilla' && (
                        <span className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-slate-200">
                          Vanilla
                        </span>
                      )}
                      {isBoss && (
                        <span className="rounded border border-fuchsia-500/40 bg-fuchsia-500/15 px-1.5 py-0.5 font-semibold text-fuchsia-300">
                          BOSS
                        </span>
                      )}
                      {isInstantDeath && (
                        <span className="inline-flex items-center gap-0.5 rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-300">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          DEATH
                        </span>
                      )}
                      {isSouvRelevant && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSouvenir((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                          }
                          className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 transition ${
                            souvNote.trim()
                              ? 'border-purple-500/50 bg-purple-500/20 text-purple-200'
                              : 'border-purple-500/35 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20'
                          }`}
                        >
                          <Sparkles className="h-2.5 w-2.5" />
                          SOUV{souvNote.trim() ? ' ✓' : ''}
                        </button>
                      )}
                      {mod.ttkRoles.includes('rightBefore') && (
                        <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-amber-300">
                          ДО Прав. ключа
                        </span>
                      )}
                      {mod.ttkRoles.includes('leftBefore') && (
                        <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 text-cyan-300">
                          ДО Лев. ключа
                        </span>
                      )}
                    </div>
                  )}

                  {/* Critical contextual alert: Turn the Keys lock */}
                  {isBlocked && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-medium text-rose-200">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>{ttkEval.blockedReasons[mod.id]}</span>
                    </div>
                  )}

                  {/* Inline non-blocking confirm when trying to solve a locked module */}
                  {isConfirmingSolve && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/50 bg-rose-950/70 px-2.5 py-1.5 text-[11px] text-rose-100">
                      <span>Точно решить до ключа?</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingSolveConfirm(null);
                            onSolveToggle(mod.id);
                          }}
                          className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-500"
                        >
                          Да
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingSolveConfirm(null)}
                          className="rounded bg-slate-700 px-2 py-0.5 text-slate-200"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Claimed badge */}
                  {isClaimed && st.claimedByName && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-200">
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            (st.claimedById && peerColorMap.get(st.claimedById)) || '#38bdf8',
                        }}
                      />
                      <span>В работе: {st.claimedByName}</span>
                    </div>
                  )}

                  {/* Contextual Souvenir note (shown only after solve in Simple mode, or toggled in Full) */}
                  {showSouvInput && (
                    <div className="space-y-1">
                      {needsSouvNote && (
                        <div className="text-[11px] font-medium text-amber-300">
                          Запиши ответ для Souvenir:
                        </div>
                      )}
                      <input
                        type="text"
                        value={souvNote}
                        onChange={(e) => onUpdateSouvenirNote(mod.id, e.target.value)}
                        placeholder={mod.souvenirQuestions[0] ?? 'Заметка для Souvenir…'}
                        className="w-full rounded-lg border border-purple-500/40 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Action buttons (touch-friendly) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onClaimToggle(mod.id)}
                    disabled={isSolved}
                    className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition disabled:opacity-40 sm:min-h-8 ${
                      isClaimedByMe
                        ? 'border-sky-500/50 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                        : isClaimed
                          ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-sky-500/40 hover:text-sky-200'
                    }`}
                  >
                    <Hand className="h-3.5 w-3.5" />
                    {isClaimedByMe ? 'Снять' : isClaimed ? 'Перехватить' : 'Взять'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSolveClick(mod, isSolved)}
                    className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold transition sm:min-h-8 ${
                      isSolved
                        ? 'border-emerald-500/50 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/30'
                        : isBlocked
                          ? 'border-rose-500/40 bg-rose-950/50 text-rose-200 hover:bg-rose-900/50'
                          : 'border-slate-700 bg-slate-950/80 text-slate-100 hover:border-emerald-500/50 hover:bg-emerald-500/15 hover:text-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isSolved ? 'Решён' : 'Решить'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
