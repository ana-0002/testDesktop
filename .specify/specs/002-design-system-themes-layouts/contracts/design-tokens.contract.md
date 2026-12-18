# عقد التوكنز ومصفوفة السمات (`002`)

---

## 1. سمات `<html>` الإلزامية (`DS-01`)

```html
<html lang="ar" dir="rtl" data-theme="light" data-style="winforms-classic">
```

- `data-theme`: `'light' | 'dark'`
- `data-style`: `'winforms-classic' | 'electron-modern' | 'compact-workbench' | 'high-clarity'`
- `dir`: `'rtl' | 'ltr'`

---

## 2. ترتيب طبقات CSS الصارم (`DS-08`)

1. `@import './01-library-remap.css';` — إعادة ربط مكتبات الطرف الثالث وتوكنز Tailwind قبل الـ Reset.
2. `@import './02-tokens-themes.css';` — التوكنز الأساسية + مصفوفة السمات الثماني (`4 × 2`) + `--border-radius-full: 624.9375em;` + `@media (prefers-reduced-motion: reduce)`.
3. `@import './03-reset.css';` — Browser Reset مخصص (مع Tailwind Preflight معطّل)، يليه فورًا استعادة `:focus-visible`.
4. `@import './04-autofill.css';` — معالجات الـ autofill محصورة صراحةً بـ `input[readonly][data-autofill-opt-in]`.
5. `@import './05-components.css';` — قواعد HTML5 الأصلية + المكونات + عزل `.ltr-isolate { direction: ltr; text-align: start; unicode-bidi: isolate; }`.

---

## 3. عينة توكنز محوّلة لـ `hsl()` و`em`/`rem` (`C-03`, `C-04`)

| التوكن | قيمة `winforms-classic` (`light`) | قيمة `electron-modern` (`dark`) |
| :--- | :--- | :--- |
| `--surface-canvas` | `hsl(210 17% 94%)` | `hsl(211 56% 17%)` |
| `--ink-primary` | `hsl(210 53% 20%)` | `hsl(216 100% 98%)` |
| `--border-radius-full` | `624.9375em` | `624.9375em` |
| `--dock-target-min` | `2.75em` | `2.75em` |
