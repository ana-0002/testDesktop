import { describe, expect, it } from 'vitest';
import { OnboardingService } from '../../electron/onboarding-service';
import type { EnvironmentReport } from '../../src/shared/ipc.types';

const compatibleEnvironment: EnvironmentReport = {
  platform: 'linux',
  arch: 'x64',
  osRelease: 'Ubuntu 26.04',
  electronVersion: '22.3.27',
  chromiumVersion: '108.0.5359.215',
  nodeVersion: '16.17.1',
  displaySession: 'x11',
  capabilities: { notifications: 'native', transparency: 'native', realm: 'native' },
  compatible: true,
  incompatibilityReasons: [],
};

describe('خدمة التهيئة', () => {
  it('بتمشي في المراحل بالترتيب وبتحفظ اسم العرض في ذاكرة Main بس', async () => {
    const service = new OnboardingService(() => compatibleEnvironment);
    const initial = await service.getAppBootState();
    expect(initial.state).toBe('terms');

    await expect(service.advanceOnboarding({ action: 'complete-setup', learnerAlias: 'سارة' }))
      .rejects.toThrow('الإجراء مش مسموح');
    expect(service.isWorkbenchReady()).toBe(false);

    expect((await service.advanceOnboarding({ action: 'accept-terms' })).state).toBe('login');
    expect((await service.advanceOnboarding({ action: 'continue-login' })).state).toBe('setup');
    const completed = await service.advanceOnboarding({ action: 'complete-setup', learnerAlias: '  سارة  ' });

    expect(completed.state).toBe('workbench');
    expect(completed.onboarding.learnerAlias).toBe('سارة');
    expect(service.isWorkbenchReady()).toBe(true);
    expect(completed.onboarding).not.toHaveProperty('password');
  });

  it('بيروح للفشل عند عدم التوافق وبيسمح بإعادة فحص واحدة من حالة الفشل', async () => {
    let compatible = false;
    const service = new OnboardingService(() => ({
      ...compatibleEnvironment,
      compatible,
      incompatibilityReasons: compatible ? [] : ['Realm غير متاح'],
      capabilities: { ...compatibleEnvironment.capabilities, realm: compatible ? 'native' : 'unavailable' },
    }));

    expect((await service.getAppBootState()).state).toBe('failure');
    await expect(service.advanceOnboarding({ action: 'accept-terms' })).rejects.toThrow('الإجراء مش مسموح');

    compatible = true;
    expect((await service.advanceOnboarding({ action: 'retry-environment' })).state).toBe('terms');
  });
});
