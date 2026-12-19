import { randomUUID } from 'node:crypto';
import type { Notice, WindowRole } from '../src/shared/ipc.types';

export interface NativeNotification {
  on(event: 'show' | 'click' | 'close', listener: () => void): this;
  on(event: 'failed', listener: (event: unknown, error: string) => void): this;
  show(): void;
}

export interface NotifyHandlerDependencies {
  platform: string;
  isSupported: () => boolean;
  capabilityAvailable: () => boolean;
  setAppUserModelId: (id: string) => void;
  createNotification: (options: Electron.NotificationConstructorOptions) => NativeNotification;
  getIconPath: (iconKey: Notice['iconKey']) => string;
  log: (source: string, type: string, text: string, reqId: string) => unknown;
}

export type NotificationRequestResult =
  | { status: 'requested'; notificationId: string }
  | { status: 'unsupported'; notificationId: string };

export class NotifyHandler {
  private readonly active = new Map<string, NativeNotification>();

  public constructor(private readonly dependencies: NotifyHandlerDependencies) {}

  public initialize(): void {
    if (this.dependencies.platform === 'win32') {
      this.dependencies.setAppUserModelId('org.windowlab.desktop');
    }
  }

  public notify(notice: Notice, role: WindowRole): NotificationRequestResult {
    const notificationId = randomUUID();
    const supportedPlatform = ['win32', 'darwin', 'linux'].includes(this.dependencies.platform);
    if (!supportedPlatform || !this.dependencies.isSupported() || !this.dependencies.capabilityAvailable()) {
      this.dependencies.log(role, 'notify.os.unsupported', `الإشعار ${notificationId} مش مدعوم على هدف التشغيل الحالي.`, notificationId);
      return { status: 'unsupported', notificationId };
    }

    try {
      const notification = this.dependencies.createNotification({
        title: notice.title,
        body: notice.body,
        icon: this.dependencies.getIconPath(notice.iconKey),
      });
      this.active.set(notificationId, notification);
      notification.on('show', () => {
        this.dependencies.log(role, 'notify.os.show', `الإشعار ${notificationId} ظهر فعليًا.`, notificationId);
      });
      notification.on('click', () => {
        this.dependencies.log(role, 'notify.os.click', `المستخدم ضغط الإشعار ${notificationId}.`, notificationId);
      });
      notification.on('close', () => {
        this.active.delete(notificationId);
        this.dependencies.log(role, 'notify.os.close', `الإشعار ${notificationId} اتقفل فعليًا.`, notificationId);
      });
      notification.on('failed', () => {
        this.active.delete(notificationId);
        this.dependencies.log(role, 'notify.os.failed', `النظام فشل في عرض الإشعار ${notificationId}.`, notificationId);
      });
      this.dependencies.log(role, 'notify.os.requested', `اتطلب الإشعار ${notificationId} من النظام.`, notificationId);
      notification.show();
      return { status: 'requested', notificationId };
    } catch {
      this.active.delete(notificationId);
      this.dependencies.log(role, 'notify.os.failed', `فشل طلب الإشعار ${notificationId} من النظام.`, notificationId);
      return { status: 'unsupported', notificationId };
    }
  }

  public get activeNotificationCount(): number {
    return this.active.size;
  }
}
