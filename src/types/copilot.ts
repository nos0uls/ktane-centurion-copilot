export type TabId = 'modules' | 'edgework' | 'fmn' | 'souvenir' | 'ttk';

export type UiMode = 'simple' | 'full';

export type IndicatorName =
  | 'SND'
  | 'CLR'
  | 'CAR'
  | 'IND'
  | 'FRQ'
  | 'SIG'
  | 'NSA'
  | 'MSA'
  | 'TRN'
  | 'BOB'
  | 'FRK';

export type IndicatorState = 'none' | 'lit' | 'unlit';

export type PortType = 'dvid' | 'parallel' | 'ps2' | 'rj45' | 'serial' | 'rca';

export type Difficulty = 'Trivial' | 'VeryEasy' | 'Easy' | 'Medium' | 'Hard' | 'VeryHard' | 'Unknown';

export type TtkRole = 'rightBefore' | 'rightAfter' | 'leftBefore' | 'leftAfter';

export interface LwwStamp {
  updatedAt: number;
  updatedBy?: string;
}

export interface ModuleDefinition {
  id: string;
  name: string;
  origin: 'modded' | 'vanilla';
  defuserDifficulty: Difficulty;
  expertDifficulty: Difficulty;
  bossStatus: string | null;
  quirks: string[];
  souvenirSupported: boolean;
  souvenirQuestions: string[];
  ttkRoles: TtkRole[];
  manualUrl: string;
  condensedManualUrl?: string;
  interactiveManualUrl?: string;
  ruManualUrl?: string;
}

export interface NeedyOption {
  id: string;
  name: string;
  manualUrl: string;
}

export interface EdgeworkState extends LwwStamp {
  serial: string;
  aaBatteries: number;
  dBatteries: number;
  indicators: Record<IndicatorName, IndicatorState>;
  ports: Record<PortType, number>;
  emptyPlates: number;
}

export interface ModuleRuntimeState extends LwwStamp {
  status: 'open' | 'claimed' | 'solved';
  claimedById: string | null;
  claimedByName: string | null;
  solvedById?: string | null;
  solvedByName?: string | null;
  activeOnBomb: boolean;
}

export interface FmnStageEntry extends LwwStamp {
  displayDigit: number | null;
  manualCalcDigit: number | null;
}

export interface SouvenirNoteEntry extends LwwStamp {
  text: string;
}

export interface TurnTheKeysState extends LwwStamp {
  rightTurned: boolean;
  leftTurned: boolean;
}

export interface TurnTheKeyState extends LwwStamp {
  targetTime: string;
  turned: boolean;
}

export interface FmnState extends LwwStamp {
  autoCalc: boolean;
  stages: Record<number, FmnStageEntry>;
  checkedCount: number;
}

export interface SharedBombState {
  version: 2;
  resetEpoch: number;
  lamportClock: number;
  edgework: EdgeworkState;
  strikes: LwwStamp & { count: number };
  needyName: LwwStamp & { value: string };
  modules: Record<string, ModuleRuntimeState>;
  fmn: FmnState;
  souvenir: Record<string, SouvenirNoteEntry>;
  turnTheKeys: TurnTheKeysState;
  turnTheKey: TurnTheKeyState;
  notes: LwwStamp & { text: string };
}

export interface UserProfile {
  clientId: string;
  name: string;
  color: string;
  uiMode: UiMode;
  welcomeDismissed: boolean;
}

export interface PeerPresence {
  clientId: string;
  name: string;
  activeTab: TabId;
  color: string;
  lastSeen: number;
}

export type SyncStatus = 'connecting' | 'synced' | 'error';
