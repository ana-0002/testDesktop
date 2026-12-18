import { app } from 'electron';
import { registerIpcHandlers } from './ipc-guard';
import { WindowManager } from './window-manager';

const windowManager = new WindowManager();

app.whenReady().then(() => {
  registerIpcHandlers(windowManager, {});
  windowManager.createMainWindow();

  app.on('activate', () => windowManager.createMainWindow());
}).catch(() => {
  console.error('فشل تجهيز التطبيق.');
  app.quit();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
