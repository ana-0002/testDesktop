import { describe, expect, it } from 'vitest';
import { CATALOG_KEYS, INTERACTION_KEYS } from '../../src/shared/ipc.types';
import {
  controlSchemaForRole,
  PLAYGROUND_REGISTRY,
  playgroundRegistrySchema,
} from '../../src/shared/playground-registry';

describe('سجل أدوات التجارب والتحقق حسب الدور', () => {
  it('بيسجل كل مفاتيح الكتالوج وبيتحقق من أمثلة الأدوات', () => {
    expect(playgroundRegistrySchema.parse(PLAYGROUND_REGISTRY)).toBeTruthy();
    expect(Object.keys(PLAYGROUND_REGISTRY)).toHaveLength(14);
    for (const key of [...CATALOG_KEYS, ...INTERACTION_KEYS]) {
      const definition = PLAYGROUND_REGISTRY[key];
      expect(definition.key).toBe(key);
      for (const item of definition.tools) {
        expect(controlSchemaForRole(key).safeParse(item.example).success).toBe(true);
      }
    }
  });

  it('بيرفض أمر دور تاني وحمولة خارج المجال', () => {
    expect(controlSchemaForRole('csharp-standard').safeParse({ op: 'result', result: 'OK' }).success).toBe(false);
    expect(controlSchemaForRole('electron-overlay').safeParse({ op: 'opacity', value: 1.5 }).success).toBe(false);
    expect(controlSchemaForRole('home').safeParse({ op: 'pass5s' }).success).toBe(false);
    const toastEvent = { op: 'toast-event', event: 'finish', toastId: 'toast-1', status: 'Success', text: 'اكتملت التجربة.' };
    expect(controlSchemaForRole('toast-inapp').safeParse(toastEvent).success).toBe(true);
    expect(controlSchemaForRole('electron-native').safeParse(toastEvent).success).toBe(false);
  });
});
