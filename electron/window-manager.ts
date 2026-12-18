import { app, BrowserWindow, type WebContents, type WebFrameMain } from 'electron';
import { resolve } from 'node:path';
import { secureSession, secureWebContents } from './security';
import type { WindowRole } from '../src/shared/ipc.types';

interface ManagedWindow {
  window: BrowserWindow;
  role: WindowRole;
}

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
    // هنحمّل ملفات الواجهة المحلية لو قيمة البيئة مش URL صالحة.
  }

  console.warn('عنوان خادم التطوير غير معتمد؛ هيتم تحميل ملفات الواجهة المحلية.');
  return undefined;
};

export class WindowManager {
  private readonly windows = new Map<number, ManagedWindow>();
  private mainWindowId: number | undefined;

  public createMainWindow(): BrowserWindow {
    if (this.mainWindowId !== undefined) {
      const current = this.windows.get(this.mainWindowId)?.window;
      if (current && !current.isDestroyed()) {
        current.focus();
        return current;
      }
    }

    const developmentUrl = getDevelopmentUrl();
    const window = new BrowserWindow({
      show: false,
      width: 1280,
      height: 800,
      minWidth: 720,
      minHeight: 480,
      webPreferences: {
        preload: resolve(app.getAppPath(), 'dist/electron/preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
      },
    });

    this.track(window, 'home');
    this.mainWindowId = window.id;
    secureSession(window.webContents.session, developmentUrl);
    secureWebContents(window.webContents, developmentUrl);

    window.once('ready-to-show', () => window.show());
    window.once('closed', () => {
      if (this.mainWindowId === window.id) this.mainWindowId = undefined;
    });

    if (developmentUrl) {
      void window.loadURL(developmentUrl);
    } else {
      void window.loadFile(resolve(app.getAppPath(), 'dist/renderer/index.html'));
    }

    return window;
  }

  public roleForSender(sender: WebContents, frame: WebFrameMain | null): WindowRole | undefined {
    if (!frame || sender.isDestroyed() || frame !== sender.mainFrame || frame.parent !== null) return undefined;
    const record = this.windows.get(sender.id);
    if (!record || record.window.isDestroyed() || record.window.webContents !== sender) return undefined;
    if (frame.url !== sender.getURL()) return undefined;
    return record.role;
  }

  private track(window: BrowserWindow, role: WindowRole): void {
    const contents = window.webContents;
    this.windows.set(contents.id, { window, role });
    window.once('closed', () => this.windows.delete(contents.id));
  }
}
