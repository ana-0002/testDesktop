# خطة التنفيذ التقنية: 002 — نظام التصميم، مصفوفة السمات، القوالب الثلاثة، وإتاحة الوصول

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `002-design-system-themes-layouts`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Tailwind / Build** | تعطيل `preflight`، إعادة ربط `theme` لتوكنز `hsl(var(...))` و`em`/`rem` | `tailwind.config.ts`, `postcss.config.cjs` |
| **Styles (Cascade)** | 5 طبقات مرتبة حسب `DS-08` في ملف دخول واحد | `src/renderer/styles/01-library-remap.css`, `02-tokens-themes.css`, `03-reset.css`, `04-autofill.css`, `05-components.css`, `index.css` |
| **Theme Engine** | إدارة `data-theme`, `data-style`, `dir` على `<html>`، قراءة/حفظ التفضيلات غير الحساسة | `src/renderer/theme/theme-provider.tsx`, `src/renderer/theme/theme-dock.tsx` |
| **Layouts & UI** | القوالب الثلاثة، مكونات `shadcn/ui` المكيّفة، دعم WCO + Fallback | `src/renderer/layouts/SpecialFlowLayout.tsx`, `WorkbenchLayout.tsx`, `AssistanceLayout.tsx`, `src/renderer/components/ui/*` |
| **Main (WCO)** | تمرير حالة WCO وإعداد `titleBarOverlay` عند الإنشاء في `WindowManager` للنافذة الرئيسية فقط | `electron/window-manager.ts` |
| **Audit Scripts** | فحوصات آلية للـ CSS المكتوب والمجمّع (`dist/` أو `out/`) | `scripts/audit-css.mjs` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **صفر `px` / صفر HEX / صفر خصائص فيزيائية (`C-03`, `C-04`, `C-05`):**
   - في `tailwind.config.ts`: إعادة تعريف `spacing`, `fontSize`, `borderRadius` بقيم `em`/`rem` (منها `full: 'var(--border-radius-full)'` = `624.9375em`) وإلغاء `px` الافتراضية في Tailwind بحيث أي utility متولد زي `w-full` أو `p-4` لو استُخدم، يخرج بوحدات منطقية أو نتفادى استخدام utilities فيزيائية (`w-*`, `h-*`, `left-*`, `right-*`) تمامًا عبر Tailwind plugin مخصص أو قواعد CSS منطقية (`inline-size`, `block-size`, `inset-inline-*`).
   - الأفضل وأكثر أمانًا لاجتياز `QG-03` و`QG-05`: ضبط `tailwind.config.ts` لتعطيل corePlugins الفيزيائية (`width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `inset`, `padding`, `margin` الفيزيائية لو بتولد `left`/`right`/`width`/`height`) أو توفير utilities منطقية (`is-*`, `bs-*`, `mis-*`, `pis-*`) وفحص المخرج المُجمّع حرفيًا بـ `audit:css`!
2. **عناصر HTML5 الأصلية (`DS-12`):** تنسيق `button`, `input`, `select`, `textarea`, `fieldset`, `dialog`, `progress`, `details` داخل طبقة `05-components.css` عبر التوكنز.
3. **WCO حسب قدرة المنصة (`QG-08`):** تفعيل WCO فقط على الأهداف اللي يثبت دعمها في Electron `22.3.27`، واستخدام `env(titlebar-area-*)` بأمان؛ باقي الأهداف تستخدم شريط العنوان البديل بعناصر تحكم عاملة، وتتسجل النتيجة في مصفوفة المنصات.

---

## 3. العقود والكيانات المرتبطة

- عقد التوكنز ومصفوفة السمات والطبقات: [`contracts/design-tokens.contract.md`](./contracts/design-tokens.contract.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. **أولاً:** كتابة سكربتات التدقيق الخمسة (`audit:units`, `audit:colors`, `audit:physical`, `audit:cascade`, `audit:css`) قبل كتابة المكونات عشان تشتغل كحارس مستمر أثناء البناء.
2. **ثانيًا:** ضبط `tailwind.config.ts` وطبقات CSS الخمس بالترتيب الحرفي لـ `DS-08`.
3. **ثالثًا:** بناء `ThemeProvider` و`ThemeDock` والتحقق من تباين WCAG AA في الـ 8 تركيبات.
4. **رابعًا:** بناء `SpecialFlowLayout`, `WorkbenchLayout`, `AssistanceLayout` ومكونات `shadcn/ui` المكيّفة.
5. **محظورات:** ممنوع وضع `px` حتى في تعليقات قد يلتقطها محلل CSS أو في `0px` (تُكتب `0`)؛ ممنوع أي `HEX` أو `rgb()`؛ ممنوع `alert`/`confirm`/`prompt`.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **فحص آلي (`npm run audit:*`):** تشغيل الخمسة scripts على `src/renderer/styles` والمخرجات المُجمّعة بعد `vite build`.
- **وحدة + وصول (`Unit / A11y`):** فحص حسابات التباين (WCAG AA) في الـ 8 تركيبات، فحص التنقل بالكيبورد على `ThemeDock` و`aria-pressed`، وفحص عزل LTR.
- **نظام:** التحقق من WCO والـFallback على كل نظام وبيئة عرض معتمدة، مع فصل X11 وWayland.
- **البوابات المسجّلة في `checklists/requirements.md`:** `QG-01`, `QG-02`, `QG-03`, `QG-04`, `QG-05`, `QG-07`, `QG-08`.
