export const CATALOG_KEYS = [
  'csharp-standard',
  'csharp-modal',
  'csharp-mdi',
  'csharp-inherited',
  'csharp-shaped',
  'electron-native',
  'electron-frameless',
  'electron-linked',
  'electron-overlay',
  'electron-worker',
] as const;

export const INTERACTION_KEYS = [
  'dialog-message',
  'dialog-file',
  'notify-os',
  'toast-inapp',
] as const;

export type CatalogKey = (typeof CATALOG_KEYS)[number];
export type InteractionKey = (typeof INTERACTION_KEYS)[number];
export type CatalogEntryKey = CatalogKey | InteractionKey;
export type AppState = 'boot' | 'environment-check' | 'terms' | 'login' | 'setup' | 'workbench' | 'failure';
export type WindowRole = 'home' | CatalogEntryKey;
export type Direction = 'rtl' | 'ltr';
export type ColorTheme = 'light' | 'dark';
export type StructuralStyle = 'winforms-classic' | 'electron-modern' | 'compact-workbench' | 'high-clarity';
export type BaseTemplate = 'classic' | 'modern-base';
export type ModalChoice = 'OK' | 'Cancel' | 'Retry';

export type Control =
  | { op: 'open-extra' }
  | { op: 'text'; text: string }
  | { op: 'result'; result: 'OK' | 'Cancel' | 'Retry' }
  | { op: 'mdi-event'; event: 'add' | 'cascade' | 'tile' | 'minimize' | 'restore' | 'closeAll' }
  | { op: 'template-toggle' }
  | { op: 'shape-radius'; radius: number }
  | { op: 'pin'; enabled: boolean }
  | { op: 'maximize' | 'minimize' | 'restore' | 'close' }
  | { op: 'title-style'; style: 'windows' | 'macos' }
  | { op: 'detach' | 'reset' }
  | { op: 'opacity'; value: number }
  | { op: 'pass5s' }
  | { op: 'reveal' | 'hide' };

export type MessageType = 'info' | 'warning' | 'error' | 'question';
export interface MessageReq {
  type: MessageType;
  title: string;
  message: string;
  checkboxLabel: string;
}
export interface MessageResult {
  response: 0 | 1 | 2;
  buttonLabel: 'Yes' | 'No' | 'Cancel';
  checkboxChecked: boolean;
}

export type FileMode = 'open-single' | 'open-multi' | 'open-dir' | 'save';
export type FileExtension = 'png' | 'jpg' | 'txt' | 'json';
export interface FileReq {
  mode: FileMode;
  extensions?: FileExtension[];
  defaultPath?: string;
}
export type FileResult =
  | { canceled: true; paths: [] }
  | { canceled: false; paths: [string, ...string[]] };

export interface Notice {
  title: string;
  body: string;
  iconKey: 'lab' | 'info' | 'alert';
}
export interface TaskCommand {
  op: 'start' | 'status';
}
export interface TaskEvent {
  kind: 'progress' | 'done' | 'error';
  jobId: string;
  done: number;
  total: number;
  pct: number;
  reason?: string;
}
export interface LogEntry {
  id: string;
  ts: string;
  reqId: string;
  source: string;
  type: string;
  text: string;
}

export interface EnvironmentReport {
  platform: 'win32' | 'darwin' | 'linux' | string;
  arch: string;
  osRelease: string;
  electronVersion: string;
  chromiumVersion: string;
  nodeVersion: string;
  displaySession: 'x11' | 'wayland' | 'unknown' | 'not-applicable';
  capabilities: {
    notifications: 'native' | 'simulated' | 'unavailable';
    transparency: 'native' | 'simulated' | 'unavailable';
    realm: 'native' | 'unavailable';
  };
  compatible: boolean;
  incompatibilityReasons: string[];
}

export interface AppStateSnapshot {
  state: AppState;
  env: EnvironmentReport;
  preferences: {
    theme: ColorTheme;
    style: StructuralStyle;
    dir: Direction;
  };
  onboarding: {
    termsAccepted: boolean;
    setupCompleted: boolean;
    learnerAlias: string;
  };
}

export interface LabApi {
  openWindow: (key: CatalogEntryKey) => void;
  sendControl: (command: Control) => void;
  onWindowCommand: (callback: (command: Control) => void) => () => void;
  showMessage: (request: MessageReq) => Promise<MessageResult>;
  openFileDialog: (request: FileReq) => Promise<FileResult>;
  sendNotification: (notice: Notice) => void;
  startWorkerTask: () => void;
  onWorkerEvent: (callback: (event: TaskEvent) => void) => () => void;
  onConsoleLog: (callback: (entry: LogEntry) => void) => () => void;
  getAppBootState: () => Promise<AppStateSnapshot>;
  advanceOnboarding: (action: OnboardingAction) => Promise<AppStateSnapshot>;
  getInheritedTemplate: () => Promise<BaseTemplate>;
}

export type OnboardingAction =
  | { action: 'accept-terms' }
  | { action: 'continue-login' }
  | { action: 'complete-setup'; learnerAlias?: string }
  | { action: 'retry-environment' };

export type InternalOnboardingRequest =
  | { op: 'get-state' }
  | { op: 'advance'; action: OnboardingAction };

export const INTERNAL_ONBOARDING_CHANNEL = 'internal:onboarding' as const;
export const INTERNAL_BASE_TEMPLATE_CHANNEL = 'internal:base-template' as const;

export interface IpcRequestMap {
  'window:open': { key: CatalogEntryKey };
  'window:control': Control;
  'dialog:message': MessageReq;
  'dialog:file': FileReq;
  'notify:os': Notice;
  'worker:task': TaskCommand;
}

export interface IpcResponseMap {
  'dialog:message': MessageResult;
  'dialog:file': FileResult;
}

export type IpcChannel = keyof IpcRequestMap | 'console:log' | 'window:command';
