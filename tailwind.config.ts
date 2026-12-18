import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/renderer/**/*.{html,tsx}'],
  safelist: ['bg-canvas', 'bg-raised', 'text-ink', 'text-accent'],
  corePlugins: {
    preflight: false,
    width: false,
    height: false,
    minWidth: false,
    maxWidth: false,
    minHeight: false,
    maxHeight: false,
    inset: false,
    margin: false,
    padding: false,
  },
  theme: {
    extend: {
      colors: {
        canvas: 'hsl(var(--surface-canvas) / <alpha-value>)',
        raised: 'hsl(var(--surface-raised) / <alpha-value>)',
        ink: 'hsl(var(--ink-primary) / <alpha-value>)',
        accent: 'hsl(var(--accent) / <alpha-value>)',
      },
      spacing: {
        0: '0',
        1: 'var(--space-1)',
        2: 'var(--space-2)',
        3: 'var(--space-3)',
        4: 'var(--space-4)',
        6: 'var(--space-6)',
        8: 'var(--space-8)',
      },
      borderRadius: {
        full: 'var(--border-radius-full)',
        control: 'var(--radius-control)',
      },
    },
  },
};

export default config;
