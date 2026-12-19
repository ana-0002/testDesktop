import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Control, LabApi } from '../../src/shared/ipc.types';
import { W01Standard } from '../../src/renderer/playgrounds/winforms/W01Standard';
import { W02Modal } from '../../src/renderer/playgrounds/winforms/W02Modal';
import { W03MdiContainer } from '../../src/renderer/playgrounds/winforms/W03MdiContainer';
import { W04Inherited } from '../../src/renderer/playgrounds/winforms/W04Inherited';
import { W05Shaped } from '../../src/renderer/playgrounds/winforms/W05Shaped';

afterEach(() => cleanup());

beforeEach(() => {
  if (!window.PointerEvent) Object.defineProperty(window, 'PointerEvent', { configurable: true, value: MouseEvent });
});

const installLabApi = (): void => {
  Object.defineProperty(window, 'lab', {
    configurable: true,
    value: {
      openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn(() => () => undefined),
      onWindowState: vi.fn(() => () => undefined), getWindowState: vi.fn(async () => ({ maximized: false, minimized: false, alwaysOnTop: false, visible: true, bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'native' })),
      showMessage: vi.fn(), openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
      onWorkerEvent: vi.fn(() => () => undefined), onConsoleLog: vi.fn(() => () => undefined),
      getAppBootState: vi.fn(), advanceOnboarding: vi.fn(), getInheritedTemplate: vi.fn(async () => 'classic'),
    } as unknown as LabApi,
  });
};

describe('محاكيات نماذج WinForms', () => {
  it('بتبعت النص وطلب النسخة الإضافية من W01', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(<W01Standard />);
    await user.type(screen.getByLabelText('النص اللي هيتسجل'), 'أهلًا C#');
    await user.click(screen.getByRole('button', { name: 'إرسال النص' }));
    await user.click(screen.getByRole('button', { name: 'فتح نسخة إضافية' }));
    expect(window.lab.sendControl).toHaveBeenNthCalledWith(1, { op: 'text', text: 'أهلًا C#' });
    expect(window.lab.sendControl).toHaveBeenNthCalledWith(2, { op: 'open-extra' });
  });

  it('بتعرض اختيارات W02 الثلاثة من غير ما تختار نتيجة محلية', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(<W02Modal />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'موافق' }));
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    expect(window.lab.sendControl).toHaveBeenNthCalledWith(1, { op: 'result', result: 'OK' });
    expect(window.lab.sendControl).toHaveBeenNthCalledWith(2, { op: 'result', result: 'Retry' });
  });

  it('بتضيف مستندات وبتغلقها كلها في W03', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(<W03MdiContainer />);
    await user.click(screen.getByRole('button', { name: 'إضافة مستند' }));
    expect(screen.getByText('مستند 1')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'إغلاق الكل' }));
    expect(screen.queryByText('مستند 1')).toBeNull();
    expect(window.lab.sendControl).toHaveBeenLastCalledWith({ op: 'mdi-event', event: 'closeAll' });
  });

  it('بتسمح بسحب المستند وتغيير حجمه وتصغيره واستعادته جوه W03', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(<W03MdiContainer />);
    await user.click(screen.getByRole('button', { name: 'إضافة مستند' }));
    const region = screen.getByRole('region', { name: 'مساحة مستندات MDI' });
    const titlebar = screen.getByText('مستند 1').closest('header') as HTMLElement;
    fireEvent.pointerDown(titlebar, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(region, { clientX: 30, clientY: 20 });
    fireEvent.pointerUp(region);
    expect((screen.getByText('مستند 1').closest('article') as HTMLElement).style.transform).toContain('1.25rem');

    fireEvent.pointerDown(screen.getByRole('button', { name: 'تغيير حجم مستند 1' }), { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(region, { clientX: 20, clientY: 20 });
    fireEvent.pointerUp(region);
    expect((screen.getByText('مستند 1').closest('article') as HTMLElement).style.inlineSize).toBe('15.625rem');

    await user.click(screen.getByRole('button', { name: 'تصغير مستند 1' }));
    await user.click(screen.getByRole('button', { name: 'استعادة مستند 1' }));
    expect(screen.getByText('مستند 1')).toBeTruthy();
  });

  it('بتحافظ على المحتوى وتطلب تبديل القالب من Main في W04', async () => {
    installLabApi();
    const user = userEvent.setup();
    render(<W04Inherited />);
    await user.type(screen.getByLabelText('محتوى مستقل للنسخة دي'), 'بيانات العميل');
    await user.click(screen.getByRole('button', { name: 'تبديل القالب لكل النسخ' }));
    expect((screen.getByLabelText('محتوى مستقل للنسخة دي') as HTMLTextAreaElement).value).toBe('بيانات العميل');
    expect(window.lab.sendControl).toHaveBeenCalledWith({ op: 'template-toggle' });
  });

  it('بتستقبل كل النسخ تحديث القالب من Main من غير فقدان أي محتوى في W04', async () => {
    const callbacks: Array<(command: Control) => void> = [];
    Object.defineProperty(window, 'lab', {
      configurable: true,
      value: {
        openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn((callback: (command: Control) => void) => {
          callbacks.push(callback);
          return () => undefined;
        }),
        onWindowState: vi.fn(() => () => undefined), getWindowState: vi.fn(async () => ({ maximized: false, minimized: false, alwaysOnTop: false, visible: true, bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'native' })),
        showMessage: vi.fn(), openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
        onWorkerEvent: vi.fn(() => () => undefined), onConsoleLog: vi.fn(() => () => undefined),
        getAppBootState: vi.fn(), advanceOnboarding: vi.fn(), getInheritedTemplate: vi.fn(async () => 'classic'),
      } as unknown as LabApi,
    });
    const user = userEvent.setup();
    const { container } = render(<><W04Inherited /><W04Inherited /></>);
    const inputs = Array.from(container.querySelectorAll('.inherited-form__content textarea'));
    await user.type(inputs[0], 'بيانات العميل');
    await user.type(inputs[1], 'تفاصيل الطلب');
    act(() => callbacks.forEach((callback) => callback({ op: 'template-toggle' })));
    expect(inputs.map((input) => (input as HTMLTextAreaElement).value)).toEqual(['بيانات العميل', 'تفاصيل الطلب']);
    expect(document.querySelectorAll('.inherited-form[data-template="modern-base"]')).toHaveLength(2);
  });

  it('بتبدأ النسخة الجديدة بقالب Main الحالي في W04', async () => {
    Object.defineProperty(window, 'lab', {
      configurable: true,
      value: {
        openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn(() => () => undefined),
        onWindowState: vi.fn(() => () => undefined), getWindowState: vi.fn(async () => ({ maximized: false, minimized: false, alwaysOnTop: false, visible: true, bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'native' })),
        showMessage: vi.fn(), openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
        onWorkerEvent: vi.fn(() => () => undefined), onConsoleLog: vi.fn(() => () => undefined),
        getAppBootState: vi.fn(), advanceOnboarding: vi.fn(), getInheritedTemplate: vi.fn(async () => 'modern-base'),
      } as unknown as LabApi,
    });
    render(<W04Inherited />);
    await waitFor(() => expect(document.querySelector('.inherited-form[data-template="modern-base"]')).toBeTruthy());
  });

  it('بتحوّل منزلق W05 لقيمة شكل مسجلة وتفصل عناصر التحكم عن السحب', async () => {
    installLabApi();
    const user = userEvent.setup();
    const { container } = render(<W05Shaped />);
    await user.click(screen.getByRole('button', { name: 'أقصى استدارة' }));
    expect(window.lab.sendControl).toHaveBeenCalledWith({ op: 'shape-radius', radius: 44 });
    expect((container.querySelector('.w05-shaped') as HTMLElement).style.getPropertyValue('--shape-radius')).toBe('2.75rem');
    expect(screen.getByLabelText('استدارة الحواف: 44 / 44')).toBeTruthy();
  });
});
