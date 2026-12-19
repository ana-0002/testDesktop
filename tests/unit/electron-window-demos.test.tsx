import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Control, LabApi, TaskEvent, WindowStateSnapshot } from '../../src/shared/ipc.types';
import { W06Native } from '../../src/renderer/playgrounds/electron/W06Native';
import { W07Frameless } from '../../src/renderer/playgrounds/electron/W07Frameless';
import { W08Linked } from '../../src/renderer/playgrounds/electron/W08Linked';
import { W09Overlay } from '../../src/renderer/playgrounds/electron/W09Overlay';
import { W10Worker } from '../../src/renderer/playgrounds/electron/W10Worker';

afterEach(() => cleanup());

const installLabApi = (options?: { state?: WindowStateSnapshot; task?: TaskEvent }) => {
  const commandListeners: Array<(command: Control) => void> = [];
  const stateListeners: Array<(state: WindowStateSnapshot) => void> = [];
  const taskListeners: Array<(event: TaskEvent) => void> = [];
  const api = {
    openWindow: vi.fn(), sendControl: vi.fn(), onWindowCommand: vi.fn((callback: (command: Control) => void) => {
      commandListeners.push(callback);
      return () => undefined;
    }),
    onWindowState: vi.fn((callback: (state: WindowStateSnapshot) => void) => {
      stateListeners.push(callback);
      return () => undefined;
    }),
    getWindowState: vi.fn(async () => options?.state ?? {
      maximized: false, minimized: false, alwaysOnTop: false, visible: true,
      bounds: { x: 10, y: 20, width: 900, height: 600 }, linked: true, capability: 'native',
    }),
    showMessage: vi.fn(), openFileDialog: vi.fn(), sendNotification: vi.fn(), startWorkerTask: vi.fn(),
    onWorkerEvent: vi.fn((callback: (event: TaskEvent) => void) => {
      taskListeners.push(callback);
      return () => undefined;
    }),
    onConsoleLog: vi.fn(() => () => undefined), getAppBootState: vi.fn(), advanceOnboarding: vi.fn(),
    getInheritedTemplate: vi.fn(async () => 'classic'),
  } as unknown as LabApi;
  Object.defineProperty(window, 'lab', { configurable: true, value: api });
  return { api, commandListeners, stateListeners, taskListeners };
};

describe('واجهات نوافذ Electron', () => {
  it('بتعكس حالة W06 المقروءة من Main', async () => {
    const { stateListeners } = installLabApi({ state: {
      maximized: false, minimized: false, alwaysOnTop: true, visible: true,
      bounds: { x: 10, y: 20, width: 900, height: 600 }, linked: false, capability: 'native',
    } });
    render(<W06Native />);
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText('أيوه')).toBeTruthy();
    expect(screen.getByText('900 × 600')).toBeTruthy();
    act(() => stateListeners[0]({
      maximized: true, minimized: false, alwaysOnTop: false, visible: true,
      bounds: { x: 0, y: 0, width: 1280, height: 800 }, linked: false, capability: 'native',
    }));
    expect(screen.getByText('1280 × 800')).toBeTruthy();
  });

  it('بتبدّل شكل W07 مع الحفاظ على النص وأوامر الأزرار', async () => {
    const { api } = installLabApi();
    const user = userEvent.setup();
    render(<W07Frameless />);
    const input = screen.getByLabelText('نص محفوظ جوه نفس النسخة');
    await user.type(input, 'محتوى محفوظ');
    await user.click(screen.getByRole('button', { name: 'نمط macOS' }));
    expect((input as HTMLInputElement).value).toBe('محتوى محفوظ');
    expect(screen.getByRole('button', { name: 'تصغير النافذة' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'إغلاق النافذة' }));
    expect(api.sendControl).toHaveBeenCalledWith({ op: 'title-style', style: 'macos' });
    expect(api.sendControl).toHaveBeenCalledWith({ op: 'close' });
  });

  it('بتعرض علاقة W08 وبتطلب إعادة الضبط والفصل من Main', async () => {
    const { api } = installLabApi();
    const user = userEvent.setup();
    render(<W08Linked />);
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText('10, 20')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'إعادة ضبط الموقع النسبي' }));
    await user.click(screen.getByRole('button', { name: 'فك الارتباط' }));
    expect(api.sendControl).toHaveBeenNthCalledWith(1, { op: 'reset' });
    expect(api.sendControl).toHaveBeenNthCalledWith(2, { op: 'detach' });
  });

  it('بتبعت قيمة العتامة وطلب المرور من غير ما تعرضه كنجاح مسبق', async () => {
    const { api, stateListeners } = installLabApi({ state: {
      maximized: false, minimized: false, alwaysOnTop: true, visible: true,
      bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'unavailable',
      note: 'القدرة مش متاحة في الهدف الحالي.',
    } });
    const user = userEvent.setup();
    render(<W09Overlay />);
    fireEvent.change(screen.getByLabelText('العتامة: 85%'), { target: { value: '55' } });
    await user.click(screen.getByRole('button', { name: 'طلب تمرير النقرات 5 ثواني' }));
    expect(api.sendControl).toHaveBeenCalledWith({ op: 'opacity', value: 0.55 });
    expect(api.sendControl).toHaveBeenCalledWith({ op: 'pass5s' });
    act(() => stateListeners[0]({
      maximized: false, minimized: false, alwaysOnTop: true, visible: true,
      bounds: { x: 0, y: 0, width: 900, height: 600 }, linked: false, capability: 'unavailable',
      note: 'تمرير النقرات غير متاح.',
    }));
    expect(screen.getByText((_, element) => element?.tagName === 'P' && element.textContent === 'النتيجة المرصودة: تمرير النقرات غير متاح.')).toBeTruthy();
  });

  it('بتطلب تشغيل العامل أو إظهار نافذته المخفية من الرئيسية', async () => {
    const { api, taskListeners } = installLabApi();
    const user = userEvent.setup();
    render(<W10Worker homeContext />);
    await user.click(screen.getByRole('button', { name: 'بدء مهمة 40 دفعة' }));
    expect(api.startWorkerTask).toHaveBeenCalledOnce();
    act(() => taskListeners[0]({ kind: 'progress', jobId: 'job-1', done: 24, total: 40, pct: 60 }));
    expect(screen.getByText('المهمة شغالة: 24/40 (60%).')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'بدء مهمة 40 دفعة' }) as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'إظهار نافذة الحالة مؤقتًا' }));
    expect(api.sendControl).toHaveBeenCalledWith({ op: 'reveal-worker' });
  });
});
