import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LabApi, LogEntry } from '../../src/shared/ipc.types';
import { HomePage } from '../../src/renderer/pages/HomePage';
import { LiveEventLog } from '../../src/renderer/components/LiveEventLog';
import { WorkbenchLayout } from '../../src/renderer/layouts/WorkbenchLayout';
import type { EnvironmentReport } from '../../src/shared/ipc.types';

afterEach(() => cleanup());

const installLabApi = (onConsoleLog: LabApi['onConsoleLog']): void => {
  Object.defineProperty(window, 'lab', {
    configurable: true,
    value: {
      openWindow: vi.fn(),
      sendControl: vi.fn(),
      showMessage: vi.fn(),
      openFileDialog: vi.fn(),
      sendNotification: vi.fn(),
      startWorkerTask: vi.fn(),
      onWorkerEvent: vi.fn(() => () => undefined),
      onConsoleLog,
      getAppBootState: vi.fn(),
      advanceOnboarding: vi.fn(),
    } as unknown as LabApi,
  });
};

const sampleEntry: LogEntry = {
  id: 'log-1',
  ts: '2026-12-18T12:00:00.000Z',
  reqId: '23',
  source: 'W01:17',
  type: 'form.text',
  text: '<script>تنبيه</script>',
};

const environment: EnvironmentReport = {
  platform: 'linux',
  arch: 'x64',
  osRelease: 'اختبار',
  electronVersion: '22.3.27',
  chromiumVersion: '108.0.0.0',
  nodeVersion: '16.17.1',
  displaySession: 'x11',
  capabilities: { notifications: 'simulated', transparency: 'simulated', realm: 'unavailable' },
  compatible: true,
  incompatibilityReasons: [],
};

describe('واجهة الكتالوج والسجل', () => {
  it('بتبدّل أقسام الكتالوج بالكيبورد وبتبعث مفتاح التجربة المحدد', async () => {
    const user = userEvent.setup();
    const onConsoleLog = vi.fn(() => () => undefined);
    installLabApi(onConsoleLog as LabApi['onConsoleLog']);
    render(<HomePage />);

    const firstTab = screen.getByRole('tab', { name: 'نوافذ C#' });
    firstTab.focus();
    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    const electronTab = screen.getByRole('tab', { name: 'نوافذ Electron' });
    expect(electronTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(electronTab);
    expect(screen.getByRole('heading', { name: 'شريط عنوان مخصّص' })).toBeTruthy();

    await user.click(screen.getAllByRole('button', { name: 'فتح التجربة' })[0]);
    expect(window.lab.openWindow).toHaveBeenCalledWith('electron-native');
  });

  it('بيعرض نص الحدث كنص آمن ويفك الاشتراك عند إزالة اللوحة', () => {
    let publish: ((entry: LogEntry) => void) | undefined;
    const unsubscribe = vi.fn();
    installLabApi((callback) => {
      publish = callback;
      return unsubscribe;
    });
    const view = render(
      <>
        <HomePage />
        <LiveEventLog />
      </>,
    );

    act(() => publish?.(sampleEntry));
    expect(screen.getByText('<script>تنبيه</script>')).toBeTruthy();
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByText('#23')).toBeTruthy();

    view.unmount();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('بيحافظ على سطر السجل ومكان اللوحة وقت تبديل الأقسام', () => {
    let publish: ((entry: LogEntry) => void) | undefined;
    installLabApi((callback) => {
      publish = callback;
      return () => undefined;
    });
    render(<WorkbenchLayout environment={environment}><HomePage /></WorkbenchLayout>);

    act(() => publish?.({ ...sampleEntry, text: 'السطر يفضل ظاهر' }));
    const logPanel = screen.getByRole('region', { name: 'سجل الأحداث الحي' });
    fireEvent.keyDown(screen.getByRole('tab', { name: 'نوافذ C#' }), { key: 'ArrowRight' });

    expect(screen.getByRole('heading', { name: 'شريط عنوان مخصّص' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'سجل الأحداث الحي' })).toBe(logPanel);
    expect(screen.getByText('السطر يفضل ظاهر')).toBeTruthy();
  });

  it('بيبعت مفتاح التفاعل الصحيح عند فتح بطاقة تفاعل', async () => {
    const user = userEvent.setup();
    installLabApi(vi.fn(() => () => undefined) as LabApi['onConsoleLog']);
    render(<HomePage />);

    await user.click(screen.getByRole('tab', { name: 'الرسائل والحوارات والإشعارات' }));
    await user.click(screen.getAllByRole('button', { name: 'فتح التجربة' })[0]);

    expect(window.lab.openWindow).toHaveBeenCalledWith('dialog-message');
  });
});
