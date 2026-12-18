import { describe, expect, it } from 'vitest';
import { ModalSession, WinFormsHandlers } from '../../electron/winforms-handlers';

describe('خدمات محاكيات WinForms في Main', () => {
  it('بتسجل نتيجة الحوار مرة واحدة وبتستخدم Cancel للإغلاق المباشر', () => {
    const selected = new ModalSession(21, 4);
    expect(selected.select('Retry')).toBe(true);
    expect(selected.resolve()).toBe('Retry');
    expect(selected.resolve()).toBeUndefined();

    const closedDirectly = new ModalSession(22, 4);
    expect(closedDirectly.resolve()).toBe('Cancel');
  });

  it('بتحفظ القالب في Main وبتتبادل بين القيمتين', () => {
    const handlers = new WinFormsHandlers();
    expect(handlers.getBaseTemplate()).toBe('classic');
    expect(handlers.toggleBaseTemplate()).toBe('modern-base');
    expect(handlers.toggleBaseTemplate()).toBe('classic');
  });

  it('بترفض تعديل نتيجة الحوار بعد حسمها وبتحذف الجلسة عند الإغلاق', () => {
    const handlers = new WinFormsHandlers();
    handlers.openModal(30, 2);
    expect(handlers.selectModalChoice(30, 'OK')).toBe(true);
    expect(handlers.closeModal(30)).toBe('OK');
    expect(handlers.selectModalChoice(30, 'Retry')).toBe(false);
    expect(handlers.closeModal(30)).toBeUndefined();
  });
});
