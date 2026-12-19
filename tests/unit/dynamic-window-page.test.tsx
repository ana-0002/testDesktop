import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { LabApi } from '../../src/shared/ipc.types';
import { DynamicWindowPage } from '../../src/renderer/pages/DynamicWindowPage';
import { UnknownWindowView } from '../../src/renderer/pages/UnknownWindowView';

afterEach(() => cleanup());

const installLabApi = (): void => {
  Object.defineProperty(window, 'lab', {
    configurable: true,
    value: {
      openWindow: vi.fn(),
      sendControl: vi.fn(),
      onWindowCommand: vi.fn(() => () => undefined),
      onWindowState: vi.fn(() => () => undefined),
      getWindowState: vi.fn(async () => ({ maximized: false, minimized: false, alwaysOnTop: false, visible: true, bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'native' })),
      showMessage: vi.fn(),
      openFileDialog: vi.fn(),
      sendNotification: vi.fn(),
      startWorkerTask: vi.fn(),
      onWorkerEvent: vi.fn(() => () => undefined),
      onConsoleLog: vi.fn(() => () => undefined),
      getAppBootState: vi.fn(),
      advanceOnboarding: vi.fn(),
    } as unknown as LabApi,
  });
};

describe('صفحة التجربة الموحدة', () => {
  it('بتعرض التعريف والاستخدام والمحاكاة ومقارنة الشيفرة وبتبعت أمرًا متحققًا', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={['/window/csharp-standard']}>
        <Routes><Route path="/window/:key" element={<DynamicWindowPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'النموذج المستقل' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'أمثلة استخدام' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'أدوات التجربة الحية' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'مقارنة الشيفرة' })).toBeTruthy();
    expect(document.querySelector('code.ltr-isolate')).toBeTruthy();

    await user.type(screen.getByLabelText('النص اللي هيتسجل'), 'رسالة من النموذج المستقل');
    await user.click(screen.getByRole('button', { name: 'إرسال النص' }));
    expect(window.lab.sendControl).toHaveBeenCalledWith({ op: 'text', text: 'رسالة من النموذج المستقل' });
  });

  it('بيرفض مفتاحًا مجهولًا برسالة عربية من غير تحويله لمسار خارجي', () => {
    installLabApi();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={['/window/../../etc/passwd']}>
        <Routes>
          <Route path="/window/:key" element={<DynamicWindowPage />} />
          <Route path="*" element={<UnknownWindowView />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert').textContent).toContain('مش موجودة');
    expect(screen.getByRole('button', { name: 'الرجوع للرئيسية' })).toBeTruthy();
  });

  it('بيربط صفحات Electron بالمكونات الخاصة من غير ما يرجع للأدوات العامة', () => {
    installLabApi();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={['/window/electron-native']}>
        <Routes><Route path="/window/:key" element={<DynamicWindowPage />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'تجربة نافذة النظام الأصلية' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تبديل التثبيت' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'تثبيت في المقدمة' })).toBeNull();
  });
});
