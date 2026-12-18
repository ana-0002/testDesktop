import { describe, expect, it } from 'vitest';
import { WINDOWS_CATALOG } from '../../src/shared/windows-catalog';
import { windowsCatalogSchema } from '../../src/shared/catalog.types';

describe('كتالوج التجارب', () => {
  it('بيحتوي على 10 نوافذ و4 تفاعلات بمعرّفات ومفاتيح فريدة وبيانات كاملة', () => {
    const catalog = windowsCatalogSchema.parse(WINDOWS_CATALOG);
    expect(catalog).toHaveLength(14);
    expect(new Set(catalog.map((entry) => entry.id)).size).toBe(14);
    expect(new Set(catalog.map((entry) => entry.key)).size).toBe(14);
    expect(catalog.filter((entry) => entry.group === 'interactions')).toHaveLength(4);
    expect(catalog.every((entry) => entry.codeComparison.csharp.code && entry.codeComparison.typescript.code)).toBe(true);
  });
});
