import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  PeerPresence,
  SyncStatus,
  TabId,
  TurnTheKeyState,
  UiMode,
  UserProfile,
} from '../types/copilot';
import type { EdgeworkAnalysis } from '../domain/edgework';
import { getClockMultiplier } from '../domain/edgework';
import { generateRoomPassword, PEER_COLORS } from '../domain/constants';

interface TopBarProps {
  roomId: string;
  roomPassword: string;
  profile: UserProfile;
  peers: PeerPresence[];
  syncStatus: SyncStatus;
  syncError: string | null;
  relayCount: { open: number; total: number };
  ew: EdgeworkAnalysis;
  strikes: number;
  turnTheKey: TurnTheKeyState;
  onCopyInvite: () => Promise<string | null>;
  onSwitchRoom: (nextRoom: string, nextPassword?: string) => void;
  onUpdateProfile: (patch: Partial<Omit<UserProfile, 'clientId'>>) => void;
  onChangeStrikes: (delta: number) => void;
  onResetBomb: () => void;
  onJumpToTab: (tab: TabId) => void;
  onOpenSetup: () => void;
}

export function TopBar({
  roomId,
  roomPassword,
  profile,
  peers,
  syncStatus,
  syncError,
  relayCount,
  ew,
  strikes,
  turnTheKey,
  onCopyInvite,
  onSwitchRoom,
  onUpdateProfile,
  onChangeStrikes,
  onResetBomb,
  onJumpToTab,
  onOpenSetup,
}: TopBarProps) {
  const [copied, setCopied] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [roomInput, setRoomInput] = useState(roomId);
  const [passInput, setPassInput] = useState(roomPassword);
  const [showPass, setShowPass] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [confirmReset, setConfirmReset] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const multiplier = getClockMultiplier(strikes);
  const hasEdgework = ew.hasSerial || ew.totalBatteries > 0 || ew.litCount + ew.unlitCount > 0 || ew.totalPorts > 0;

  useEffect(() => {
    setRoomInput(roomId);
    setPassInput(roomPassword);
    setConfirmReset(false);
  }, [roomId, roomPassword]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setConfirmReset(false);
        setFallbackUrl(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const failedUrl = await onCopyInvite();
    if (failedUrl === null) {
      setCopied(true);
      setFallbackUrl(null);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      // Non-blocking fallback for HTTP LAN origins without navigator.clipboard
      setFallbackUrl(failedUrl);
    }
  };

  const handleRoomSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ name: nameInput });
    onSwitchRoom(roomInput, passInput);
    setMenuOpen(false);
  };

  const setUiMode = (mode: UiMode) => {
    onUpdateProfile({ uiMode: mode });
  };

  const dotColor =
    syncStatus === 'synced'
      ? 'bg-emerald-400'
      : syncStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-rose-400';

  const statusLabel =
    syncStatus === 'synced'
      ? `Реле: ${relayCount.open}/${relayCount.total}`
      : syncStatus === 'connecting'
        ? 'Подключение…'
        : 'Ошибка реле';

  return (
    <header className="border-b border-slate-800 bg-slate-950/95 md:sticky md:top-0 md:z-30 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2">
        {/* Left: Brand + Unified Room/Profile Chip + Invite Link */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 pr-1">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-bold tracking-tight text-slate-100">
              Centurion
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setNameInput(profile.name);
              setRoomInput(roomId);
              setPassInput(roomPassword);
              setMenuOpen((v) => !v);
            }}
            className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 transition hover:border-slate-700"
            title={`${statusLabel}. Нажми, чтобы настроить комнату, пароль или имя`}
          >
            <span className={`h-2 w-2 rounded-full ${dotColor}`} />
            <span className="font-mono font-semibold tabular-nums">{roomId}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300 tabular-nums">{peers.length + 1}</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-medium text-sky-300 transition hover:border-sky-500/40 hover:bg-slate-800"
            title="Скопировать ссылку-приглашение (с кодом и паролем)"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Готово' : 'Ссылка'}</span>
          </button>
        </div>

        {/* Center: Compact Edgework + Strikes + Key Timer */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpToTab('edgework')}
            className={`inline-flex min-h-8 items-center gap-2 rounded-lg border px-2.5 py-1 text-xs transition ${
              hasEdgework
                ? 'border-slate-800 bg-slate-900 text-slate-200 hover:border-sky-500/40'
                : 'border-dashed border-slate-700 bg-transparent text-slate-400 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            {hasEdgework ? (
              <>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  {ew.normalizedSerial || '—'}
                </span>
                <span className="text-slate-500 tabular-nums">
                  {ew.totalBatteries}б/{ew.batteryHolders}д
                </span>
                {ew.litCount > 0 && (
                  <span className="text-emerald-300">
                    {ew.litList.join(' ')}
                  </span>
                )}
              </>
            ) : (
              <span>+ Заполнить Edgework</span>
            )}
          </button>

          {/* Strikes stepper (touch-friendly) */}
          <div className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-1.5 text-xs">
            <button
              type="button"
              onClick={() => onChangeStrikes(-1)}
              disabled={strikes <= 0}
              className="flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-slate-800 disabled:opacity-30 sm:h-6 sm:w-6"
              aria-label="Уменьшить страйки"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span
              className={`min-w-[40px] text-center font-mono font-semibold tabular-nums ${
                strikes === 0 ? 'text-slate-300' : strikes >= 4 ? 'text-rose-400' : 'text-amber-300'
              }`}
              title="Страйки (лимит 10)"
            >
              {strikes}/10
            </span>
            <button
              type="button"
              onClick={() => onChangeStrikes(1)}
              disabled={strikes >= 10}
              className="flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-slate-800 disabled:opacity-30 sm:h-6 sm:w-6"
              aria-label="Увеличить страйки"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            {strikes > 0 && (
              <span
                className="ml-0.5 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300 tabular-nums"
                title="Ускорение таймера бомбы"
              >
                {multiplier.toFixed(multiplier % 0.5 === 0 ? 1 : 2)}×
              </span>
            )}
          </div>

          {turnTheKey.targetTime && !turnTheKey.turned && (
            <button
              type="button"
              onClick={() => onJumpToTab('ttk')}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-300 tabular-nums hover:bg-amber-500/25"
              title="Время поворота Turn the Key"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {turnTheKey.targetTime}
            </button>
          )}
        </div>

        {/* Right: Setup/Manuals + New Bomb */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSetup}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-amber-500/50 hover:text-amber-200"
          >
            <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
            <span>Старт и моды</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/60 px-2 text-xs">
              <span className="text-rose-200">Сброс?</span>
              <button
                type="button"
                onClick={() => {
                  onResetBomb();
                  setConfirmReset(false);
                }}
                className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-500"
              >
                Да
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-600"
              >
                Нет
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              title="Сбросить бомбу для всей команды"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Сброс</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync error banner */}
      {syncError && (
        <div className="flex items-center justify-center gap-2 border-t border-rose-500/30 bg-rose-950/70 px-3 py-1.5 text-xs text-rose-200">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>{syncError}</span>
        </div>
      )}

      {/* Non-blocking manual copy fallback (for plain HTTP LAN) */}
      {fallbackUrl && (
        <div className="border-t border-sky-500/30 bg-slate-900 px-3 py-2">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300">Скопируй ссылку вручную:</span>
            <input
              type="text"
              readOnly
              value={fallbackUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-[200px] flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-sky-300"
            />
            <button
              type="button"
              onClick={() => setFallbackUrl(null)}
              className="rounded bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}

      {/* Unified Room + Profile + Mode Popover */}
      {menuOpen && (
        <div className="border-t border-slate-800 bg-slate-900 px-3 py-3">
          <form
            onSubmit={handleRoomSave}
            className="mx-auto grid max-w-[1440px] grid-cols-1 gap-4 text-xs md:grid-cols-3"
          >
            {/* Col 1: Room & Password */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                <span>Комната и пароль (WSS E2EE)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Код комнаты</span>
                  <input
                    type="text"
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Пароль шифрования</span>
                  <div className="flex items-center gap-1">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={passInput}
                      onChange={(e) => setPassInput(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="rounded border border-slate-700 bg-slate-950 p-1.5 text-slate-400 hover:text-slate-200"
                      title={showPass ? 'Скрыть пароль' : 'Показать пароль'}
                    >
                      {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassInput(generateRoomPassword())}
                      className="rounded border border-slate-700 bg-slate-950 p-1.5 text-slate-400 hover:text-slate-200"
                      title="Сгенерировать новый пароль"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </label>
              </div>
              <div className="text-[11px] text-slate-400">
                Статус: <span className="text-slate-200">{statusLabel}</span> · Участников онлайн:{' '}
                <span className="text-slate-200">{peers.length + 1}</span>
              </div>
              {peers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {peers.map((p) => (
                    <span
                      key={p.clientId}
                      className="inline-flex items-center gap-1 rounded bg-slate-950 px-2 py-0.5 text-[11px] text-slate-200"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Col 2: Profile */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-200">Твой профиль</div>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Имя (показывается на взятых модулях)</span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={24}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-[11px] text-slate-400">Цвет:</span>
                {PEER_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdateProfile({ color: c })}
                    className={`h-5 w-5 rounded-full transition ${
                      profile.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'opacity-65 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Цвет ${c}`}
                  />
                ))}
              </div>
            </div>

            {/* Col 3: Mode & Actions */}
            <div className="flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-200">Плотность интерфейса</div>
                <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setUiMode('simple')}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      profile.uiMode === 'simple'
                        ? 'bg-sky-600/30 text-sky-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Простой
                  </button>
                  <button
                    type="button"
                    onClick={() => setUiMode('full')}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      profile.uiMode === 'full'
                        ? 'bg-amber-600/30 text-amber-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Полный
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  «Простой» прячет лишние бейджи, чтобы глаза не разбегались. «Полный» показывает сложность, BOSS, DEATH и доп. фильтры.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500"
                >
                  Применить
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-300 hover:bg-slate-700"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </header>
  );
}
