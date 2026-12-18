import { app, BrowserWindow } from 'electron';
import { EventLogger } from './event-logger';
import { registerIpcHandlers } from './ipc-guard';
import { getEnvironmentReport } from './platform-adapter';
import { OnboardingService } from './onboarding-service';
import { secureSession, secureWebContents } from './security';
import { WindowManager } from './window-manager';
import { WinFormsHandlers } from './winforms-handlers';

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
});
const onboardingService = new OnboardingService(getEnvironmentReport);
const eventLogger = new EventLogger((entry) => windowManager.broadcastLog(entry));
writeEvent = (source, type, text) => { eventLogger.log(source, type, text); };

app.whenReady().then(() => {
  registerIpcHandlers(windowManager, {
    'window:open': async ({ key }, role, senderId) => {
      const result = await windowManager.openWindow(key, senderId);
      eventLogger.log(role, `window.open.${result.status}`, result.detail);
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
      eventLogger.log(role, `window.${command.op}.${result.status}`, result.detail);
    },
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
