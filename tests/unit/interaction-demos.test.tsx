import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LabApi } from '../../src/shared/ipc.types';
import { DynamicWindowPage } from '../../src/renderer/pages/DynamicWindowPage';
import { PLAYGROUND_REGISTRY } from '../../src/shared/playground-registry';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

afterEach(() => cleanup());

const renderInteraction = (key: string, api: Partial<LabApi>) => {
  Object.defineProperty(window, 'lab', {
    configurable: true,
    value: {
      openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn(() => () => undefined),
      onWindowState: vi.fn(() => () => undefined), getWindowState: vi.fn(), showMessage: vi.fn(),
      openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
      onWorkerEvent: vi.fn(() => () => undefined), onConsoleLog: vi.fn(() => () => undefined),
      getAppBootState: vi.fn(), advanceOnboarding: vi.fn(), getInheritedTemplate: vi.fn(), ...api,
    } as LabApi,
  });
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={[`/window/${key}`]}>
      <Routes><Route path="/window/:key" element={<DynamicWindowPage />} /></Routes>
    </MemoryRouter>,
  );
};

describe('واجهات الحوارات والإشعارات', () => {
  it('بتربط صناديق الرسائل بعقد النتيجة الفعلية وسجل الإعدادات', async () => {
    const showMessage = vi.fn().mockResolvedValue({ response: 1, buttonLabel: 'No', checkboxChecked: true });
    const sendControl = vi.fn();
    renderInteraction('dialog-message', { showMessage, sendControl });
    const user = userEvent.setup();

    expect(screen.getByRole('heading', { name: 'صندوق رسالة من النظام' })).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('نوع الرسالة'), 'question');
    await user.click(screen.getByRole('button', { name: 'عرض صندوق الرسالة' }));

    expect(showMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'question', title: 'رسالة من المختبر' }));
    expect(screen.getByRole('status').textContent).toContain('الاختيار الفعلي: لأ');
    expect(screen.getByRole('status').textContent).toContain('خانة الاختيار متفعّلة');
    await user.click(screen.getByRole('button', { name: 'إغلاق' }));
    expect(sendControl).toHaveBeenCalledWith({ op: 'close' });
    expect(PLAYGROUND_REGISTRY['dialog-message'].key).toBe('dialog-message');
  });

  it('بتعرض إلغاء موحد وبتبين المسارات المختارة من غير قراءة محتوى', async () => {
    const openFileDialog = vi.fn()
      .mockResolvedValueOnce({ canceled: true, paths: [] })
      .mockResolvedValueOnce({ canceled: false, paths: ['/tmp/a.png', '/tmp/b.png'] });
    renderInteraction('dialog-file', { openFileDialog });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'فتح الحوار' }));
    expect(screen.getByRole('status').textContent).toContain('الاختيار اتلغى');
    await user.selectOptions(screen.getByLabelText('وضع الحوار'), 'open-multi');
    await user.click(screen.getByRole('button', { name: 'فتح الحوار' }));

    expect(openFileDialog).toHaveBeenNthCalledWith(2, { mode: 'open-multi', extensions: ['png', 'jpg', 'txt', 'json'] });
    expect(screen.getByRole('list', { name: 'المسارات المختارة' }).textContent).toContain('/tmp/a.png');
    expect(screen.getByRole('status').textContent).toContain('التطبيق مش هيقرأ الملفات');
  });

  it('بتبعت طلب الإشعار من غير ما تعرض الإرسال كإثبات ظهور', async () => {
    const sendNotification = vi.fn();
    renderInteraction('notify-os', { sendNotification });
    const user = userEvent.setup();

    await user.selectOptions(screen.getByLabelText('الأيقونة المحلية'), 'alert');
    await user.click(screen.getByRole('button', { name: 'طلب إشعار النظام' }));

    expect(sendNotification).toHaveBeenCalledWith(expect.objectContaining({ iconKey: 'alert' }));
    expect(screen.getByRole('status').textContent).toContain('اتبعت لـMain');
    expect(screen.getByRole('status').textContent).not.toContain('ظهر فعليًا');
    expect(PLAYGROUND_REGISTRY['notify-os'].key).toBe('notify-os');
  });
});
