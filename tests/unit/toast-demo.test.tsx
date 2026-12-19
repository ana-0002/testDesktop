import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { LabApi } from '../../src/shared/ipc.types';
import { DynamicWindowPage } from '../../src/renderer/pages/DynamicWindowPage';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const renderToasts = (overrides: Partial<LabApi> = {}) => {
  const api = {
    openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn(() => () => undefined),
    onWindowState: vi.fn(() => () => undefined), getWindowState: vi.fn(), showMessage: vi.fn(),
    openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
    onWorkerEvent: vi.fn(() => () => undefined), onConsoleLog: vi.fn(() => () => undefined),
    getAppBootState: vi.fn(), advanceOnboarding: vi.fn(), getInheritedTemplate: vi.fn(), ...overrides,
  } as unknown as LabApi;
  Object.defineProperty(window, 'lab', { configurable: true, value: api });
  const view = render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={['/window/toast-inapp']}>
      <Routes><Route path="/window/:key" element={<DynamicWindowPage />} /></Routes>
    </MemoryRouter>,
  );
  return { ...view, api };
};

describe('التنبيهات الداخلية', () => {
  it('بتحدّث نفس التنبيه من التحميل للنجاح والخطأ مع أيقونة ونص', () => {
    vi.useFakeTimers();
    const { api } = renderToasts();

    fireEvent.click(screen.getByRole('button', { name: 'تجربة نجاح' }));
    expect(screen.getByText('جارٍ التحميل')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'تنبيهات المختبر' }).getAttribute('aria-live')).toBe('polite');
    const successStart = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(successStart).toMatchObject({ op: 'toast-event', event: 'start', status: 'Loading' });

    act(() => vi.advanceTimersByTime(900));
    const successFinish = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[1][0];
    expect(successFinish).toMatchObject({
      op: 'toast-event', event: 'finish', toastId: successStart.toastId, status: 'Success',
    });
    expect(screen.getByText('تم بنجاح')).toBeTruthy();
    expect(screen.getByText('التجربة خلصت بنجاح.')).toBeTruthy();
    expect(screen.queryByText('جارٍ التحميل')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'تجربة خطأ' }));
    const errorStart = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[2][0];
    act(() => vi.advanceTimersByTime(900));
    const errorFinish = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[3][0];
    expect(errorFinish).toMatchObject({
      op: 'toast-event', event: 'finish', toastId: errorStart.toastId, status: 'Error',
    });
    expect(screen.getByText('حصل خطأ')).toBeTruthy();
    expect(screen.getByText('التجربة انتهت بخطأ واضح.')).toBeTruthy();
    expect(api.sendNotification).not.toHaveBeenCalled();
  });

  it('بينضف مؤقت النتيجة لو الصفحة اتشالت وهي في التحميل', () => {
    vi.useFakeTimers();
    const { api, unmount } = renderToasts();

    fireEvent.click(screen.getByRole('button', { name: 'تجربة نجاح' }));
    expect(vi.getTimerCount()).toBe(1);
    expect(api.sendControl).toHaveBeenCalledOnce();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('بتنفذ مسار الملف ثم التأكيد ثم Toast وتسجل البداية والنتيجة بنفس المعرّف', async () => {
    vi.useFakeTimers();
    const openFileDialog = vi.fn().mockResolvedValue({ canceled: false, paths: ['/tmp/example.txt'] });
    const showMessage = vi.fn().mockResolvedValue({ response: 0, buttonLabel: 'Yes', checkboxChecked: false });
    const { api } = renderToasts({ openFileDialog, showMessage });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'تشغيل سيناريو الدمج الكامل' }));
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(openFileDialog).toHaveBeenCalledWith({ mode: 'open-single', extensions: ['txt', 'json', 'png', 'jpg'] });
    expect(showMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'question' }));
    expect(screen.getByText('جارٍ التحميل')).toBeTruthy();
    const start = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[0][0];
    act(() => vi.advanceTimersByTime(900));
    const finish = (api.sendControl as ReturnType<typeof vi.fn>).mock.calls[1][0];
    expect(finish.toastId).toBe(start.toastId);
    expect(finish.status).toBe('Success');
  });

  it('بتوقف الدمج عند إلغاء الملف أو رفض التأكيد من غير Toast نجاح', async () => {
    const openFileDialog = vi.fn()
      .mockResolvedValueOnce({ canceled: true, paths: [] })
      .mockResolvedValueOnce({ canceled: false, paths: ['/tmp/example.txt'] });
    const showMessage = vi.fn().mockResolvedValue({ response: 2, buttonLabel: 'Cancel', checkboxChecked: false });
    const { api } = renderToasts({ openFileDialog, showMessage });

    fireEvent.click(screen.getByRole('button', { name: 'تشغيل سيناريو الدمج الكامل' }));
    await waitFor(() => expect(screen.getByText('اختيار الملف اتلغى؛ مفيش تنبيه نجاح اتعرض.')).toBeTruthy());
    expect(showMessage).not.toHaveBeenCalled();
    expect(api.sendControl).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'تشغيل سيناريو الدمج الكامل' }));
    await waitFor(() => expect(showMessage).toHaveBeenCalledOnce());
    expect(screen.getByText('التأكيد اتلغى أو اترفض؛ مفيش تنبيه نجاح اتعرض.')).toBeTruthy();
    expect(api.sendControl).not.toHaveBeenCalled();
  });
});
