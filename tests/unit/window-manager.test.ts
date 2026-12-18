import type { BrowserWindow, BrowserWindowConstructorOptions, WebContents, WebFrameMain } from 'electron';
import { describe, expect, it, vi } from 'vitest';
import { WindowManager } from '../../electron/window-manager';
import { ALLOWED_UI, selectWindowSlot } from '../../electron/window-policies';

interface FakeWebContents {
  id: number;
  url: string;
  mainFrame: { parent: null; url: string };
  isDestroyed: () => boolean;
  getURL: () => string;
  send: ReturnType<typeof vi.fn>;
}

interface FakeWindow {
  id: number;
  options: BrowserWindowConstructorOptions;
  webContents: FakeWebContents;
  destroyed: boolean;
  visible: boolean;
  minimized: boolean;
  maximized: boolean;
  alwaysOnTop: boolean;
  opacity: number;
  listeners: Map<string, (() => void)[]>;
  once: (event: string, callback: () => void) => void;
  emit: (event: string) => void;
  loadURL: ReturnType<typeof vi.fn>;
  loadFile: ReturnType<typeof vi.fn>;
  focus: ReturnType<typeof vi.fn>;
  show: () => void;
  hide: () => void;
  isDestroyed: () => boolean;
  isVisible: () => boolean;
  isMinimized: () => boolean;
  isMaximized: () => boolean;
  isAlwaysOnTop: () => boolean;
  minimize: () => void;
  maximize: () => void;
  unmaximize: () => void;
  restore: () => void;
  close: ReturnType<typeof vi.fn>;
  destroy: () => void;
  setAlwaysOnTop: (enabled: boolean) => void;
  setOpacity: (value: number) => void;
  getOpacity: () => number;
}

const makeHarness = (options?: {
  developmentUrl?: string;
  childLoad?: () => Promise<void>;
}) => {
  const windows: FakeWindow[] = [];
  let nextId = 1;

  const createFakeWindow = (windowOptions: BrowserWindowConstructorOptions): FakeWindow => {
    const id = nextId++;
    const fake: FakeWindow = {
      id,
      options: windowOptions,
      destroyed: false,
      visible: false,
      minimized: false,
      maximized: false,
      alwaysOnTop: false,
      opacity: 1,
      listeners: new Map(),
      webContents: {
        id: id + 100,
        url: 'file:///pending',
        mainFrame: { parent: null, url: 'file:///pending' },
        isDestroyed: () => fake.destroyed,
        getURL: () => fake.webContents.url,
        send: vi.fn(),
      },
      once(event, callback) {
        const listeners = fake.listeners.get(event) ?? [];
        listeners.push(callback);
        fake.listeners.set(event, listeners);
      },
      emit(event) {
        const listeners = fake.listeners.get(event) ?? [];
        fake.listeners.delete(event);
        listeners.forEach((listener) => listener());
      },
      loadURL: vi.fn(async (url: string) => {
        fake.webContents.url = url;
        fake.webContents.mainFrame.url = url;
        if (windowOptions.title && options?.childLoad) await options.childLoad();
      }),
      loadFile: vi.fn(async (file: string, route?: { hash: string }) => {
        const suffix = route?.hash ? `#${route.hash}` : '';
        fake.webContents.url = `file://${file}${suffix}`;
        fake.webContents.mainFrame.url = fake.webContents.url;
        if (windowOptions.title && options?.childLoad) await options.childLoad();
      }),
      focus: vi.fn(),
      show: () => { fake.visible = true; },
      hide: () => { fake.visible = false; },
      isDestroyed: () => fake.destroyed,
      isVisible: () => fake.visible,
      isMinimized: () => fake.minimized,
      isMaximized: () => fake.maximized,
      isAlwaysOnTop: () => fake.alwaysOnTop,
      minimize: () => { fake.minimized = true; fake.visible = true; },
      maximize: () => { fake.maximized = true; },
      unmaximize: () => { fake.maximized = false; },
      restore: () => { fake.minimized = false; fake.visible = true; },
      close: vi.fn(),
      destroy: () => { fake.destroyed = true; fake.emit('closed'); },
      setAlwaysOnTop: (enabled) => { fake.alwaysOnTop = enabled; },
      setOpacity: (value) => { fake.opacity = value; },
      getOpacity: () => fake.opacity,
    };
    windows.push(fake);
    return fake;
  };

  const manager = new WindowManager({
    createWindow: (windowOptions) => createFakeWindow(windowOptions) as unknown as BrowserWindow,
    getAppPath: () => '/app',
    getDevelopmentUrl: () => options?.developmentUrl,
    secureWindow: vi.fn(),
    shouldUseTitleBarOverlay: () => false,
  });
  const main = manager.createMainWindow() as unknown as FakeWindow;
  return { manager, main, windows };
};

describe('دورة حياة WindowManager', () => {
  it('بيحجز نافذة مفردة قبل التحميل وبيشارك نفس الطلب المتزامن', async () => {
    let finishLoad: (() => void) | undefined;
    const loadGate = new Promise<void>((resolve) => { finishLoad = resolve; });
    const { manager, main, windows } = makeHarness({ childLoad: () => loadGate });

    const first = manager.openWindow('csharp-modal', main.webContents.id);
    const second = manager.openWindow('csharp-modal', main.webContents.id);
    expect(windows).toHaveLength(2);
    finishLoad?.();

    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult.status).toBe('opened');
    expect(secondResult.windowId).toBe(firstResult.windowId);
    expect(windows[1].loadFile).toHaveBeenCalledWith('/app/dist/renderer/index.html', { hash: '/window/csharp-modal' });
  });

  it('بيسمح بنسخ مستقلة وبيفضل الحجز قائم لحد حدث closed الحقيقي', async () => {
    const { manager, main, windows } = makeHarness();
    const mainId = main.webContents.id;
    const first = await manager.openWindow('csharp-standard', mainId);
    const second = await manager.openWindow('csharp-standard', mainId);
    expect(windows).toHaveLength(3);
    expect(first.windowId).not.toBe(second.windowId);
    expect(manager.windowIdForSender(windows[1].webContents.id)).toBe(first.windowId);

    const child = windows[1];
    const cleanup = vi.fn();
    manager.registerCleanup(child.id, cleanup);
    const result = await manager.controlWindow(child.id, { op: 'close' });
    expect(result.status).toBe('requested');
    expect(manager.lifecycleStateFor(child.id)).toBe('active');

    child.emit('closed');
    expect(cleanup).toHaveBeenCalledOnce();
    expect(manager.lifecycleStateFor(child.id)).toBeUndefined();
    const third = await manager.openWindow('csharp-standard', mainId);
    expect(third.windowId).not.toBe(first.windowId);
  });

  it('بيربط W02 بالأم كحوار مشروط وبيطبق إعدادات W05 من السياسة المعتمدة', async () => {
    const { manager, main, windows } = makeHarness();
    await manager.openWindow('csharp-modal', main.webContents.id);
    expect(windows[1].options.parent).toBe(main);
    expect(windows[1].options.modal).toBe(true);
    expect(ALLOWED_UI['csharp-shaped'].options).toMatchObject({ frame: false, transparent: true, resizable: false });
  });

  it('بيبث تحديث القالب لكل النسخ المفتوحة من W04 بس', async () => {
    const { manager, main, windows } = makeHarness();
    await manager.openWindow('csharp-inherited', main.webContents.id);
    await manager.openWindow('csharp-inherited', main.webContents.id);
    await manager.openWindow('csharp-standard', main.webContents.id);
    manager.broadcastCommandToRole('csharp-inherited', { op: 'template-toggle' });
    expect(windows[1].webContents.send).toHaveBeenCalledWith('window:command', { op: 'template-toggle' });
    expect(windows[2].webContents.send).toHaveBeenCalledWith('window:command', { op: 'template-toggle' });
    expect(windows[3].webContents.send).not.toHaveBeenCalledWith('window:command', { op: 'template-toggle' });
  });

  it('بيشيل الحجز لو loadFile فشل، وبيرفض أمر مش مسموح للدور', async () => {
    let failed = true;
    const { manager, main, windows } = makeHarness({
      childLoad: async () => {
        if (failed) {
          failed = false;
          throw new Error('فشل تحميل تجريبي');
        }
      },
    });
    const mainId = main.webContents.id;
    const failure = await manager.openWindow('electron-native', mainId);
    expect(failure.status).toBe('failed');
    expect(manager.lifecycleStateFor(windows[1].id)).toBeUndefined();

    const success = await manager.openWindow('electron-native', mainId);
    expect(success.status).toBe('opened');
    const denied = await manager.controlWindow(success.windowId as number, { op: 'result', result: 'OK' });
    expect(denied.status).toBe('rejected');
  });

  it('بيرفض النافذة اللي عنوانها الحالي مش هو الـframe المسجل', async () => {
    const { manager, main } = makeHarness();
    const sender = main.webContents as unknown as WebContents;
    main.webContents.mainFrame.url = 'file:///عنوان-مختلف';
    const frame = main.webContents.mainFrame as unknown as WebFrameMain;
    expect(manager.roleForSender(sender, frame)).toBeUndefined();
  });

  it('بيطبق سياسات النسخ والخيارات المسموحة من غير ما يخلط بين النوافذ', () => {
    const occupied = new Map<string, number>();
    const first = selectWindowSlot('csharp-standard', 1, 1, occupied);
    const second = selectWindowSlot('csharp-standard', 1, 2, occupied);
    expect(first.slot).not.toBe(second.slot);
    expect(ALLOWED_UI['electron-worker'].options.show).toBe(false);
    expect(ALLOWED_UI['electron-overlay'].options.transparent).toBe(true);

    occupied.set('csharp-modal:parent:1', 42);
    expect(selectWindowSlot('csharp-modal', 1, 3, occupied).reuseExisting).toBe(true);
    expect(selectWindowSlot('csharp-modal', 2, 4, occupied).reuseExisting).toBe(false);

    const pair = new Map<string, number>();
    const firstPair = selectWindowSlot('csharp-inherited', 1, 5, pair);
    pair.set(firstPair.slot, 10);
    const secondPair = selectWindowSlot('csharp-inherited', 1, 6, pair);
    pair.set(secondPair.slot, 11);
    expect(secondPair.slot).not.toBe(firstPair.slot);
    expect(selectWindowSlot('csharp-inherited', 1, 7, pair).reuseExisting).toBe(true);
  });

  it('بيفتح مسار hash ثابت في التطوير وبيخلي الدور مربوط بالسجل مش بالـhash', async () => {
    const { manager, main, windows } = makeHarness({ developmentUrl: 'http://127.0.0.1:5173' });
    const result = await manager.openWindow('electron-native', main.webContents.id);
    const child = windows[1];
    expect(result.status).toBe('opened');
    expect(child.loadURL).toHaveBeenCalledWith('http://127.0.0.1:5173/#/window/electron-native');

    child.webContents.url = 'http://127.0.0.1:5173/#/window/csharp-standard';
    child.webContents.mainFrame.url = child.webContents.url;
    const role = manager.roleForSender(
      child.webContents as unknown as WebContents,
      child.webContents.mainFrame as unknown as WebFrameMain,
    );
    expect(role).toBe('electron-native');
  });

  it('بيرفض أي مفتاح مش موجود في قائمة الواجهات قبل إنشاء نافذة', async () => {
    const { manager, main, windows } = makeHarness();
    const result = await manager.openWindow('../../etc/passwd' as never, main.webContents.id);
    expect(result.status).toBe('failed');
    expect(windows).toHaveLength(1);
  });
});
