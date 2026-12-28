import { useEffect, useMemo, useState } from 'react';
import { CENTURION_MODULES } from './data/centurionModules';
import type { TabId } from './types/copilot';
import { analyzeEdgework } from './domain/edgework';
import { evaluateTurnTheKeys } from './domain/turnTheKeys';
import {
  changeStrikesAction,
  claimToggleAction,
  clearEdgeworkAction,
  fmnClearAction,
  fmnDeleteLastAction,
  fmnSetCheckedAction,
  fmnSetDisplayAction,
  fmnSetManualAction,
  fmnToggleAutoAction,
  solveToggleAction,
  toggleLeftKeyAction,
  toggleRightKeyAction,
  toggleVanillaActiveAction,
  updateEdgeworkAction,
  updateNeedyAction,
  updateNotesAction,
  updateSouvenirNoteAction,
  updateTurnTheKeyAction,
} from './domain/bombActions';
import { useRoomState } from './hooks/useRoomState';
import { TopBar } from './components/TopBar';
import { TabNav } from './components/TabNav';
import { ModulesTab } from './components/ModulesTab';
import { EdgeworkTab } from './components/EdgeworkTab';
import { FmnTab } from './components/FmnTab';
import { SouvenirTab } from './components/SouvenirTab';
import { TurnTheKeysTab } from './components/TurnTheKeysTab';
import { SetupModal } from './components/SetupModal';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('modules');
  const [setupOpen, setSetupOpen] = useState(false);

  const {
    roomId,
    roomPassword,
    profile,
    state,
    peers,
    syncStatus,
    syncError,
    relayCount,
    updateState,
    updateProfile,
    switchRoom,
    resetBomb,
    getInviteUrl,
  } = useRoomState(CENTURION_MODULES, activeTab);

  // Alt+1..5 tab navigation (safe while typing inside inputs)
  useEffect(() => {
    const map: Record<string, TabId> = {
      '1': 'modules',
      '2': 'edgework',
      '3': 'fmn',
      '4': 'souvenir',
      '5': 'ttk',
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && map[e.key]) {
        e.preventDefault();
        setActiveTab(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Memoize Edgework analysis once for TopBar, EdgeworkTab, and FmnTab
  const ew = useMemo(() => analyzeEdgework(state.edgework), [state.edgework]);

  const ttkEval = useMemo(
    () => evaluateTurnTheKeys(state.modules, state.turnTheKeys, CENTURION_MODULES),
    [state.modules, state.turnTheKeys],
  );

  const { activeCount, solvedCount, souvenirWarningCount, fmnStageCount } = useMemo(() => {
    let active = 0;
    let solved = 0;
    let souvWarn = 0;

    for (const mod of CENTURION_MODULES) {
      const rt = state.modules[mod.id];
      const isActive = rt?.activeOnBomb ?? mod.origin === 'modded';
      if (!isActive) continue;
      active++;
      if (rt?.status === 'solved') {
        solved++;
        if (
          mod.souvenirSupported &&
          mod.id !== 'SouvenirModule' &&
          !(state.souvenir[mod.id]?.text ?? '').trim()
        ) {
          souvWarn++;
        }
      }
    }

    const stagesCount = Object.values(state.fmn.stages).filter(
      (s) =>
        typeof s.displayDigit === 'number' ||
        (!state.fmn.autoCalc && typeof s.manualCalcDigit === 'number'),
    ).length;

    return {
      activeCount: active,
      solvedCount: solved,
      souvenirWarningCount: souvWarn,
      fmnStageCount: stagesCount,
    };
  }, [state.modules, state.souvenir, state.fmn.stages, state.fmn.autoCalc]);

  const handleCopyInvite = async (): Promise<string | null> => {
    const url = getInviteUrl();
    try {
      if (!navigator.clipboard?.writeText) {
        return url;
      }
      await navigator.clipboard.writeText(url);
      return null;
    } catch {
      return url;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <TopBar
        roomId={roomId}
        roomPassword={roomPassword}
        profile={profile}
        peers={peers}
        syncStatus={syncStatus}
        syncError={syncError}
        relayCount={relayCount}
        ew={ew}
        strikes={state.strikes.count}
        turnTheKey={state.turnTheKey}
        onCopyInvite={handleCopyInvite}
        onSwitchRoom={switchRoom}
        onUpdateProfile={updateProfile}
        onChangeStrikes={(delta) =>
          updateState((prev) => changeStrikesAction(prev, delta, profile.clientId))
        }
        onResetBomb={resetBomb}
        onJumpToTab={setActiveTab}
        onOpenSetup={() => setSetupOpen(true)}
      />

      <TabNav
        activeTab={activeTab}
        uiMode={profile.uiMode}
        onChangeTab={setActiveTab}
        solvedCount={solvedCount}
        activeCount={activeCount}
        fmnStageCount={fmnStageCount}
        souvenirWarningCount={souvenirWarningCount}
        ttkReadyAlert={ttkEval.rightReady || ttkEval.leftReady}
      />

      <main className="mx-auto max-w-[1440px] px-3 py-4">
        {activeTab === 'modules' && (
          <ModulesTab
            catalog={CENTURION_MODULES}
            modulesState={state.modules}
            souvenirNotes={state.souvenir}
            needyName={state.needyName.value}
            ttkEval={ttkEval}
            profile={profile}
            peers={peers}
            onClaimToggle={(id) =>
              updateState((prev) => claimToggleAction(prev, id, profile))
            }
            onSolveToggle={(id) =>
              updateState((prev) => solveToggleAction(prev, id, profile.clientId, profile.name))
            }
            onToggleVanillaActive={(id) =>
              updateState((prev) => toggleVanillaActiveAction(prev, id, profile.clientId))
            }
            onUpdateSouvenirNote={(id, text) =>
              updateState(
                (prev) => updateSouvenirNoteAction(prev, id, text, profile.clientId),
                false,
              )
            }
            onUpdateNeedy={(val) =>
              updateState((prev) => updateNeedyAction(prev, val, profile.clientId), false)
            }
            onChangeUiMode={(mode) => updateProfile({ uiMode: mode })}
            onDismissWelcome={() => updateProfile({ welcomeDismissed: true })}
            onOpenSetup={() => setSetupOpen(true)}
          />
        )}

        {activeTab === 'edgework' && (
          <EdgeworkTab
            edgework={state.edgework}
            ew={ew}
            notes={state.notes.text}
            uiMode={profile.uiMode}
            onUpdateEdgework={(fn) =>
              updateState((prev) => updateEdgeworkAction(prev, fn, profile.clientId), false)
            }
            onClearEdgework={() =>
              updateState((prev) => clearEdgeworkAction(prev, profile.clientId))
            }
            onUpdateNotes={(text) =>
              updateState((prev) => updateNotesAction(prev, text, profile.clientId), false)
            }
          />
        )}

        {activeTab === 'fmn' && (
          <FmnTab
            fmn={state.fmn}
            edgework={state.edgework}
            ew={ew}
            uiMode={profile.uiMode}
            onToggleAutoCalc={(auto) =>
              updateState((prev) => fmnToggleAutoAction(prev, auto, profile.clientId))
            }
            onSetStageDisplay={(n, d) =>
              updateState((prev) => fmnSetDisplayAction(prev, n, d, profile.clientId))
            }
            onSetStageManualCalc={(n, d) =>
              updateState((prev) => fmnSetManualAction(prev, n, d, profile.clientId))
            }
            onDeleteLastStage={() =>
              updateState((prev) => fmnDeleteLastAction(prev, profile.clientId))
            }
            onSetCheckedCount={(count) =>
              updateState((prev) => fmnSetCheckedAction(prev, count, profile.clientId))
            }
            onClearFmn={() => updateState((prev) => fmnClearAction(prev, profile.clientId))}
          />
        )}

        {activeTab === 'souvenir' && (
          <SouvenirTab
            catalog={CENTURION_MODULES}
            modulesState={state.modules}
            souvenirNotes={state.souvenir}
            onUpdateNote={(id, text) =>
              updateState(
                (prev) => updateSouvenirNoteAction(prev, id, text, profile.clientId),
                false,
              )
            }
          />
        )}

        {activeTab === 'ttk' && (
          <TurnTheKeysTab
            modulesState={state.modules}
            ttkState={state.turnTheKeys}
            turnTheKey={state.turnTheKey}
            ttkEval={ttkEval}
            onToggleRightTurned={() =>
              updateState((prev) => toggleRightKeyAction(prev, profile.clientId))
            }
            onToggleLeftTurned={() =>
              updateState((prev) => toggleLeftKeyAction(prev, profile.clientId))
            }
            onUpdateTurnTheKey={(patch) =>
              updateState(
                (prev) => updateTurnTheKeyAction(prev, patch, profile.clientId),
                false,
              )
            }
            onSolveToggle={(id) =>
              updateState((prev) => solveToggleAction(prev, id, profile.clientId, profile.name))
            }
          />
        )}
      </main>

      <SetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
}

export default App;
