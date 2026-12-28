import {
  BookOpenCheck,
  CheckSquare,
  Cpu,
  KeyRound,
  ListOrdered,
} from 'lucide-react';
import type { TabId, UiMode } from '../types/copilot';
import { TABS } from '../domain/constants';

interface TabNavProps {
  activeTab: TabId;
  uiMode: UiMode;
  onChangeTab: (tab: TabId) => void;
  solvedCount: number;
  activeCount: number;
  fmnStageCount: number;
  souvenirWarningCount: number;
  ttkReadyAlert: boolean;
}

const TAB_ICONS: Record<TabId, typeof CheckSquare> = {
  modules: CheckSquare,
  edgework: Cpu,
  fmn: ListOrdered,
  souvenir: BookOpenCheck,
  ttk: KeyRound,
};

export function TabNav({
  activeTab,
  uiMode,
  onChangeTab,
  solvedCount,
  activeCount,
  fmnStageCount,
  souvenirWarningCount,
  ttkReadyAlert,
}: TabNavProps) {
  return (
    <nav className="border-b border-slate-800 bg-slate-950/80">
      <div className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-3 py-2">
        {TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;

          let badge: { text: string; cls: string } | null = null;
          if (tab.id === 'modules') {
            badge = {
              text: `${solvedCount}/${activeCount}`,
              cls:
                solvedCount >= activeCount
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-300',
            };
          } else if (tab.id === 'fmn' && fmnStageCount > 0) {
            badge = { text: `${fmnStageCount}`, cls: 'bg-sky-500/20 text-sky-300' };
          } else if (tab.id === 'souvenir' && souvenirWarningCount > 0) {
            badge = {
              text: `${souvenirWarningCount}`,
              cls: 'bg-amber-500/25 text-amber-300',
            };
          } else if (tab.id === 'ttk' && ttkReadyAlert) {
            badge = {
              text: 'готов',
              cls: 'bg-emerald-500/25 text-emerald-300',
            };
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              title={`${tab.label} (${tab.shortcut})`}
              className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-100'
                  : 'border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {badge && (
                <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${badge.cls}`}>
                  {badge.text}
                </span>
              )}
              {uiMode === 'full' && (
                <span className="hidden font-mono text-[10px] text-slate-600 lg:inline">
                  {tab.shortcut}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
