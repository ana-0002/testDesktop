import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ipcMain } from 'electron';
import { registerIpcHandlers } from '../../electron/ipc-guard';
import type { WindowManager } from '../../electron/window-manager';
import type { WindowRole } from '../../src/shared/ipc.types';

vi.mock('electron', () => ({ ipcMain: { on: vi.fn(), handle: vi.fn() } }));

const mockedIpcMain = ipcMain as unknown as {
  on: ReturnType<typeof vi.fn>;
  handle: ReturnType<typeof vi.fn>;
};

describe('تفويض قنوات الحوارات والإشعارات', () => {
  beforeEach(() => {
    mockedIpcMain.on.mockReset();
    mockedIpcMain.handle.mockReset();
  });

  it('بيسمح للأدوار المقصودة بس وبيتحقق من حمولة كل قناة', async () => {
    let activeRole: WindowRole = 'electron-native';
    const roleForSender = vi.fn(() => activeRole);
    const manager = { roleForSender } as unknown as WindowManager;
    const showFile = vi.fn(async () => ({ canceled: true as const, paths: [] as [] }));
    const sendNotification = vi.fn();
    const openWindow = vi.fn();
    const controlWindow = vi.fn();
    registerIpcHandlers(manager, {
      'window:open': openWindow,
      'window:control': controlWindow,
      'dialog:file': showFile,
      'notify:os': sendNotification,
    });
    const fileHandler = mockedIpcMain.handle.mock.calls.find(([channel]) => channel === 'dialog:file')?.[1];
    const notifyListener = mockedIpcMain.on.mock.calls.find(([channel]) => channel === 'notify:os')?.[1];
    const openListener = mockedIpcMain.on.mock.calls.find(([channel]) => channel === 'window:open')?.[1];
    const controlListener = mockedIpcMain.on.mock.calls.find(([channel]) => channel === 'window:control')?.[1];
    const event = { sender: { id: 8 }, senderFrame: null };

    await expect(fileHandler(event, { mode: 'open-single' })).rejects.toThrow('الطلب مرفوض');
    expect(showFile).not.toHaveBeenCalled();
    openListener(event, { key: '../../etc/passwd' });
    expect(openWindow).not.toHaveBeenCalled();
    expect(roleForSender).toHaveBeenCalledWith(event.sender, event.senderFrame);
    notifyListener(event, { title: 'عنوان', body: 'نص', iconKey: 'lab' });
    expect(sendNotification).not.toHaveBeenCalled();

    activeRole = 'dialog-file';
    await expect(fileHandler(event, { mode: 'open-single' })).resolves.toEqual({ canceled: true, paths: [] });
    expect(showFile).toHaveBeenCalledWith({ mode: 'open-single' }, 'dialog-file', 8);

    activeRole = 'notify-os';
    notifyListener(event, { title: 'عنوان', body: 'نص', iconKey: 'lab' });
    expect(sendNotification).toHaveBeenCalledWith({ title: 'عنوان', body: 'نص', iconKey: 'lab' }, 'notify-os', 8);
    notifyListener(event, { title: 'عنوان', body: 'نص', iconKey: '../../secret' });
    expect(sendNotification).toHaveBeenCalledOnce();

    activeRole = 'home';
    controlListener(event, { op: 'shape-radius', radius: 1 });
    expect(controlWindow).not.toHaveBeenCalled();
  });
});
