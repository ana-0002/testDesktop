import { ipcMain, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import {
  appStateSnapshotSchema,
  baseTemplateSchema,
  controlSchemaForRole,
  internalOnboardingRequestSchema,
  internalWindowStateRequestSchema,
  requestSchemas,
} from '../src/shared/ipc.schemas';
import { CATALOG_KEYS, INTERACTION_KEYS } from '../src/shared/ipc.types';
import type {
  AppStateSnapshot,
  IpcRequestMap,
  IpcResponseMap,
  OnboardingAction,
  WindowRole,
} from '../src/shared/ipc.types';
import { INTERNAL_BASE_TEMPLATE_CHANNEL, INTERNAL_ONBOARDING_CHANNEL, INTERNAL_WINDOW_STATE_CHANNEL } from '../src/shared/ipc.types';
import { WindowManager } from './window-manager';

type RequestChannel = keyof IpcRequestMap;
type EventChannel = 'window:open' | 'window:control' | 'notify:os' | 'worker:task';
type InvokeChannel = 'dialog:message' | 'dialog:file';

export type IpcHandlers = {
  [Channel in RequestChannel]?: (payload: IpcRequestMap[Channel], role: WindowRole, senderId: number) => unknown | Promise<unknown>;
} & {
  'dialog:message'?: (payload: IpcRequestMap['dialog:message'], role: WindowRole, senderId: number) => Promise<IpcResponseMap['dialog:message']>;
  'dialog:file'?: (payload: IpcRequestMap['dialog:file'], role: WindowRole, senderId: number) => Promise<IpcResponseMap['dialog:file']>;
};

export interface OnboardingHandlers {
  getAppBootState: () => Promise<AppStateSnapshot>;
  advanceOnboarding: (action: OnboardingAction) => Promise<AppStateSnapshot>;
}

export interface WinFormsIpcHandlers {
  getBaseTemplate: () => string;
}

const windowRoles: WindowRole[] = [...CATALOG_KEYS, ...INTERACTION_KEYS];

const requiredRoles: Record<RequestChannel, readonly WindowRole[]> = {
  'window:open': ['home'],
  'window:control': ['home', ...windowRoles],
  'dialog:message': ['home', 'dialog-message', 'dialog-file'],
  'dialog:file': ['home', 'dialog-file'],
  'notify:os': ['home', 'notify-os'],
  'worker:task': ['home', 'electron-worker'],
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
  winFormsHandlers?: WinFormsIpcHandlers,
): void => {
  if (handlersRegistered) throw new Error('معالجات IPC اتسجلت قبل كده.');
  handlersRegistered = true;

  const eventChannels: EventChannel[] = ['window:open', 'window:control', 'notify:os', 'worker:task'];
  for (const channel of eventChannels) {
    ipcMain.on(channel, (event, payload: unknown) => {
      const request = authorizeAndParse(manager, channel, event, payload);
      if (!request) return;
      if (channel === 'window:control' && !controlSchemaForRole(request.role).safeParse(request.payload).success) {
          console.warn(`رُفض أمر تحكم غير مسموح للدور ${request.role}.`);
          return;
      }
      const handler = handlers[channel] as ((value: unknown, role: WindowRole, senderId: number) => unknown) | undefined;
      if (!handler) {
        console.warn(`القناة ${channel} لسه ملهاش خدمة مرتبطة.`);
        return;
      }
      void Promise.resolve(handler(request.payload, request.role, event.sender.id)).catch(() => {
        console.error(`حصل فشل داخلي أثناء تنفيذ ${channel}.`);
      });
    });
  }

  const invokeChannels: InvokeChannel[] = ['dialog:message', 'dialog:file'];
  for (const channel of invokeChannels) {
    ipcMain.handle(channel, async (event, payload: unknown) => {
      const request = authorizeAndParse(manager, channel, event, payload);
      if (!request) throw new Error('الطلب مرفوض أو بياناته غير صالحة.');
      const handler = handlers[channel] as ((value: unknown, role: WindowRole, senderId: number) => Promise<unknown>) | undefined;
      if (!handler) throw new Error(`القناة ${channel} غير متاحة حاليًا.`);
      return handler(request.payload, request.role, event.sender.id);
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

  ipcMain.handle(INTERNAL_BASE_TEMPLATE_CHANNEL, (event) => {
    const role = manager.roleForSender(event.sender, event.senderFrame);
    if (role !== 'csharp-inherited' || !winFormsHandlers) throw new Error('الطلب مرفوض.');
    return baseTemplateSchema.parse(winFormsHandlers.getBaseTemplate());
  });

  ipcMain.handle(INTERNAL_WINDOW_STATE_CHANNEL, (event, payload: unknown) => {
    const role = manager.roleForSender(event.sender, event.senderFrame);
    if (!role) throw new Error('الطلب مرفوض.');
    const parsed = internalWindowStateRequestSchema.safeParse(payload);
    if (!parsed.success) throw new Error('طلب حالة النافذة غير صالح.');
    const state = manager.getWindowStateForSender(event.sender.id);
    if (!state) throw new Error('النافذة مش متاحة.');
    return state;
  });
};
