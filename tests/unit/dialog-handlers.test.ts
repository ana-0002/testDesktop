import { describe, expect, it, vi } from 'vitest';
import type { BrowserWindow } from 'electron';
import { DialogHandlers, type DialogApi } from '../../electron/dialog-handlers';

const makeLogger = () => {
  const entries: Array<{ source: string; type: string; text: string; reqId: string }> = [];
  return {
    entries,
    log: vi.fn((source: string, type: string, text: string, reqId: string) => {
      entries.push({ source, type, text, reqId });
    }),
  };
};

describe('معالجات الحوارات الأصلية', () => {
  it('بتسجل الأنواع الأربعة ونتيجة الزر والخانة في طلب واحد من غير تفضيل دائم', async () => {
    const showMessageBox = vi.fn()
      .mockResolvedValueOnce({ response: 2, checkboxChecked: true })
      .mockResolvedValueOnce({ response: 0, checkboxChecked: false })
      .mockResolvedValueOnce({ response: 1, checkboxChecked: true })
      .mockResolvedValueOnce({ response: 0, checkboxChecked: false });
    const dialog = {
      showMessageBox,
      showOpenDialog: vi.fn(),
      showSaveDialog: vi.fn(),
    } as unknown as DialogApi;
    const logger = makeLogger();
    const parent = {} as BrowserWindow;
    const handlers = new DialogHandlers({ dialog, getWindowForSender: () => parent, log: logger.log });
    const types = ['info', 'warning', 'error', 'question'] as const;

    for (const type of types) {
      const result = await handlers.showMessage({
        type,
        title: 'تجربة',
        message: 'رسالة للاختبار',
        checkboxLabel: 'احتفظ بالاختيار للجلسة دي',
      }, 'dialog-message', 17);
      expect(result.response).toBeGreaterThanOrEqual(0);
      expect(showMessageBox).toHaveBeenLastCalledWith(parent, expect.objectContaining({
        type,
        buttons: ['Yes', 'No', 'Cancel'],
        cancelId: 2,
        checkboxChecked: false,
      }));
    }

    expect(logger.entries).toHaveLength(4);
    expect(logger.entries[0].text).toContain('"buttonLabel":"Cancel"');
    expect(logger.entries[0].text).toContain('"checkboxChecked":true');
    expect(logger.entries[0].reqId).toMatch(/^[\da-f-]{36}$/i);
    expect(new Set(logger.entries.map(({ reqId }) => reqId)).size).toBe(4);
  });

  it('بتوحّد إلغاء حوار الملف وبتدعم الأوضاع الأربعة من غير ما تكتب على القرص', async () => {
    const showOpenDialog = vi.fn()
      .mockResolvedValueOnce({ canceled: false, filePaths: ['/tmp/one.png'] })
      .mockResolvedValueOnce({ canceled: false, filePaths: ['/tmp/a.txt', '/tmp/b.txt'] })
      .mockResolvedValueOnce({ canceled: true, filePaths: [] });
    const showSaveDialog = vi.fn().mockResolvedValue({ canceled: false, filePath: '/tmp/output.json' });
    const dialog = {
      showMessageBox: vi.fn(),
      showOpenDialog,
      showSaveDialog,
    } as unknown as DialogApi;
    const logger = makeLogger();
    const parent = {} as BrowserWindow;
    const handlers = new DialogHandlers({ dialog, getWindowForSender: () => parent, log: logger.log });

    expect(await handlers.showFile({ mode: 'open-single', extensions: ['png'] }, 'dialog-file', 20))
      .toEqual({ canceled: false, paths: ['/tmp/one.png'] });
    expect(await handlers.showFile({ mode: 'open-multi' }, 'dialog-file', 20))
      .toEqual({ canceled: false, paths: ['/tmp/a.txt', '/tmp/b.txt'] });
    expect(await handlers.showFile({ mode: 'open-dir' }, 'dialog-file', 20))
      .toEqual({ canceled: true, paths: [] });
    expect(await handlers.showFile({ mode: 'save', defaultPath: '/tmp/output.json', extensions: ['json'] }, 'dialog-file', 20))
      .toEqual({ canceled: false, paths: ['/tmp/output.json'] });

    expect(showOpenDialog).toHaveBeenNthCalledWith(1, parent, expect.objectContaining({ properties: ['openFile'] }));
    expect(showOpenDialog).toHaveBeenNthCalledWith(2, parent, expect.objectContaining({ properties: ['openFile', 'multiSelections'] }));
    expect(showOpenDialog).toHaveBeenNthCalledWith(3, parent, expect.objectContaining({ properties: ['openDirectory'] }));
    expect(showOpenDialog).toHaveBeenNthCalledWith(1, parent, expect.objectContaining({ filters: [{ name: 'امتدادات مسموح بيها', extensions: ['png'] }] }));
    expect(showSaveDialog).toHaveBeenCalledWith(parent, expect.objectContaining({ defaultPath: '/tmp/output.json' }));
    expect(logger.entries).toHaveLength(4);
    expect(new Set(logger.entries.map(({ reqId }) => reqId)).size).toBe(4);
    expect(logger.entries[1].text).not.toContain('/tmp/a.txt');
  });
});
