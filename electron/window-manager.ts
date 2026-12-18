import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  WebContents,
  WebFrameMain,
} from 'electron';
import { resolve } from 'node:path';
import type { CatalogEntryKey, Control, LogEntry, WindowRole } from '../src/shared/ipc.types';
import { controlSchemaForRole } from '../src/shared/playground-registry';
import { ALLOWED_UI, selectWindowSlot } from './window-policies';

export type WindowLifecycleState = 'reserved' | 'loadFile' | 'active' | 'closed';

export interface WindowManagerDependencies {
  createWindow: (options: BrowserWindowConstructorOptions) => BrowserWindow;
  getAppPath: () => string;
  getDevelopmentUrl: () => string | undefined;
  secureWindow: (window: BrowserWindow, developmentUrl?: string) => void;
  shouldUseTitleBarOverlay: () => boolean;
  onOpened?: (role: WindowRole, key: CatalogEntryKey | undefined, windowId: number, webContentsId: number, parentId?: number) => void;
  onClosed?: (role: WindowRole, key: CatalogEntryKey | undefined, windowId: number) => void;
}

interface ManagedWindow {
  window: BrowserWindow;
  role: WindowRole;
  key?: CatalogEntryKey;
  slot: string;
  state: WindowLifecycleState;
  cleanup: Set<() => void>;
}

export interface WindowOpenResult {
  key: CatalogEntryKey;
  slot: string;
  status: 'opened' | 'focused' | 'hidden' | 'failed';
  windowId?: number;
  detail: string;
}

export interface WindowControlResult {
  status: 'observed' | 'forwarded' | 'requested' | 'rejected' | 'failed';
  detail: string;
  observed?: boolean | number | string;
}

export class WindowManager {
  private readonly byId = new Map<number, ManagedWindow>();
  private readonly byContentsId = new Map<number, number>();
  private readonly byKey = new Map<string, number>();
  private readonly openingBySlot = new Map<string, Promise<WindowOpenResult>>();
  private mainWindowId: number | undefined;
  private nextInstanceNumber = 1;

  public constructor(private readonly dependencies: WindowManagerDependencies) {}

  public createMainWindow(): BrowserWindow {
    const current = this.mainWindowId === undefined ? undefined : this.byId.get(this.mainWindowId)?.window;
    if (current && !current.isDestroyed()) {
      current.focus();
      return current;
    }

    const developmentUrl = this.dependencies.getDevelopmentUrl();
    const options: BrowserWindowConstructorOptions = {
      show: false,
      width: 1280,
      height: 800,
      minWidth: 720,
      minHeight: 480,
      ...(this.dependencies.shouldUseTitleBarOverlay()
        ? { titleBarStyle: 'hidden', titleBarOverlay: true }
        : {}),
      webPreferences: this.webPreferences(),
    };
    const window = this.dependencies.createWindow(options);
      this.track(window, 'home', undefined, 'home:main');
    this.mainWindowId = window.id;
    this.dependencies.secureWindow(window, developmentUrl);

    window.once('ready-to-show', () => {
      if (!window.isDestroyed()) window.show();
    });
    window.once('closed', () => {
      this.disposeFor(window.id);
      if (this.mainWindowId === window.id) this.mainWindowId = undefined;
    });

    void this.loadRenderer(window).catch(() => {
      this.disposeFor(window.id);
      if (!window.isDestroyed()) window.destroy();
    });
    return window;
  }

  public async openWindow(key: CatalogEntryKey, requesterId: number): Promise<WindowOpenResult> {
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_UI, key)) {
      return { key, slot: '', status: 'failed', detail: 'مفتاح التجربة مش موجود في قائمة النوافذ المسموحة.' };
    }

    const requesterWindowId = this.byContentsId.get(requesterId) ?? requesterId;
    const requester = this.byId.get(requesterWindowId);
    if (!requester || requester.window.isDestroyed() || (requester.role !== 'home' && requester.role !== key)) {
      return { key, slot: '', status: 'failed', detail: 'النافذة الطالبة مش مخولة تفتح التجربة دي.' };
    }

    const policy = ALLOWED_UI[key];
    const mainWindow = this.mainWindowId === undefined ? undefined : this.byId.get(this.mainWindowId)?.window;
    const parent = policy.parentToMain && mainWindow ? mainWindow : requester.window;
    const selection = selectWindowSlot(key, parent.id, this.nextInstanceNumber++, this.byKey);
    const pending = this.openingBySlot.get(selection.slot);
    if (pending) return pending;

    if (selection.reuseExisting) {
      const currentId = this.byKey.get(selection.slot);
      const current = currentId === undefined ? undefined : this.byId.get(currentId);
      if (current && !current.window.isDestroyed()) return this.focusExisting(current, key);
    }

    const promise = this.createChildWindow(key, selection.slot, parent, policy.options);
    this.openingBySlot.set(selection.slot, promise);
    try {
      return await promise;
    } finally {
      if (this.openingBySlot.get(selection.slot) === promise) this.openingBySlot.delete(selection.slot);
    }
  }

  public async controlWindow(senderId: number, command: Control): Promise<WindowControlResult> {
    const windowId = this.byContentsId.get(senderId) ?? senderId;
    const record = this.byId.get(windowId);
    if (!record || record.window.isDestroyed()) {
      return { status: 'rejected', detail: 'النافذة اللي بعتت الأمر مش مسجلة.' };
    }
    if (!controlSchemaForRole(record.role).safeParse(command).success) {
      return { status: 'rejected', detail: 'الأمر مش مسموح للدور المسجل للنافذة.' };
    }

    const window = record.window;
    switch (command.op) {
      case 'minimize':
        window.minimize();
        return { status: 'observed', detail: 'حالة التصغير اتقرت من النافذة.', observed: window.isMinimized() };
      case 'maximize':
        if (window.isMaximized()) window.unmaximize();
        else window.maximize();
        return { status: 'observed', detail: 'حالة التكبير اتقرت من النافذة.', observed: window.isMaximized() };
      case 'restore':
        if (window.isMinimized()) window.restore();
        else if (window.isMaximized()) window.unmaximize();
        return { status: 'observed', detail: 'حالة الاستعادة اتقرت من النافذة.', observed: !window.isMinimized() && !window.isMaximized() };
      case 'pin':
        window.setAlwaysOnTop(command.enabled);
        return { status: 'observed', detail: 'حالة التثبيت اتقرت من النافذة.', observed: window.isAlwaysOnTop() };
      case 'close':
        window.close();
        return { status: 'requested', detail: 'اترسل طلب إغلاق؛ تحرير الموارد هيتم بعد حدث الإغلاق الفعلي.' };
      case 'reveal':
        window.show();
        return { status: 'observed', detail: 'حالة الظهور اتقرت من النافذة.', observed: window.isVisible() };
      case 'hide':
        window.hide();
        return { status: 'observed', detail: 'حالة الإخفاء اتقرت من النافذة.', observed: window.isVisible() };
      case 'opacity':
        window.setOpacity(command.value);
        return { status: 'observed', detail: 'قيمة العتامة اتقرت من النافذة.', observed: window.getOpacity() };
      case 'open-extra': {
        if (!record.key) return { status: 'rejected', detail: 'الأمر متاح لنوافذ التجارب بس.' };
        const result = await this.openWindow(record.key, senderId);
        return { status: result.status === 'failed' ? 'failed' : 'observed', detail: result.detail, observed: result.status };
      }
      default:
        window.webContents.send('window:command', command);
        return { status: 'forwarded', detail: 'الأمر اتبعت للعارض بعد التحقق، ولسه منتظر تنفيذ تجربة الواجهة.' };
    }
  }

  public broadcastLog(entry: LogEntry): void {
    for (const { window } of this.byId.values()) {
      if (!window.isDestroyed()) window.webContents.send('console:log', entry);
    }
  }

  public roleForSender(sender: WebContents, frame: WebFrameMain | null): WindowRole | undefined {
    if (!frame || sender.isDestroyed() || frame !== sender.mainFrame || frame.parent !== null) return undefined;
    const windowId = this.byContentsId.get(sender.id);
    const record = windowId === undefined ? undefined : this.byId.get(windowId);
    if (!record || record.window.isDestroyed() || record.window.webContents !== sender) return undefined;
    if (frame.url !== sender.getURL()) return undefined;
    return record.role;
  }

  public lifecycleStateFor(windowId: number): WindowLifecycleState | undefined {
    return this.byId.get(windowId)?.state;
  }

  public windowIdForSender(senderId: number): number | undefined {
    return this.byContentsId.get(senderId) ?? (this.byId.has(senderId) ? senderId : undefined);
  }

  public broadcastCommandToRole(role: WindowRole, command: Control): void {
    for (const record of this.byId.values()) {
      if (record.role === role && !record.window.isDestroyed()) {
        record.window.webContents.send('window:command', command);
      }
    }
  }

  public registerCleanup(windowId: number, cleanup: () => void): void {
    const record = this.byId.get(windowId);
    if (!record || record.state === 'closed') {
      cleanup();
      return;
    }
    record.cleanup.add(cleanup);
  }

  public disposeFor(windowId: number): void {
    const record = this.byId.get(windowId);
    if (!record) return;
    record.state = 'closed';
    this.byId.delete(windowId);
    if (this.byContentsId.get(record.window.webContents.id) === windowId) {
      this.byContentsId.delete(record.window.webContents.id);
    }
    if (this.byKey.get(record.slot) === windowId) this.byKey.delete(record.slot);
    if (this.mainWindowId === windowId) this.mainWindowId = undefined;
    const cleanupActions = [...record.cleanup];
    record.cleanup.clear();
    cleanupActions.forEach((cleanup) => {
      try {
        cleanup();
      } catch {
        return;
      }
    });
  }

  private async createChildWindow(
    key: CatalogEntryKey,
    slot: string,
    parent: BrowserWindow,
    allowedOptions: BrowserWindowConstructorOptions,
  ): Promise<WindowOpenResult> {
    let window: BrowserWindow | undefined;
    try {
      const parentId = parent.id;
      const policy = ALLOWED_UI[key];
      window = this.dependencies.createWindow({
        title: policy.title,
        width: 960,
        height: 680,
        minWidth: 640,
        minHeight: 420,
        ...allowedOptions,
        ...(policy.parentToMain ? { parent } : {}),
        webPreferences: this.webPreferences(),
      });

      const record = this.track(window, key, key, slot);
      record.state = 'reserved';
      this.dependencies.secureWindow(window, this.dependencies.getDevelopmentUrl());
      window.once('ready-to-show', () => {
        if (!window || window.isDestroyed() || policy.options.show === false) return;
        window.show();
      });
      record.state = 'loadFile';
      await this.loadRenderer(window, key);
      if (window.isDestroyed()) {
        this.disposeFor(window.id);
        return { key, slot, status: 'failed', windowId: window.id, detail: 'النافذة اتقفلت قبل ما الصفحة تجهز.' };
      }
      record.state = 'active';
      if (policy.options.show !== false && !window.isVisible()) window.show();
      this.dependencies.onOpened?.(key, key, window.id, window.webContents.id, parentId);
      return { key, slot, status: 'opened', windowId: window.id, detail: `النافذة ${policy.title} اتحملت واتقرت حالتها.` };
    } catch {
      if (window) {
        this.disposeFor(window.id);
        if (!window.isDestroyed()) window.destroy();
      }
      return { key, slot, status: 'failed', windowId: window?.id, detail: 'فشل إنشاء النافذة أو تحميل الصفحة؛ الحجز اتشال.' };
    }
  }

  private focusExisting(record: ManagedWindow, key: CatalogEntryKey): WindowOpenResult {
    if (ALLOWED_UI[key].options.show === false) {
      return { key, slot: record.slot, status: 'hidden', windowId: record.window.id, detail: 'النافذة فضلت مخفية حسب سياسة التجربة.' };
    }
    if (!record.window.isVisible()) record.window.show();
    record.window.focus();
    return { key, slot: record.slot, status: 'focused', windowId: record.window.id, detail: 'النافذة الموجودة اتفعّلت.' };
  }

  private track(window: BrowserWindow, role: WindowRole, key: CatalogEntryKey | undefined, slot: string): ManagedWindow {
    const record: ManagedWindow = { window, role, key, slot, state: 'reserved', cleanup: new Set() };
    this.byId.set(window.id, record);
    this.byContentsId.set(window.webContents.id, window.id);
    this.byKey.set(slot, window.id);
    window.once('closed', () => {
      try {
        this.dependencies.onClosed?.(role, key, window.id);
      } finally {
        this.disposeFor(window.id);
      }
    });
    return record;
  }

  private webPreferences(): BrowserWindowConstructorOptions['webPreferences'] {
    return {
      preload: resolve(this.dependencies.getAppPath(), 'dist/electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    };
  }

  private async loadRenderer(window: BrowserWindow, key?: CatalogEntryKey): Promise<void> {
    const route = key ? `/window/${encodeURIComponent(key)}` : '/';
    const developmentUrl = this.dependencies.getDevelopmentUrl();
    if (developmentUrl) {
      const target = new URL(developmentUrl);
      target.hash = route;
      await window.loadURL(target.toString());
      return;
    }

    const file = resolve(this.dependencies.getAppPath(), 'dist/renderer/index.html');
    await window.loadFile(file, key ? { hash: route } : undefined);
  }
}
