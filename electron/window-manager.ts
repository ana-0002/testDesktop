import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  WebContents,
  WebFrameMain,
  Rectangle,
} from 'electron';
import { resolve } from 'node:path';
import type { CatalogEntryKey, Control, LogEntry, WindowRole, WindowStateSnapshot, CapabilityStatus, TaskEvent } from '../src/shared/ipc.types';
import { controlSchemaForRole } from '../src/shared/playground-registry';
import { ALLOWED_UI, selectWindowSlot } from './window-policies';

export type WindowLifecycleState = 'reserved' | 'loadFile' | 'active' | 'closed';

export interface WindowManagerDependencies {
  createWindow: (options: BrowserWindowConstructorOptions) => BrowserWindow;
  getAppPath: () => string;
  getDevelopmentUrl: () => string | undefined;
  secureWindow: (window: BrowserWindow, developmentUrl?: string) => void;
  shouldUseTitleBarOverlay: () => boolean;
  canTrackWindowPosition?: () => boolean;
  canPassMouseEventsThrough?: () => boolean;
  onOpened?: (role: WindowRole, key: CatalogEntryKey | undefined, windowId: number, webContentsId: number, parentId?: number) => void;
  onClosed?: (role: WindowRole, key: CatalogEntryKey | undefined, windowId: number) => void;
  onResized?: (role: WindowRole, key: CatalogEntryKey | undefined, windowId: number, bounds: Rectangle) => void;
}

interface ManagedWindow {
  window: BrowserWindow;
  role: WindowRole;
  key?: CatalogEntryKey;
  slot: string;
  state: WindowLifecycleState;
  cleanup: Set<() => void>;
}

interface LinkedWindow {
  child: BrowserWindow;
  parent: BrowserWindow;
  dx: number;
  dy: number;
  tracking: boolean;
  listener?: () => void;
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
  private readonly linkedByChild = new Map<number, LinkedWindow>();
  private readonly mousePassThroughTimers = new Map<number, NodeJS.Timeout>();
  private readonly revealTimers = new Map<number, NodeJS.Timeout>();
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
      case 'opacity':
        window.setOpacity(command.value);
        return { status: 'observed', detail: 'قيمة العتامة اتقرت من النافذة.', observed: window.getOpacity() };
      case 'pass5s':
        return this.enableMousePassThrough(windowId, window);
      case 'detach':
        return this.detachLinkedWindow(windowId, window);
      case 'reset':
        return this.resetLinkedWindow(windowId, window);
      case 'reveal':
        window.show();
        this.scheduleTemporaryHide(windowId, window);
        return { status: 'observed', detail: 'النافذة ظهرت؛ هتستخبى تلقائي بعد 8 ثواني.', observed: window.isVisible() };
      case 'hide':
        this.clearRevealTimer(windowId);
        window.hide();
        return { status: 'observed', detail: 'النافذة اتخفت بأمر مباشر.', observed: window.isVisible() };
      case 'reveal-worker': {
        if (record.role !== 'home') return { status: 'rejected', detail: 'إظهار W10 مؤقتًا متاح من الرئيسية بس.' };
        const workerRecord = [...this.byId.values()].find((item) => item.role === 'electron-worker');
        if (!workerRecord || workerRecord.window.isDestroyed()) return { status: 'rejected', detail: 'نافذة حالة العامل مش مفتوحة.' };
        workerRecord.window.show();
        this.scheduleTemporaryHide(workerRecord.window.id, workerRecord.window);
        this.publishWindowState(workerRecord.window.webContents.id, 'native', 'الإظهار مؤقت لمدة 8 ثواني.');
        return { status: 'observed', detail: 'نافذة العامل ظهرت وهتستخبى تلقائي بعد 8 ثواني.', observed: workerRecord.window.isVisible() };
      }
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

  public windowForSender(senderId: number): BrowserWindow | undefined {
    const windowId = this.windowIdForSender(senderId);
    const window = windowId === undefined ? undefined : this.byId.get(windowId)?.window;
    return window && !window.isDestroyed() ? window : undefined;
  }

  public broadcastCommandToRole(role: WindowRole, command: Control): void {
    for (const record of this.byId.values()) {
      if (record.role === role && !record.window.isDestroyed()) {
        record.window.webContents.send('window:command', command);
      }
    }
  }

  public publishWindowState(senderId: number, capability: CapabilityStatus = 'native', note?: string): WindowStateSnapshot | undefined {
    const state = this.getWindowStateForSender(senderId, capability, note);
    const windowId = this.windowIdForSender(senderId);
    const record = windowId === undefined ? undefined : this.byId.get(windowId);
    if (state && record && !record.window.isDestroyed()) record.window.webContents.send('window:state', state);
    return state;
  }

  public getWindowStateForSender(senderId: number, capability?: CapabilityStatus, note?: string): WindowStateSnapshot | undefined {
    const windowId = this.windowIdForSender(senderId);
    if (windowId === undefined) return undefined;
    const record = windowId === undefined ? undefined : this.byId.get(windowId);
    if (!record || record.window.isDestroyed()) return undefined;
    const window = record.window;
    const state: WindowStateSnapshot = {
      maximized: window.isMaximized(),
      minimized: window.isMinimized(),
      alwaysOnTop: window.isAlwaysOnTop(),
      visible: window.isVisible(),
      bounds: window.getBounds(),
      linked: this.linkedByChild.has(windowId),
      capability: capability ?? (record.role === 'electron-linked' && !this.linkedByChild.get(windowId)?.tracking
        ? 'unavailable'
        : record.role === 'electron-overlay' && !(this.dependencies.canPassMouseEventsThrough?.() ?? false)
          ? 'unavailable'
          : 'native'),
      ...(!note && record.role === 'electron-linked' && !this.linkedByChild.get(windowId)?.tracking
        ? { note: 'تتبع موقع النافذة مش متاح حسب هدف التشغيل الحالي.' }
        : !note && record.role === 'electron-overlay' && !(this.dependencies.canPassMouseEventsThrough?.() ?? false)
          ? { note: 'تمرير النقرات مش متاح أو لسه غير مؤهل على هدف التشغيل الحالي.' }
          : {}),
      ...(note ? { note } : {}),
    };
    return state;
  }

  public broadcastTaskEvent(event: TaskEvent): void {
    for (const { window } of this.byId.values()) {
      if (!window.isDestroyed()) window.webContents.send('worker:task', event);
    }
  }

  public sendTaskEventToRole(role: WindowRole, event: TaskEvent): void {
    for (const record of this.byId.values()) {
      if (record.role === role && !record.window.isDestroyed()) record.window.webContents.send('worker:task', event);
    }
  }

  public disposeAll(): void {
    for (const windowId of [...this.byId.keys()]) this.disposeFor(windowId);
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
      if (key === 'electron-linked') this.trackLinkedWindow(window, parent);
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
    const boundsListener = () => this.dependencies.onResized?.(role, key, window.id, window.getBounds());
    window.on('resize', boundsListener);
    window.on('move', boundsListener);
    record.cleanup.add(() => {
      window.removeListener('resize', boundsListener);
      window.removeListener('move', boundsListener);
    });
    window.once('closed', () => {
      try {
        this.dependencies.onClosed?.(role, key, window.id);
      } finally {
        this.disposeFor(window.id);
      }
    });
    return record;
  }

  private trackLinkedWindow(child: BrowserWindow, parent: BrowserWindow): void {
    const parentBounds = parent.getBounds();
    const childBounds = child.getBounds();
    const tracking = this.dependencies.canTrackWindowPosition?.() ?? false;
    const link: LinkedWindow = {
      child,
      parent,
      dx: childBounds.x - parentBounds.x,
      dy: childBounds.y - parentBounds.y,
      tracking,
    };
    if (tracking) {
      link.listener = () => {
        if (child.isDestroyed() || parent.isDestroyed()) return;
        const bounds = parent.getBounds();
        child.setPosition(bounds.x + link.dx, bounds.y + link.dy);
      };
      parent.on('move', link.listener);
    }
    this.linkedByChild.set(child.id, link);
    this.registerCleanup(child.id, () => this.removeLink(child.id));
  }

  private removeLink(windowId: number): void {
    const link = this.linkedByChild.get(windowId);
    if (!link) return;
    if (link.listener) link.parent.removeListener('move', link.listener);
    this.linkedByChild.delete(windowId);
  }

  private resetLinkedWindow(windowId: number, child: BrowserWindow): WindowControlResult {
    const link = this.linkedByChild.get(windowId);
    if (!link) return { status: 'rejected', detail: 'النافذة مش مرتبطة بأم دلوقتي.' };
    if (!link.tracking) return { status: 'rejected', detail: 'تتبع الموقع غير متاح حسب قدرة المنصة الحالية.' };
    if (link.parent.isDestroyed()) return { status: 'rejected', detail: 'النافذة الأم اتقفلت.' };
    const bounds = link.parent.getBounds();
    child.setPosition(bounds.x + link.dx, bounds.y + link.dy);
    return { status: 'observed', detail: 'الموقع النسبي رجع للإزاحة الأصلية.', observed: `${link.dx},${link.dy}` };
  }

  private detachLinkedWindow(windowId: number, child: BrowserWindow): WindowControlResult {
    if (!this.linkedByChild.has(windowId)) return { status: 'rejected', detail: 'النافذة مفصولة بالفعل.' };
    child.setParentWindow(null);
    this.removeLink(windowId);
    return { status: 'observed', detail: 'النافذة اتفصلت؛ مستمع الحركة اتشال ورابطة الأب اتلغت.', observed: false };
  }

  private enableMousePassThrough(windowId: number, window: BrowserWindow): WindowControlResult {
    if (!(this.dependencies.canPassMouseEventsThrough?.() ?? false)) {
      return { status: 'rejected', detail: 'تمرير النقرات غير متاح أو لسه غير مؤهل على هدف التشغيل الحالي.' };
    }
    if (this.mousePassThroughTimers.has(windowId)) {
      return { status: 'rejected', detail: 'مهلة تمرير النقرات شغالة بالفعل.' };
    }

    window.setIgnoreMouseEvents(true, { forward: true });
    const timer = setTimeout(() => {
      this.mousePassThroughTimers.delete(windowId);
      if (!window.isDestroyed()) window.setIgnoreMouseEvents(false);
    }, 5000);
    this.mousePassThroughTimers.set(windowId, timer);
    this.registerCleanup(windowId, () => {
      clearTimeout(timer);
      this.mousePassThroughTimers.delete(windowId);
      if (!window.isDestroyed()) window.setIgnoreMouseEvents(false);
    });
    return { status: 'observed', detail: 'تمرير النقرات اتفعل لمدة 5000ms.', observed: 5000 };
  }

  private scheduleTemporaryHide(windowId: number, window: BrowserWindow): void {
    this.clearRevealTimer(windowId);
    const timer = setTimeout(() => {
      this.revealTimers.delete(windowId);
      if (!window.isDestroyed()) window.hide();
    }, 8000);
    this.revealTimers.set(windowId, timer);
    this.registerCleanup(windowId, () => {
      clearTimeout(timer);
      this.revealTimers.delete(windowId);
    });
  }

  private clearRevealTimer(windowId: number): void {
    const timer = this.revealTimers.get(windowId);
    if (timer) clearTimeout(timer);
    this.revealTimers.delete(windowId);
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
