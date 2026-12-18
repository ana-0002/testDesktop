import { ipcMain, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import {
  appStateSnapshotSchema,
  internalOnboardingRequestSchema,
  requestSchemas,
} from '../src/shared/ipc.schemas';
import type {
  AppStateSnapshot,
  IpcRequestMap,
  IpcResponseMap,
  OnboardingAction,
  WindowRole,
} from '../src/shared/ipc.types';
import { INTERNAL_ONBOARDING_CHANNEL } from '../src/shared/ipc.types';
import { WindowManager } from './window-manager';

type RequestChannel = keyof IpcRequestMap;
type EventChannel = 'window:open' | 'window:control' | 'notify:os' | 'worker:task';
type InvokeChannel = 'dialog:message' | 'dialog:file';

export type IpcHandlers = {
  [Channel in RequestChannel]?: (payload: IpcRequestMap[Channel], role: WindowRole) => unknown | Promise<unknown>;
} & {
  'dialog:message'?: (payload: IpcRequestMap['dialog:message'], role: WindowRole) => Promise<IpcResponseMap['dialog:message']>;
  'dialog:file'?: (payload: IpcRequestMap['dialog:file'], role: WindowRole) => Promise<IpcResponseMap['dialog:file']>;
};

export interface OnboardingHandlers {
  getAppBootState: () => Promise<AppStateSnapshot>;
  advanceOnboarding: (action: OnboardingAction) => Promise<AppStateSnapshot>;
}

const windowRoles: WindowRole[] = [
  'csharp-standard', 'csharp-modal', 'csharp-mdi', 'csharp-inherited', 'csharp-shaped',
  'electron-native', 'electron-frameless', 'electron-linked', 'electron-overlay', 'electron-worker',
];

const requiredRoles: Record<RequestChannel, readonly WindowRole[]> = {
  'window:open': ['home'],
  'window:control': [
    'csharp-standard', 'csharp-modal', 'csharp-mdi', 'csharp-inherited', 'csharp-shaped',
    'electron-native', 'electron-frameless', 'electron-linked', 'electron-overlay', 'electron-worker',
  ],
  'dialog:message': ['home', ...windowRoles],
  'dialog:file': ['home', ...windowRoles],
  'notify:os': ['home', ...windowRoles],
  'worker:task': ['home', 'electron-worker'],
};

const controlOperationsByRole: Record<Exclude<WindowRole, 'home'>, ReadonlySet<string>> = {
  'csharp-standard': new Set(['open-extra', 'text', 'close']),
  'csharp-modal': new Set(['result', 'close']),
  'csharp-mdi': new Set(['mdi-event', 'close']),
  'csharp-inherited': new Set(['template-toggle', 'open-extra', 'close']),
  'csharp-shaped': new Set(['shape-radius', 'close']),
  'electron-native': new Set(['pin', 'maximize', 'minimize', 'restore', 'close']),
  'electron-frameless': new Set(['title-style', 'minimize', 'maximize', 'close']),
  'electron-linked': new Set(['detach', 'reset', 'close']),
  'electron-overlay': new Set(['opacity', 'pass5s', 'close']),
  'electron-worker': new Set(['reveal', 'hide', 'close']),
};

let handlersRegistered = false;

const authorizeAndParse = <Channel extends RequestChannel>(
  manager: WindowManager,
  channel: Channel,
  event: IpcMainEvent | IpcMainInvokeEvent,
  payload: unknown,
): { payload: IpcRequestMap[Channel]; role: WindowRole } | undefined => {
  const role = manager.roleForSender(event.sender, event.senderFrame);
  if (!role || !requiredRoles[channel].includes(role)) {
    console.warn(`رُفض طلب IPC غير مصرح به على القناة ${channel}.`);
    return undefined;
  }

  const parsed = requestSchemas[channel].safeParse(payload);
  if (!parsed.success) {
    console.warn(`رُفضت حمولة IPC غير صالحة على القناة ${channel}.`);
    return undefined;
  }

  return { payload: parsed.data as IpcRequestMap[Channel], role };
};

export const registerIpcHandlers = (
  manager: WindowManager,
  handlers: IpcHandlers,
  onboardingHandlers?: OnboardingHandlers,
): void => {
  if (handlersRegistered) throw new Error('معالجات IPC اتسجلت قبل كده.');
  handlersRegistered = true;

  const eventChannels: EventChannel[] = ['window:open', 'window:control', 'notify:os', 'worker:task'];
  for (const channel of eventChannels) {
    ipcMain.on(channel, (event, payload: unknown) => {
      const request = authorizeAndParse(manager, channel, event, payload);
      if (!request) return;
      if (channel === 'window:control') {
        const control = request.payload as IpcRequestMap['window:control'];
        if (request.role === 'home' || !controlOperationsByRole[request.role].has(control.op)) {
          console.warn(`رُفض أمر تحكم غير مسموح للدور ${request.role}.`);
          return;
        }
      }
      const handler = handlers[channel] as ((value: unknown, role: WindowRole) => unknown) | undefined;
      if (!handler) {
        console.warn(`القناة ${channel} لسه ملهاش خدمة مرتبطة.`);
        return;
      }
      void Promise.resolve(handler(request.payload, request.role)).catch(() => {
        console.error(`حصل فشل داخلي أثناء تنفيذ ${channel}.`);
      });
    });
  }

  const invokeChannels: InvokeChannel[] = ['dialog:message', 'dialog:file'];
  for (const channel of invokeChannels) {
    ipcMain.handle(channel, async (event, payload: unknown) => {
      const request = authorizeAndParse(manager, channel, event, payload);
      if (!request) throw new Error('الطلب مرفوض أو بياناته غير صالحة.');
      const handler = handlers[channel] as ((value: unknown, role: WindowRole) => Promise<unknown>) | undefined;
      if (!handler) throw new Error(`القناة ${channel} غير متاحة حاليًا.`);
      return handler(request.payload, request.role);
    });
  }

  ipcMain.handle(INTERNAL_ONBOARDING_CHANNEL, async (event, payload: unknown) => {
    const role = manager.roleForSender(event.sender, event.senderFrame);
    if (role !== 'home') throw new Error('الطلب مرفوض.');

    const parsed = internalOnboardingRequestSchema.safeParse(payload);
    if (!parsed.success) throw new Error('بيانات التهيئة غير صالحة.');
    if (!onboardingHandlers) throw new Error('خدمة التهيئة غير متاحة حاليًا.');

    try {
      const request = parsed.data;
      const snapshot = request.op === 'get-state'
        ? await onboardingHandlers.getAppBootState()
        : await onboardingHandlers.advanceOnboarding(request.action);
      return appStateSnapshotSchema.parse(snapshot);
    } catch {
      console.error('فشل تنفيذ طلب داخلي للتهيئة.');
      throw new Error('تعذر تنفيذ طلب التهيئة.');
    }
  });
};
