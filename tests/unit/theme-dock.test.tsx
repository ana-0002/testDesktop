import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistanceLayout } from '../../src/renderer/layouts/AssistanceLayout';
import { Tabs } from '../../src/renderer/components/ui/tabs';
import { ThemeDock } from '../../src/renderer/theme/theme-dock';
import { ThemeProvider } from '../../src/renderer/theme/theme-provider';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-style');
  document.documentElement.removeAttribute('dir');
});

describe('التفاعل والوصول', () => {
  it('بيبدّل السمات والاتجاه بالكيبورد وبيحفظ تفضيلات شكلية بس', async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><ThemeDock /></ThemeProvider>);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'الوضع الفاتح' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'الوضع الداكن' }).getAttribute('aria-pressed')).toBe('true');

    await user.selectOptions(screen.getByRole('combobox', { name: 'النمط الهيكلي' }), 'high-clarity');
    expect(document.documentElement.dataset.style).toBe('high-clarity');

    await user.click(screen.getByRole('button', { name: 'الاتجاه RTL' }));
    expect(document.documentElement.dir).toBe('ltr');
    expect(JSON.parse(localStorage.getItem('desktop-window-lab.preferences.v1') ?? '{}')).toEqual({
      theme: 'dark',
      style: 'high-clarity',
      dir: 'ltr',
    });
  });

  it('بيحرك تبويبات الشريط بالسهم وبيحدّث التبويب المختار', async () => {
    render(<Tabs label="أقسام الاختبار" items={[
      { id: 'one', label: 'الأول', content: 'المحتوى الأول' },
      { id: 'two', label: 'التاني', content: 'المحتوى التاني' },
    ]} />);

    const first = screen.getByRole('tab', { name: 'الأول' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'التاني' }));
    expect(screen.getByRole('tab', { name: 'التاني' }).getAttribute('aria-selected')).toBe('true');
  });

  it('بيحبس التركيز جوه المساعدة وبيرجعه للعنصر السابق عند الإغلاق', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const view = render(
      <>
        <button type="button">فتح المساعدة</button>
        <AssistanceLayout open={false} title="مساعدة" onClose={onClose}><p>شرح</p></AssistanceLayout>
      </>,
    );

    const opener = screen.getByRole('button', { name: 'فتح المساعدة' });
    opener.focus();
    view.rerender(
      <>
        <button type="button">فتح المساعدة</button>
        <AssistanceLayout open title="مساعدة" onClose={onClose}><p>شرح</p></AssistanceLayout>
      </>,
    );
    const dialog = screen.getByRole('dialog', { name: 'مساعدة' });
    const close = within(dialog).getByRole('button', { name: 'إغلاق المساعدة' });
    close.focus();
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.click(close);
    expect(onClose).toHaveBeenCalledOnce();

    view.rerender(
      <>
        <button type="button">فتح المساعدة</button>
        <AssistanceLayout open={false} title="مساعدة" onClose={onClose}><p>شرح</p></AssistanceLayout>
      </>,
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'فتح المساعدة' }));
  });
});
