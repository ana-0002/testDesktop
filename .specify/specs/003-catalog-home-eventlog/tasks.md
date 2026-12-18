# قائمة المهام: 003 — كتالوج النوافذ، الشاشة الرئيسية، وسجل الأحداث الحي

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: نموذج الكتالوج وبيانات الـ 14 تجربة

- [ ] **`T301`** — تعريف أنواع `CatalogEntry`, `CatalogGroup`, `UniquenessPolicy`, `BadgeKind` وربط `CatalogKey` بـ `ipc.types.ts`.
  - **الملفات:** `src/shared/catalog.types.ts`, `src/shared/ipc.types.ts`
  - **تغطّي:** `FR-001`, `FR-006`
- [ ] **`T302`** `[D: T301]` — كتابة بيانات الـ 5 محاكيات WinForms (`W01`–`W05`) والـ 5 نوافذ Electron (`W06`–`W10`) والـ 4 عائلات تفاعل (`D01`–`D04`) كاملة في `windows-catalog.ts` باللغة العربية المصرية ومقتطفات المقارنة وحدود المحاكاة.
  - **الملفات:** `src/shared/windows-catalog.ts`
  - **تغطّي:** `FR-001`, `FR-006`, `AC-003-01`

---

## المرحلة ب: مسجل الأحداث في Main والشاشة الرئيسية

- [ ] **`T303`** `[P]` `[D: T301]` — بناء `electron/event-logger.ts` لتنسيق وبث `LogEntry` عبر `console:log` مع رقم الربط `#reqId` والطابع الزمني ومعرف المصدر وحظر حفظ المسارات تلقائيًا على القرص.
  - **الملفات:** `electron/event-logger.ts`
  - **تغطّي:** `FR-005`, `NFR-001`
- [ ] **`T304`** `[D: T302]` — بناء شريط التنقل ثلاثي الأقسام (`CatalogTabs`) وشبكة البطاقات (`CatalogCard`) مع دعم الكيبورد، الشارة غير اللونية، وزر «فتح التجربة».
  - **الملفات:** `src/renderer/components/CatalogTabs.tsx`, `src/renderer/components/CatalogCard.tsx`
  - **تغطّي:** `FR-002`, `FR-003`, `NFR-003`
- [ ] **`T305`** `[D: T303, T304]` — بناء لوحة `LiveEventLog` (عرض نصي آمن، اشتراك `window.lab.onConsoleLog` مع `unsubscribe` نظيف، تمرير تلقائي اختياري، وزر مسح محلي) ودمجها مع `HomePage` داخل `WorkbenchLayout`.
  - **الملفات:** `src/renderer/components/LiveEventLog.tsx`, `src/renderer/pages/HomePage.tsx`
  - **تغطّي:** `FR-004`, `FR-005`, `NFR-002`, `EC-002`, `EC-003`, `AC-003-02`, `AC-003-03`

---

## المرحلة ج: اختبارات الكتالوج والسجل

- [ ] **`T306`** `[D: T302, T305]` — كتابة اختبارات الوحدة والمكونات للتحقق من تفرد مفاتيح الكتالوج، ثبات السجل عند تبديل الأقسام (`H1`)، وهروب النصوص في السجل، وتشغيل `audit:css` وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/windows-catalog.test.ts`, `tests/unit/live-event-log.test.tsx`, `.specify/specs/003-catalog-home-eventlog/checklists/requirements.md`
  - **تغطّي:** `EC-001`, `QG-01`–`QG-05`, `QG-07`, `QG-10`, `AC-003-01`–`AC-003-03`
