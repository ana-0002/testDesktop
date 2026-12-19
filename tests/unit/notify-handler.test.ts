import { describe, expect, it, vi } from 'vitest';
import { NotifyHandler, type NativeNotification } from '../../electron/notify-handler';
import { noticeSchema } from '../../src/shared/ipc.schemas';

const makeLogger = () => {
  const entries: Array<{ source: string; type: string; text: string; reqId: string }> = [];
  return {
    entries,
    log: vi.fn((source: string, type: string, text: string, reqId: string) => {
      entries.push({ source, type, text, reqId });
    }),
  };
};

const makeNotification = () => {
  const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const notification = {
    on: (event: string, listener: (...args: unknown[]) => void) => {
      const eventListeners = listeners.get(event) ?? [];
      eventListeners.push(listener);
      listeners.set(event, eventListeners);
      return notification;
    },
    show: vi.fn(),
  } as unknown as NativeNotification;
  return {
    notification,
    emit: (event: string, ...args: unknown[]) => listeners.get(event)?.forEach((listener) => listener(...args)),
  };
};

describe('معالج إشعارات النظام', () => {
  it('بيحصر iconKey في الأيقونات المحلية المعتمدة', () => {
    expect(noticeSchema.safeParse({ title: 'عنوان', body: 'نص', iconKey: 'info' }).success).toBe(true);
    expect(noticeSchema.safeParse({ title: 'عنوان', body: 'نص', iconKey: '../../secret' }).success).toBe(false);
  });

  it('بيجهز معرف Windows بس على Windows', () => {
    const logger = makeLogger();
    const setAppUserModelId = vi.fn();
    const createNotification = vi.fn();
    const windows = new NotifyHandler({
      platform: 'win32', isSupported: () => true, capabilityAvailable: () => true,
      setAppUserModelId, createNotification, getIconPath: (key) => `/app/assets/icons/${key}.png`, log: logger.log,
    });
    const linux = new NotifyHandler({
      platform: 'linux', isSupported: () => true, capabilityAvailable: () => true,
      setAppUserModelId, createNotification, getIconPath: (key) => `/app/assets/icons/${key}.png`, log: logger.log,
    });

    windows.initialize();
    linux.initialize();
    expect(setAppUserModelId).toHaveBeenCalledOnce();
    expect(setAppUserModelId).toHaveBeenCalledWith('org.windowlab.desktop');
  });

  it('بيرفض الإشعار لما دعم Electron أو قدرة المنصة مش متاحة', () => {
    const logger = makeLogger();
    const createNotification = vi.fn();
    const handler = new NotifyHandler({
      platform: 'linux', isSupported: () => true, capabilityAvailable: () => false,
      setAppUserModelId: vi.fn(), createNotification, getIconPath: (key) => `/icons/${key}.png`, log: logger.log,
    });

    const result = handler.notify({ title: 'عنوان', body: 'نص', iconKey: 'alert' }, 'notify-os');

    expect(result.status).toBe('unsupported');
    expect(createNotification).not.toHaveBeenCalled();
    expect(handler.activeNotificationCount).toBe(0);
    expect(logger.entries[0].type).toBe('notify.os.unsupported');
    expect(logger.entries[0].reqId).toBe(result.notificationId);
  });

  it('بيحتفظ بالمرجع ويربط الظهور والضغط والإغلاق الفعليين بمعرف واحد', () => {
    const logger = makeLogger();
    const fake = makeNotification();
    const createNotification = vi.fn(() => fake.notification);
    const getIconPath = vi.fn((key: 'lab' | 'info' | 'alert') => `/app/assets/icons/${key}.png`);
    const handler = new NotifyHandler({
      platform: 'darwin', isSupported: () => true, capabilityAvailable: () => true,
      setAppUserModelId: vi.fn(), createNotification, getIconPath, log: logger.log,
    });

    const result = handler.notify({ title: 'عنوان', body: 'نص التنبيه', iconKey: 'info' }, 'notify-os');
    fake.emit('show');
    fake.emit('click');
    expect(handler.activeNotificationCount).toBe(1);
    fake.emit('close');

    expect(result.status).toBe('requested');
    expect(fake.notification.show).toHaveBeenCalledOnce();
    expect(getIconPath).toHaveBeenCalledWith('info');
    expect(createNotification).toHaveBeenCalledWith(expect.objectContaining({
      title: 'عنوان', body: 'نص التنبيه', icon: '/app/assets/icons/info.png',
    }));
    expect(handler.activeNotificationCount).toBe(0);
    expect(logger.entries.map(({ type }) => type)).toEqual([
      'notify.os.requested', 'notify.os.show', 'notify.os.click', 'notify.os.close',
    ]);
    expect(logger.entries.every(({ reqId }) => reqId === result.notificationId)).toBe(true);
  });

  it('بينضف مرجع الإشعار لو النظام أعلن فشل العرض', () => {
    const logger = makeLogger();
    const fake = makeNotification();
    const handler = new NotifyHandler({
      platform: 'win32', isSupported: () => true, capabilityAvailable: () => true,
      setAppUserModelId: vi.fn(), createNotification: () => fake.notification,
      getIconPath: (key) => `/icons/${key}.png`, log: logger.log,
    });

    handler.notify({ title: 'عنوان', body: 'نص', iconKey: 'lab' }, 'notify-os');
    expect(handler.activeNotificationCount).toBe(1);
    fake.emit('failed', undefined, 'فشل النظام');
    expect(handler.activeNotificationCount).toBe(0);
    expect(logger.entries[logger.entries.length - 1]?.type).toBe('notify.os.failed');
  });
});
