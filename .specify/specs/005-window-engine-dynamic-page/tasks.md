# قائمة المهام: 005 — محرك النوافذ (`WindowManager`)، سجل الأدوات (`PLAYGROUND_REGISTRY`)، والقالب الموحد (`DynamicWindowPage`)

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: السياسات وسجل الأدوات (`T-ZOD`)

- [x] **`T501`** — تعريف مصفوفة `AllowedUI`، سياسات النسخ وحساب الـ `slot` لكل مفتاح في `electron/window-policies.ts`.
  - **الملفات:** `electron/window-policies.ts`
  - **تغطّي:** `FR-001`, `Q-005-01`
- [x] **`T502`** `[P]` — بناء `PLAYGROUND_REGISTRY` ومخططات التحقق `T-ZOD` لكل الأدوات والأوامر المسموحة للأدوار في `src/shared/playground-registry.ts` وربطها بـ `ipc-guard.ts`.
  - **الملفات:** `src/shared/playground-registry.ts`, `src/shared/ipc.schemas.ts`, `electron/ipc-guard.ts`
  - **تغطّي:** `FR-006`, `NFR-002`, `EC-003`, `AC-005-02`

---

## المرحلة ب: محرك `WindowManager`

- [x] **`T503`** `[D: T501, T502]` — تنفيذ `WindowManager` الكامل: `reserve -> loadFile -> active -> closed`، معالجة الطلبات المتزامنة، شرط الهوية `byKey.get(slot) === id`، دالة `disposeFor(id)`، وتنظيف فشل التحميل.
  - **الملفات:** `electron/window-manager.ts`
  - **تغطّي:** `FR-001`, `FR-002`, `FR-003`, `EC-001`, `EC-002`, `AC-005-01`
- [x] **`T504`** `[D: T503]` — ربط قناتي `window:open` و`window:control` بمحرك `WindowManager` مع التأكد من إرجاع نتائج الحالة المرصودة فعليًا للـ `event-logger.ts`.
  - **الملفات:** `electron/main.ts`, `electron/ipc-guard.ts`, `electron/window-manager.ts`
  - **تغطّي:** `FR-007`, `EC-003`

---

## المرحلة ج: التوجيه والقالب الموحد `DynamicWindowPage`

- [x] **`T505`** `[D: T503]` — ضبط `HashRouter` في `src/renderer/App.tsx` لتمييز `/` و`#/window/:key`، وبناء شاشة رفض المفتاح المجهول `UnknownWindowView` برسالة عربية وزر رجوع.
  - **الملفات:** `src/renderer/App.tsx`, `src/renderer/pages/UnknownWindowView.tsx`
  - **تغطّي:** `FR-004`, `FR-005`, `AC-005-04`
- [x] **`T506`** `[D: T502, T505]` — بناء `DynamicWindowPage.tsx` بالأجزاء الأربعة الإلزامية (التعريف والشارة، الاستخدام الواقعي، حاوية التجربة الحية من `PLAYGROUND_REGISTRY`، ومقارنة الشيفرة `CodeCompare.tsx` المعزولة بـ `.ltr-isolate`).
  - **الملفات:** `src/renderer/pages/DynamicWindowPage.tsx`, `src/renderer/components/CodeCompare.tsx`
  - **تغطّي:** `FR-006`, `NFR-001`, `AC-005-03`, `DS-13`

---

## المرحلة د: اختبارات المحرك و`T-ZOD`

- [x] **`T507`** `[D: T504, T506]` — كتابة اختبارات الوحدة والتكامل لـ `WindowManager` و`T-ZOD` ورفض المفتاح المجهول والأوامر غير المسموحة (`I2`)، وتشغيل `audit:css` وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/window-manager.test.ts`, `tests/unit/playground-registry.test.ts`, `.specify/specs/005-window-engine-dynamic-page/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-07`, `QG-10`, `AC-005-01`–`AC-005-04`
