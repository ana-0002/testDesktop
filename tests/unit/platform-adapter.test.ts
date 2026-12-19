import { describe, expect, it, vi } from 'vitest';
import { buildEnvironmentReport, classifyDisplaySession } from '../../electron/platform-adapter';
import type { PlatformFacts } from '../../electron/platform-adapter';

vi.mock('electron', () => ({ Notification: { isSupported: vi.fn(() => true) } }));

const facts = (
  platform: string,
  arch: string,
  environment: PlatformFacts['environment'] = {},
): PlatformFacts => ({
  platform,
  arch,
  osRelease: 'بيئة اختبار افتراضية',
  electronVersion: '22.3.27',
  chromiumVersion: '108.0.0.0',
  nodeVersion: '16.17.1',
  environment,
  notifications: 'unavailable',
});

describe('تصنيف PlatformAdapter المنطقي', () => {
  it.each([
    ['WIN-IA32', 'win32', 'ia32', {}, 'not-applicable'],
    ['WIN-X64', 'win32', 'x64', {}, 'not-applicable'],
    ['MACOS-ARM64', 'darwin', 'arm64', {}, 'not-applicable'],
    ['MACOS-X64', 'darwin', 'x64', {}, 'not-applicable'],
    ['LINUX-X11-X64', 'linux', 'x64', { DISPLAY: ':0' }, 'x11'],
    ['LINUX-WAYLAND-X64', 'linux', 'x64', { WAYLAND_DISPLAY: 'wayland-0' }, 'wayland'],
  ] as const)('بيصنف الهدف %s وجلسة العرض من غير ما يعلن تأهيل Realm', (_id, platform, arch, environment, session) => {
    const report = buildEnvironmentReport(facts(platform, arch, environment));

    expect(report.displaySession).toBe(session);
    expect(report.capabilities.realm).toBe('unavailable');
    expect(report.compatible).toBe(false);
    expect(report.incompatibilityReasons[0]).toContain('Realm');
    expect(report.incompatibilityReasons.some((reason) => reason.includes('المعمارية'))).toBe(false);
  });

  it('بيعتبر Wayland هو الأسبق لو المتغيرين موجودين، ويميز Linux بدون جلسة', () => {
    expect(classifyDisplaySession('linux', { WAYLAND_DISPLAY: 'wayland-0', DISPLAY: ':0' })).toBe('wayland');
    const report = buildEnvironmentReport(facts('linux', 'x64'));
    expect(report.displaySession).toBe('unknown');
    expect(report.incompatibilityReasons.some((reason) => reason.includes('جلسة عرض Linux'))).toBe(true);
  });

  it('بيرفض عائلة نظام ومعمارية خارج النطاق المقترح', () => {
    const report = buildEnvironmentReport(facts('freebsd', 'armv7l'));
    expect(report.incompatibilityReasons.some((reason) => reason.includes('نظام التشغيل الحالي'))).toBe(true);
    expect(report.incompatibilityReasons.some((reason) => reason.includes('النظام والمعمارية'))).toBe(true);
  });
});
