# قائمة المهام: 007 — نوافذ Electron الفعلية والعامل الخلفي (`W06` – `W10`)

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: القياسية، بلا إطار، والمرتبطة (`W06`, `W07`, `W08`)

- [ ] **`T701`** — تنفيذ `W06` (النافذة القياسية بإطار النظام): تفعيل التكبير/التصغير/الاستعادة وتبديل `alwaysOnTop` مع قراءة الحالة الفعلية `w.isAlwaysOnTop()` وبثها لـ `console:log`.
  - **الملفات:** `electron/electron-windows-handlers.ts`, `src/renderer/playgrounds/electron/W06Native.tsx`
  - **تغطّي:** `FR-001`, `AC-007-01`
- [ ] **`T702`** `[P]` — تنفيذ `W07` (شريط العنوان المخصّص): `frame: false`، تبديل نمط `Windows`/`macOS` محليًا دون إعادة إنشاء النافذة أو فقدان النص، مع `app-region: drag`/`no-drag` وكيبورد كامل.
  - **الملفات:** `electron/window-policies.ts`, `src/renderer/playgrounds/electron/W07Frameless.tsx`
  - **تغطّي:** `FR-002`, `AC-007-02`
- [ ] **`T703`** `[P]` — تنفيذ `W08` (النافذة الابنة المرتبطة): تتبع حركة الأم على `move` بحفظ `(dx, dy)`، زر «إعادة ضبط الموقع النسبي»، وزر «فك الارتباط» (`setParentWindow(null)` + إزالة المستمع ورابطة الإغلاق).
  - **الملفات:** `electron/electron-windows-handlers.ts`, `src/renderer/playgrounds/electron/W08Linked.tsx`
  - **تغطّي:** `FR-003`, `EC-004`, `AC-007-03`

---

## المرحلة ب: الشفافة والطبقة (`W09`) والعامل الخلفي (`W10`)

- [ ] **`T704`** — تنفيذ `W09` (الطبقة الشفافة فوق سطح المكتب): `transparent: true`، `setOpacity`، وتمرير النقرات `setIgnoreMouseEvents(true, { forward: true })` لمدة `5000ms` بمؤقت وحيد محمي ضد التكرار ومنظَّف عند `closed`.
  - **الملفات:** `electron/electron-windows-handlers.ts`, `src/renderer/playgrounds/electron/W09Overlay.tsx`
  - **تغطّي:** `FR-004`, `EC-001`, `EC-002`, `NFR-002`, `AC-007-04`
- [ ] **`T705`** — بناء سكريبت العامل `electron/worker/task.ts` (`40` دفعة حسابية عبر `process.parentPort`) وإعداد تجميعه إلى `build-worker/task.cjs` متوافق مع التطوير والإنتاج.
  - **الملفات:** `electron/worker/task.ts`, `scripts/build-worker.mjs`, `package.json`
  - **تغطّي:** `FR-005`, `NFR-001`
- [ ] **`T706`** `[D: T705]` — بناء `electron/worker-manager.ts` (`utilityProcess.fork`) وربط قناة `worker:task` وإدارة نافذة `W10` المخفية (`show: false`، إظهار مؤقت `8` ثوانٍ بآخر تقدم محفوظ بدون إعادة الحساب، ومعالجة الفشل والخروج المبكر).
  - **الملفات:** `electron/worker-manager.ts`, `electron/main.ts`, `src/renderer/playgrounds/electron/W10Worker.tsx`
  - **تغطّي:** `FR-005`, `FR-006`, `EC-003`, `Q-007-01`, `AC-007-05`

---

## المرحلة ج: الربط بالمحرك والاختبارات

- [ ] **`T707`** `[D: T701, T702, T703, T704, T706]` — دمج `W06`–`W10` في `DynamicWindowPage` والتحقق من `PLAYGROUND_REGISTRY` و`T-ZOD`، وكتابة اختبارات الوحدة لـ `W08`, `W09` (`4999ms`/`5000ms`), و`worker-manager.ts` (`40` دفعة + انقطاع مبكر) وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `src/renderer/pages/DynamicWindowPage.tsx`, `tests/unit/worker-manager.test.ts`, `tests/unit/overlay-timer.test.ts`, `tests/unit/linked-offset.test.ts`, `.specify/specs/007-electron-native-windows/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-07`, `QG-10`, `AC-007-01`–`AC-007-05`
- [ ] **`T708`** `[D: T707]` — تشغيل اختبارات النظام والقدرات لـ `W06`–`W10` على كل هدف نظام/معمارية معتمد (Windows، macOS، Linux، وX11/Wayland كلٌّ لوحده)، وتسجيل كل قدرة كأصلية أو محاكاة أو غير متاحة مع نتيجة فعلية.
  - **الملفات:** `tests/e2e/platform-capabilities.spec.ts`, `docs/qa-evidence/platform-capabilities.md`, `.specify/specs/007-electron-native-windows/checklists/requirements.md`
  - **تغطّي:** `NFR-003`, `EC-005`, `AC-007-06`, `QG-08`, `QG-09`
