import { describe, expect, it } from 'vitest';
import { cascade, fit, tileHorizontal, type MdiChildDoc } from '../../src/renderer/playgrounds/winforms/layout';

const documents: MdiChildDoc[] = [
  { id: 'a', title: 'أ', rect: { x: 18, y: 30, w: 240, h: 140 }, minimized: false, zOrder: 1 },
  { id: 'b', title: 'ب', rect: { x: 54, y: 66, w: 240, h: 140 }, minimized: false, zOrder: 2 },
  { id: 'c', title: 'ج', rect: { x: 12, y: 15, w: 240, h: 140 }, minimized: true, restoreRect: { x: 12, y: 15, w: 240, h: 140 }, zOrder: 3 },
];

describe('هندسة حاوية المستندات', () => {
  it('بتحصر نقطة السحب x=515 وy=-18 عند x=400 وy=0 جوه مساحة الأب', () => {
    expect(fit({ x: 515, y: -18, w: 240, h: 140 }, 640, 360)).toEqual({ x: 400, y: 0, w: 240, h: 140 });
    expect(fit({ x: 50, y: 50, w: 240, h: 140 }, 200, 120)).toEqual({ x: 0, y: 0, w: 200, h: 120 });
  });

  it('بترتب المستندات المفتوحة بالتتابع وبتسيب المصغّر زي ما هو', () => {
    const result = cascade(documents, { width: 640, height: 360 });
    expect(result[0].rect).toEqual({ x: 0, y: 0, w: 240, h: 140 });
    expect(result[1].rect).toEqual({ x: 24, y: 24, w: 240, h: 140 });
    expect(result[2].minimized).toBe(true);
  });

  it('بتقسم الصفوف أفقيا وبتدي آخر صف باقي القسمة', () => {
    const result = tileHorizontal(documents, { width: 641, height: 361 });
    expect(result.reason).toBeUndefined();
    expect(result.documents[0].rect).toEqual({ x: 0, y: 0, w: 641, h: 180 });
    expect(result.documents[1].rect).toEqual({ x: 0, y: 180, w: 641, h: 181 });
    expect(result.documents[2].minimized).toBe(true);
  });

  it('بتوضح سبب رفض الصفوف القصيرة عشان العناوين تفضل مقروءة', () => {
    const result = tileHorizontal(documents.slice(0, 2), { width: 640, height: 70 });
    expect(result.reason).toContain('شريط عنوان المستند');
  });
});
