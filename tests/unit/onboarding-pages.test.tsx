import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistanceModal } from '../../src/renderer/pages/AssistanceModal';
import { FailurePage } from '../../src/renderer/pages/onboarding/FailurePage';
import { SetupPage } from '../../src/renderer/pages/onboarding/SetupPage';
import { TermsPage } from '../../src/renderer/pages/onboarding/TermsPage';
import { ThemeProvider } from '../../src/renderer/theme/theme-provider';
import type { EnvironmentReport } from '../../src/shared/ipc.types';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-style');
  document.documentElement.removeAttribute('dir');
});

describe('شاشات التهيئة والمساعدة', () => {
  it('ما بيقبلش الشروط قبل التأكيد الصريح وبيستجيب للكيبورد', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    render(<TermsPage onAccept={onAccept} />);

    const accept = screen.getByRole('button', { name: 'موافق، كمّل' }) as HTMLButtonElement;
    expect(accept.disabled).toBe(true);
    await user.click(screen.getByRole('checkbox'));
    expect(accept.disabled).toBe(false);
    await user.keyboard('{Tab}{Enter}');
    expect(onAccept).toHaveBeenCalledOnce();
  });

  it('بتطبق تفضيلات الشكل وبتبعت اسم العرض من غير بيانات سرية', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<ThemeProvider><SetupPage onComplete={onComplete} /></ThemeProvider>);

    await user.type(screen.getByLabelText('اسم العرض'), '  متدرب  ');
    await user.selectOptions(screen.getByLabelText('الوضع'), 'dark');
    await user.selectOptions(screen.getByLabelText('النمط الهيكلي'), 'high-clarity');
    await user.click(screen.getByRole('button', { name: 'افتح مساحة العمل' }));

    expect(onComplete).toHaveBeenCalledWith('متدرب');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.style).toBe('high-clarity');
    expect(localStorage.getItem('desktop-window-lab.preferences.v1')).not.toContain('متدرب');
  });

  it('بتعرض سبب الفشل وتوفر إعادة الفحص والمساعدة كإجراءات منفصلة', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onHelp = vi.fn();
    render(<FailurePage reason="Realm مش مؤهل" onRetry={onRetry} onHelp={onHelp} />);

    expect(screen.getByText('Realm مش مؤهل')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'إعادة فحص البيئة' }));
    await user.click(screen.getByRole('button', { name: 'عرض تفاصيل المساعدة' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onHelp).toHaveBeenCalledOnce();
  });

  it('بتعرض تفاصيل البيئة وتطلب تأكيد قبل إعادة ضبط التفضيلات', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const environment: EnvironmentReport = {
      platform: 'linux', arch: 'x64', osRelease: 'Debian 13', electronVersion: '22.3.27',
      chromiumVersion: '108', nodeVersion: '16.17.1', displaySession: 'x11',
      capabilities: { notifications: 'unavailable', transparency: 'unavailable', realm: 'unavailable' },
      compatible: false, incompatibilityReasons: ['Realm لسه مش مؤهل'],
    };
    render(<ThemeProvider><AssistanceModal open environment={environment} onClose={onClose} /></ThemeProvider>);

    expect(screen.getByRole('dialog', { name: 'مساعدة المختبر' })).toBeTruthy();
    expect(screen.getByText('غير متاح لحد التأهيل')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'إعادة ضبط تفضيلات الشكل' }));
    expect(screen.getByRole('dialog', { name: 'إعادة ضبط تفضيلات الشكل؟' })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'مساعدة المختبر' })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});
