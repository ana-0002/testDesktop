import { Notification } from 'electron';
import { release } from 'node:os';
import type { EnvironmentReport } from '../src/shared/ipc.types';

const getDisplaySession = (): EnvironmentReport['displaySession'] => {
  if (process.platform !== 'linux') return 'not-applicable';
  if (process.env.WAYLAND_DISPLAY) return 'wayland';
  if (process.env.DISPLAY) return 'x11';
  return 'unknown';
};

export const getEnvironmentReport = (): EnvironmentReport => {
  const displaySession = getDisplaySession();
  const reasons = [
    'تأهيل Realm مؤجل؛ قاعدة البيانات غير متاحة في النسخة دي.',
  ];

  if (!['win32', 'darwin', 'linux'].includes(process.platform)) {
    reasons.push('نظام التشغيل الحالي خارج عائلات الأنظمة المحددة للمشروع.');
  }
  if (process.arch !== 'x64' && process.arch !== 'ia32' && process.arch !== 'arm64') {
    reasons.push('معمارية المعالج الحالية مش موجودة في مصفوفة التأهيل.');
  }
  if (process.platform === 'linux' && displaySession === 'unknown') {
    reasons.push('تعذر تحديد جلسة عرض Linux؛ لازم تكون X11 أو Wayland واضحة.');
  }

  let notifications: EnvironmentReport['capabilities']['notifications'] = 'unavailable';
  try {
    notifications = Notification.isSupported() ? 'native' : 'unavailable';
  } catch {
    reasons.push('تعذر التحقق من دعم إشعارات النظام.');
  }

  return {
    platform: process.platform,
    arch: process.arch,
    osRelease: release(),
    electronVersion: process.versions.electron ?? 'unknown',
    chromiumVersion: process.versions.chrome ?? 'unknown',
    nodeVersion: process.versions.node ?? 'unknown',
    displaySession,
    capabilities: {
      notifications,
      transparency: 'unavailable',
      realm: 'unavailable',
    },
    compatible: false,
    incompatibilityReasons: reasons,
  };
};
