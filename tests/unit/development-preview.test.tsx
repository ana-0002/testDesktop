import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/renderer/App';
import { mayOpenWindowRoute } from '../../src/renderer/state/app-machine';
import type { AppStateSnapshot, EnvironmentReport, LabApi } from '../../src/shared/ipc.types';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  window.location.hash = '#/';
});

const environment: EnvironmentReport = {
  platform: 'linux',
  arch: 'x64',
  osRelease: 'Debian 13',
  electronVersion: '22.3.27',
  chromiumVersion: '108.0.0.0',
  nodeVersion: '16.17.1',
  displaySession: 'x11',
  capabilities: { notifications: 'unavailable', transparency: 'unavailable', realm: 'unavailable' },
  compatible: false,
  incompatibilityReasons: ['تأهيل Realm مؤجل.'],
};

const snapshot: AppStateSnapshot = {
  state: 'failure',
  env: environment,
  preferences: { theme: 'light', style: 'winforms-classic', dir: 'rtl' },
  onboarding: { termsAccepted: false, setupCompleted: false, learnerAlias: '' },
};

describe('معاينة التطوير', () => {
  it('بتسمح باستعراض الواجهة في التطوير مع إبقاء عدم الأهلية معلن', async () => {
    Object.defineProperty(window, 'lab', {
      configurable: true,
      value: {
        openWindow: vi.fn(),
        sendControl: vi.fn(),
        onWindowCommand: vi.fn(() => () => undefined),
        showMessage: vi.fn(),
        openFileDialog: vi.fn(),
        sendNotification: vi.fn(),
        startWorkerTask: vi.fn(),
        onWorkerEvent: vi.fn(() => () => undefined),
        onConsoleLog: vi.fn(() => () => undefined),
        getAppBootState: vi.fn(async () => snapshot),
        advanceOnboarding: vi.fn(),
      } as unknown as LabApi,
    });
    window.location.hash = '#/';
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'تعذر تشغيل المختبر' });
    await user.click(screen.getByRole('button', { name: 'فتح معاينة التطوير' }));

    expect(screen.getByText(/دي معاينة تطوير محلية بس/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'استكشف تجارب النوافذ والتفاعلات' })).toBeTruthy();
    expect(screen.getByLabelText('حالة المختبر').textContent).toContain('غير متاح');
  });

  it('بيقفل روابط التجارب المباشرة قبل مساحة العمل في الإنتاج', () => {
    expect(mayOpenWindowRoute('failure', false)).toBe(false);
    expect(mayOpenWindowRoute('terms', false)).toBe(false);
    expect(mayOpenWindowRoute('workbench', false)).toBe(true);
    expect(mayOpenWindowRoute('failure', true)).toBe(true);
  });
});
