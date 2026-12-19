# قائمة المهام: 002 — نظام التصميم، مصفوفة السمات، القوالب الثلاثة، وإتاحة الوصول

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: سكربتات التدقيق وضبط Tailwind

- [x] **`T201`** — بناء سكربتات التدقيق الآلي الخمسة (`audit:units`, `audit:colors`, `audit:physical`, `audit:cascade`, `audit:css`) باستخدام AST/PostCSS لفحص كل ملفات CSS المكتوبة والمخرج المُجمّع، وإضافتها لـ `package.json`.
  - **الملفات:** `scripts/audit-css.mjs`, `package.json`
  - **تغطّي:** `FR-007`, `QG-01`, `QG-02`, `QG-03`, `QG-04`, `QG-05`
- [x] **`T202`** `[D: T201]` — ضبط `tailwind.config.ts` بتعطيل `preflight` وتعطيل/استبدال الخصائص الفيزيائية بخصائص منطقية وإعادة ربط التوكنز بـ `hsl(var(...))` و`em`/`rem`.
  - **الملفات:** `tailwind.config.ts`, `postcss.config.cjs`
  - **تغطّي:** `FR-002`, `FR-003`, `DS-09`

---

## المرحلة ب: طبقات CSS الخمس ومصفوفة السمات (4 × 2)

- [x] **`T203`** `[D: T202]` — كتابة ملفات طبقات CSS الخمس بالترتيب الصارم (`01-library-remap.css` حتى `05-components.css`) شاملة `--border-radius-full: 624.9375em`، استعادة `:focus-visible` بعد الـ Reset، تقييد autofill بـ `[data-autofill-opt-in]`, تنسيق عناصر HTML5 الأصلية، وعزل الكود `.ltr-isolate`.
  - **الملفات:** `src/renderer/styles/01-library-remap.css`, `02-tokens-themes.css`, `03-reset.css`, `04-autofill.css`, `05-components.css`, `src/renderer/styles/index.css`
  - **تغطّي:** `FR-001`, `FR-002`, `FR-003`, `FR-006`, `DS-01`–`DS-13`, `NFR-003`
- [x] **`T204`** `[D: T203]` — التحقق من تباين WCAG AA عبر كل التركيبات الثماني (`4 × 2`) وضبط أي درجة `hsl()` غير مطابقة حتى تحقق النسب المطلوبة.
  - **الملفات:** `src/renderer/styles/02-tokens-themes.css`, `tests/unit/contrast-matrix.test.ts`
  - **تغطّي:** `NFR-001`, `U-09`

---

## المرحلة ج: محرك السمات، ThemeDock، القوالب الثلاثة، ومكونات shadcn/ui

- [x] **`T205`** `[D: T203]` — بناء `ThemeProvider` (ضبط `data-theme`, `data-style`, `dir` على `<html>` وحفظ التفضيلات غير الحساسة فقط) و`ThemeDock` في الزاوية المنطقية السفلية-النهائية (`2.75em` هدف تفاعلي، `role="toolbar"`, كيبورد، `aria-pressed`).
  - **الملفات:** `src/renderer/theme/theme-provider.tsx`, `src/renderer/theme/theme-dock.tsx`
  - **تغطّي:** `FR-001`, `FR-005`, `U-05`, `U-06`, `U-07`
- [x] **`T206`** `[P]` `[D: T203]` — تكييف مكونات `shadcn/ui` الأساسية (Button, Card, Badge, Tabs, Dialog, Switch, Slider, ScrollArea) باستخدام التوكنز والخصائص المنطقية فقط وبدون ألوان فقط للحالة.
  - **الملفات:** `src/renderer/components/ui/*`
  - **تغطّي:** `DS-02`, `DS-05`, `NFR-002`, `U-10`
- [x] **`T207`** `[D: T205, T206]` — بناء القوالب الثلاثة: `SpecialFlowLayout`، `WorkbenchLayout` (شريط عنوان مخصص يستخدم WCO لما يكون متاحًا على الهدف الحالي والـFallback في غير كده، زر تبديل الشريط الجانبي، منطقة المحتوى مع `react-resizable-panels 2.1.7`، وشريط الحالة السفلي)، و`AssistanceLayout`، مع ربط الاختيار بنتيجة `PlatformAdapter`.
  - **الملفات:** `src/renderer/layouts/SpecialFlowLayout.tsx`, `WorkbenchLayout.tsx`, `AssistanceLayout.tsx`, `electron/window-manager.ts`
  - **تغطّي:** `FR-004`, `EC-001`, `U-02`, `U-03`, `QG-08`
- [x] **`T208`** `[D: T204, T207]` — تشغيل Vite build + كل فحوصات `npm run audit:*` واختبارات الكيبورد/الفوكس/WCAG AA وتسجيل الدليل في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `.specify/specs/002-design-system-themes-layouts/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-05`, `QG-07`, `QG-08`, `AC-002-01`–`AC-002-05`
