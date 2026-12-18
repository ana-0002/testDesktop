import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ColorTheme, Direction, StructuralStyle } from '../../shared/ipc.types';

export interface ThemePreferences {
  theme: ColorTheme;
  style: StructuralStyle;
  dir: Direction;
}

interface ThemeContextValue extends ThemePreferences {
  setTheme: (theme: ColorTheme) => void;
  setStyle: (style: StructuralStyle) => void;
  setDirection: (dir: Direction) => void;
}

const preferenceKey = 'desktop-window-lab.preferences.v1';
const styles: StructuralStyle[] = [
  'winforms-classic',
  'electron-modern',
  'compact-workbench',
  'high-clarity',
];

const isPreferences = (value: unknown): value is ThemePreferences => {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (record.theme === 'light' || record.theme === 'dark')
    && styles.includes(record.style as StructuralStyle)
    && (record.dir === 'rtl' || record.dir === 'ltr');
};

const readPreferences = (): ThemePreferences => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null');
    if (isPreferences(saved)) return saved;
  } catch {
    // الرجوع لافتراضات آمنة لو التخزين المحلي مش متاح أو بياناته تالفة.
  }
  return { theme: 'light', style: 'winforms-classic', dir: 'rtl' };
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [preferences, setPreferences] = useState<ThemePreferences>(readPreferences);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = preferences.theme;
    html.dataset.style = preferences.style;
    html.dir = preferences.dir;
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preferences));
    } catch {
      return;
    }
  }, [preferences]);

  const value = useMemo<ThemeContextValue>(() => ({
    ...preferences,
    setTheme: (theme) => setPreferences((current) => ({ ...current, theme })),
    setStyle: (style) => setPreferences((current) => ({ ...current, style })),
    setDirection: (dir) => setPreferences((current) => ({ ...current, dir })),
  }), [preferences]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('ThemeProvider لازم يلف على المكون.');
  return context;
};
