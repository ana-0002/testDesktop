import { app, BrowserWindow, dialog, Notification, utilityProcess } from 'electron';
import { resolve } from 'node:path';
import { EventLogger } from './event-logger';
import { registerIpcHandlers } from './ipc-guard';
import { getEnvironmentReport } from './platform-adapter';
import { OnboardingService } from './onboarding-service';
import { secureSession, secureWebContents } from './security';
import { WindowManager } from './window-manager';
import { WinFormsHandlers } from './winforms-handlers';
import { WorkerManager } from './worker-manager';
import { DialogHandlers } from './dialog-handlers';
import { NotifyHandler } from './notify-handler';

let writeEvent: (source: string, type: string, text: string) => void = () => undefined;
const winFormsHandlers = new WinFormsHandlers();

const getDevelopmentUrl = (): string | undefined => {
  const configuredUrl = process.env.LAB_RENDERER_URL;
  if (!configuredUrl || app.isPackaged) return undefined;

  try {
    const url = new URL(configuredUrl);
    const isAllowedOrigin = url.origin === 'http://127.0.0.1:5173';
    const hasNoCredentials = url.username.length === 0 && url.password.length === 0;
    const hasNoExtraLocation = url.pathname === '/' && url.search.length === 0 && url.hash.length === 0;
    if (isAllowedOrigin && hasNoCredentials && hasNoExtraLocation) return url.origin;
  } catch {
    return undefined;
  }

  console.warn('عنوان خادم التطوير غير معتمد؛ هيتم تحميل ملفات الواجهة المحلية.');
  return undefined;
};

const windowManager = new WindowManager({
  createWindow: (options) => new BrowserWindow(options),
  getAppPath: () => app.getAppPath(),
  getDevelopmentUrl,
  secureWindow: (window, developmentUrl) => {
    secureSession(window.webContents.session, developmentUrl);
    secureWebContents(window.webContents, developmentUrl);
  },
  shouldUseTitleBarOverlay: () => {
    const environment = getEnvironmentReport();
    return environment.compatible && (environment.platform === 'win32' || environment.platform === 'linux');
  },
  canTrackWindowPosition: () => {
    const environment = getEnvironmentReport();
    return environment.platform !== 'linux' || environment.displaySession === 'x11';
  },
  canPassMouseEventsThrough: () => getEnvironmentReport().capabilities.transparency === 'native',
  onOpened: (role, _key, windowId, _webContentsId, parentId) => {
    if (role === 'csharp-modal' && parentId !== undefined) winFormsHandlers.openModal(windowId, parentId);
  },
  onClosed: (role, key, windowId) => {
    if (role === 'csharp-modal') {
      const choice = winFormsHandlers.closeModal(windowId);
      if (choice) writeEvent(`W02:${windowId}`, 'dialog.result', choice);
    }
    writeEvent(role, 'window.closed', `النافذة ${key ?? 'الرئيسية'} اتقفلت فعليًا؛ رقمها ${windowId}.`);
  },
  onResized: (role, key, windowId, bounds) => {
    if (role === 'electron-native') {
      writeEvent(role, 'window.bounds', `${key ?? 'electron-native'} ${windowId}: ${bounds.width}×${bounds.height} عند ${bounds.x},${bounds.y}.`);
    }
  },
});
const onboardingService = new OnboardingService(getEnvironmentReport);
const eventLogger = new EventLogger((entry) => windowManager.broadcastLog(entry));
writeEvent = (source, type, text) => { eventLogger.log(source, type, text); };
const workerManager = new WorkerManager({
  fork: (path, options) => utilityProcess.fork(path, [], options),
  getTaskPath: () => app.isPackaged
    ? resolve(process.resourcesPath, 'worker/task.cjs')
    : resolve(app.getAppPath(), 'build-worker/task.cjs'),
  publish: (event) => windowManager.broadcastTaskEvent(event),
  log: (type, text) => eventLogger.log('electron-worker', type, text),
});
const dialogHandlers = new DialogHandlers({
  dialog: {
    showMessageBox: (parent, options) => parent
      ? dialog.showMessageBox(parent, options)
      : dialog.showMessageBox(options),
    showOpenDialog: (parent, options) => parent
      ? dialog.showOpenDialog(parent, options)
      : dialog.showOpenDialog(options),
    showSaveDialog: (parent, options) => parent
      ? dialog.showSaveDialog(parent, options)
      : dialog.showSaveDialog(options),
  },
  getWindowForSender: (senderId) => windowManager.windowForSender(senderId),
  log: (source, type, text, reqId) => eventLogger.log(source, type, text, reqId),
});
const notifyHandler = new NotifyHandler({
  platform: process.platform,
  isSupported: () => Notification.isSupported(),
  capabilityAvailable: () => getEnvironmentReport().capabilities.notifications === 'native',
  setAppUserModelId: (id) => app.setAppUserModelId(id),
  createNotification: (options) => new Notification(options),
  getIconPath: (iconKey) => resolve(app.getAppPath(), 'assets', 'icons', `${iconKey}.png`),
  log: (source, type, text, reqId) => eventLogger.log(source, type, text, reqId),
});

app.whenReady().then(() => {
  notifyHandler.initialize();
  registerIpcHandlers(windowManager, {
    'window:open': async ({ key }, role, senderId) => {
      if (app.isPackaged && !onboardingService.isWorkbenchReady()) {
        eventLogger.log(role, 'window.open.rejected', 'لازم تكمّل التهيئة قبل فتح أي تجربة.');
        return;
      }
      const result = await windowManager.openWindow(key, senderId);
      eventLogger.log(role, `window.open.${result.status}`, result.detail);
      if (result.status !== 'failed' && key === 'electron-worker') {
        const lastEvent = workerManager.getLastEvent();
        if (lastEvent) windowManager.sendTaskEventToRole('electron-worker', lastEvent);
      }
    },
    'window:control': async (command, role, senderId) => {
      if (role === 'csharp-modal' && command.op === 'result') {
        const windowId = windowManager.windowIdForSender(senderId);
        if (windowId === undefined || !winFormsHandlers.selectModalChoice(windowId, command.result)) {
          eventLogger.log(role, 'window.result.rejected', 'نتيجة الحوار مش متاحة أو اتسجلت قبل كده.');
          return;
        }
        const result = await windowManager.controlWindow(senderId, { op: 'close' });
        eventLogger.log(role, `window.result.${result.status}`, result.detail);
        return;
      }

      if (role === 'csharp-inherited' && command.op === 'template-toggle') {
        const template = winFormsHandlers.toggleBaseTemplate();
        windowManager.broadcastCommandToRole('csharp-inherited', command);
        eventLogger.log(role, 'template.changed', `القالب الأساسي الحالي: ${template}.`);
        return;
      }

      if (role === 'toast-inapp' && command.op === 'toast-event') {
        eventLogger.log(role, `toast.${command.event}`, `${command.toastId}: ${command.status} — ${command.text}`);
        return;
      }

      const result = await windowManager.controlWindow(senderId, command);
      if (result.status === 'forwarded' && role === 'csharp-standard' && command.op === 'text') {
        const windowId = windowManager.windowIdForSender(senderId);
        if (windowId !== undefined) eventLogger.log(`W01:${windowId}`, 'form.text', command.text);
        return;
      }
      if (result.status === 'forwarded' && role === 'csharp-shaped' && command.op === 'shape-radius') {
        eventLogger.log(role, 'shape.radius', String(command.radius));
        return;
      }
      const observed = result.observed === undefined ? '' : ` المرصود فعليًا: ${String(result.observed)}.`;
      eventLogger.log(role, `window.${command.op}.${result.status}`, `${result.detail}${observed}`);
      if (command.op !== 'close' && result.status !== 'forwarded') {
        const status = result.status === 'rejected' || result.status === 'failed' ? 'unavailable' : 'native';
        windowManager.publishWindowState(senderId, status, result.detail);
      }
      if (role === 'home' && command.op === 'reveal-worker') {
        const lastEvent = workerManager.getLastEvent();
        if (lastEvent) windowManager.sendTaskEventToRole('electron-worker', lastEvent);
      }
    },
    'worker:task': (_command, role) => {
      const result = workerManager.start();
      eventLogger.log(role, `worker.start.${result.status}`, result.status === 'started' ? `بدأت المهمة ${result.jobId}.` : result.detail);
    },
    'dialog:message': (request, role, senderId) => dialogHandlers.showMessage(request, role, senderId),
    'dialog:file': (request, role, senderId) => dialogHandlers.showFile(request, role, senderId),
    'notify:os': (notice, role) => { notifyHandler.notify(notice, role); },
  }, onboardingService, { getBaseTemplate: () => winFormsHandlers.getBaseTemplate() });
  windowManager.createMainWindow();

  app.on('activate', () => windowManager.createMainWindow());
}).catch(() => {
  console.error('فشل تجهيز التطبيق.');
  app.quit();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => workerManager.dispose());
