import { useTheme } from './theme-provider';

const styleLabels = {
  'winforms-classic': 'كلاسيكي',
  'electron-modern': 'حديث',
  'compact-workbench': 'مكثف',
  'high-clarity': 'وضوح عالي',
} as const;

export const ThemeDock = () => {
  const { theme, style, dir, setTheme, setStyle, setDirection } = useTheme();

  return (
    <div className="theme-dock" role="toolbar" aria-label="إعدادات شكل الواجهة">
      <button
        className="theme-dock__button"
        type="button"
        aria-pressed={theme === 'dark'}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'}
      </button>
      <label>
        <span>النمط</span>
        <select
          value={style}
          aria-label="النمط الهيكلي"
          onChange={(event) => setStyle(event.currentTarget.value as typeof style)}
        >
          {Object.entries(styleLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <button
        className="theme-dock__button"
        type="button"
        aria-pressed={dir === 'ltr'}
        onClick={() => setDirection(dir === 'rtl' ? 'ltr' : 'rtl')}
      >
        الاتجاه <bdi dir="ltr">{dir.toUpperCase()}</bdi>
      </button>
    </div>
  );
};
