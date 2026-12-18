import { readFileSync } from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

const cssPath = path.resolve(process.cwd(), 'src/renderer/styles/02-tokens-themes.css');
const root = postcss.parse(readFileSync(cssPath, 'utf8'), { from: cssPath });
const styles = ['winforms-classic', 'electron-modern', 'compact-workbench', 'high-clarity'] as const;
const themes = ['light', 'dark'] as const;

const tokensFor = (theme: string, style: string): Record<string, string> => {
  const tokens: Record<string, string> = {};
  root.walkRules((rule) => {
    const matches = rule.selectors?.some((selector) => {
      const current = selector.trim();
      if (current === ':root') return true;
      const matchesStyle = current.includes(`[data-style='${style}']`);
      const matchesTheme = current.includes(`[data-theme='${theme}']`);
      return matchesStyle && (!current.includes('[data-theme=') || matchesTheme);
    });
    if (!matches) return;
    rule.walkDecls(/^--/, (declaration) => {
      tokens[declaration.prop] = declaration.value;
    });
  });
  return tokens;
};

const hslToRgb = (value: string): [number, number, number] => {
  const channels = value.match(/[\d.]+/g)?.map(Number);
  if (!channels || channels.length < 3) throw new Error(`قيمة HSL مش صالحة: ${value}`);
  const [hue, saturationPercent, lightnessPercent] = channels;
  const saturation = saturationPercent / 100;
  const lightness = lightnessPercent / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const section = hue / 60;
  const secondary = chroma * (1 - Math.abs((section % 2) - 1));
  const [red, green, blue] = section < 1 ? [chroma, secondary, 0]
    : section < 2 ? [secondary, chroma, 0]
      : section < 3 ? [0, chroma, secondary]
        : section < 4 ? [0, secondary, chroma]
          : section < 5 ? [secondary, 0, chroma]
            : [chroma, 0, secondary];
  const offset = lightness - chroma / 2;
  return [red, green, blue].map((channel) => channel + offset) as [number, number, number];
};

const luminance = (value: string): number => {
  const [red, green, blue] = hslToRgb(value).map((channel) => {
    const normalized = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return normalized;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrastRatio = (first: string, second: string): number => {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
};

describe('تباين مصفوفة السمات الثماني', () => {
  for (const theme of themes) {
    for (const style of styles) {
      it(`${style} / ${theme} يحقق WCAG AA`, () => {
        const tokens = tokensFor(theme, style);
        const canvas = tokens['--surface-canvas'];
        expect(contrastRatio(tokens['--ink-primary'], canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--ink-secondary'], canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--accent'], tokens['--accent-ink'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--border-interactive'], canvas)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(tokens['--focus-ring'], canvas)).toBeGreaterThanOrEqual(3);
      });
    }
  }
});
