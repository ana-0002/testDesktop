import { Notification } from 'electron';
import { release } from 'node:os';
import type { EnvironmentReport } from '../src/shared/ipc.types';

export const classifyDisplaySession = (
  platform: string,
  environment: Partial<Pick<NodeJS.ProcessEnv, 'WAYLAND_DISPLAY' | 'DISPLAY'>>,
): EnvironmentReport['displaySession'] => {
  if (platform !== 'linux') return 'not-applicable';
  if (environment.WAYLAND_DISPLAY) return 'wayland';
  if (environment.DISPLAY) return 'x11';
  return 'unknown';
};

export interface PlatformFacts {
  platform: string;
  arch: string;
  osRelease: string;
  electronVersion: string;
  chromiumVersion: string;
  nodeVersion: string;
  environment: Partial<Pick<NodeJS.ProcessEnv, 'WAYLAND_DISPLAY' | 'DISPLAY'>>;
  notifications: EnvironmentReport['capabilities']['notifications'];
}

export const buildEnvironmentReport = (facts: PlatformFacts): EnvironmentReport => {
  const displaySession = classifyDisplaySession(facts.platform, facts.environment);
  const reasons = ['تأهيل Realm مؤجل؛ قاعدة البيانات غير متاحة في النسخة دي.'];

  const allowedArchitectures: Record<string, readonly string[]> = {
    win32: ['ia32', 'x64'],
    darwin: ['arm64', 'x64'],
    linux: ['x64'],
  };
  const platformArchitectures = allowedArchitectures[facts.platform];
  if (!platformArchitectures) {
    reasons.push('نظام التشغيل الحالي خارج عائلات الأنظمة المحددة للمشروع.');
  }
  if (!platformArchitectures?.includes(facts.arch)) {
    reasons.push('تركيبة النظام والمعمارية الحالية مش موجودة في مصفوفة التأهيل.');
  }
  if (facts.platform === 'linux' && displaySession === 'unknown') {
    reasons.push('تعذر تحديد جلسة عرض Linux؛ لازم تكون X11 أو Wayland واضحة.');
  }

  return {
    platform: facts.platform,
    arch: facts.arch,
    osRelease: facts.osRelease,
    electronVersion: facts.electronVersion,
    chromiumVersion: facts.chromiumVersion,
    nodeVersion: facts.nodeVersion,
    displaySession,
    capabilities: {
      notifications: facts.notifications,
      transparency: 'unavailable',
      realm: 'unavailable',
    },
    compatible: false,
    incompatibilityReasons: reasons,
  };
};

export const getEnvironmentReport = (): EnvironmentReport => {
  let notifications: EnvironmentReport['capabilities']['notifications'] = 'unavailable';
  try {
    notifications = Notification.isSupported() ? 'native' : 'unavailable';
  } catch {
    notifications = 'unavailable';
  }

  return buildEnvironmentReport({
    platform: process.platform,
    arch: process.arch,
    osRelease: release(),
    electronVersion: process.versions.electron ?? 'unknown',
    chromiumVersion: process.versions.chrome ?? 'unknown',
    nodeVersion: process.versions.node ?? 'unknown',
    environment: {
      WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY,
      DISPLAY: process.env.DISPLAY,
    },
    notifications,
  });
};
