# قائمة المهام: 001 — التأسيس، حدود العمليات، الأمان، وعقود IPC

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: الستاك المجمّد وتأهيل البيئة

- [x] **`T101`** — تهيئة المشروع بالنسخ المجمّدة (`Electron 22.3.27`, `Node 16.17.x`, `React 18.2.0`, `Vite 4.5.14` بهدف `chrome108`, `Tailwind 3.4.17`, `TS 5.4.5`, `react-resizable-panels 2.1.7`) وإنشاء سكربت يتحقق من عدم وجود `^`/`~`/`latest` في `package.json`، مع تحديد أهداف Windows وmacOS وLinux الأولية وإصداراتها ومعمارياتها في مصفوفة الدعم؛ فصل X11 وWayland، والإبقاء على Windows `ia32` و`x64` كهدفين إلزاميين. الأهداف في المصفوفة معتمدة للتأهيل الأولي فقط، من غير إعلان دعم قبل إغلاق `T1001`.
  - **الملفات:** `package.json`, `tsconfig.json`, `vite.config.ts`, `scripts/check-frozen-stack.mjs`, `docs/platform-support-matrix.md`
  - **تغطّي:** `FR-001`, `AC-001-01`
- [ ] **`T102`** `[D: T101]` — تأهيل `Realm` و`@electron/rebuild` عمليًا على Electron `22.3.27` وNode `16.17.x` لكل هدف نظام/معمارية في مصفوفة الدعم، وتثبيت النسخ المؤهلة في `package.json` وملف القفل، وتوثيق النتيجة. فشل أي هدف يمنع اعتماده، وفشل Windows `ia32` يتصعّد كمانع إصدار.
  - **الملفات:** `package.json`, `package-lock.json` (أو `pnpm-lock.yaml`), `scripts/qualify-realm.cjs`, `.github/workflows/realm-qualification.yml`, `docs/realm-qualification.md`
  - **تغطّي:** `FR-009`, `EC-001`, `AC-001-04`, `S-11`
- [x] **`T103`** `[P]` `[D: T101]` — كتابة وثيقة المخاطر الأمنية الرسمية لتشغيل Electron `22.3.27` القديم وضوابط التخفيف المطبّقة.
  - **الملفات:** `docs/security-legacy-runtime.md`
  - **تغطّي:** `NFR-002`, `S-12`

---

## المرحلة ب: العقود، حراس الأمان، وجسر Preload

- [x] **`T104`** `[D: T101]` — تعريف عقود قنوات IPC السبع وأنواع `Control`, `FileResult`, `MessageReq`, `Notice`, `TaskEvent`, `LogEntry` وآلة الحالات السبع في الطبقة المشتركة مع مخططات Zod (`T-ZOD`).
  - **الملفات:** `src/shared/ipc.types.ts`, `src/shared/ipc.schemas.ts`, `src/shared/app-state.ts`
  - **تغطّي:** `FR-005`, `FR-006`, `NFR-003`
- [x] **`T105`** `[D: T104]` — تنفيذ سياسات الأمان في `Main`: إعدادات `WebPreferences` المقفولة، توليد/تطبيق CSP الصارم، وحجب `will-navigate` و`setWindowOpenHandler` و`setPermissionRequestHandler`.
  - **الملفات:** `electron/security.ts`, `electron/window-manager.ts`
  - **تغطّي:** `FR-002`, `FR-003`, `FR-004`, `S-01`, `S-02`, `S-03`
- [x] **`T106`** `[D: T104, T105]` — تنفيذ مصادق IPC المركزي في `Main` (فحص `senderFrame`، القائمة البيضاء للقنوات، صلاحية الدور، والتحقق بالـ Zod) وتسجيل المعالجات مرة واحدة بعد جاهزية التطبيق.
  - **الملفات:** `electron/ipc-guard.ts`, `electron/main.ts`
  - **تغطّي:** `FR-002`, `FR-006`, `EC-002`, `S-04`, `S-05`
- [x] **`T107`** `[D: T104]` — بناء `src/preload/preload.ts` بـ `contextBridge.exposeInMainWorld('lab', ...)` متوافق مع `sandbox: true` ومن غير تمرير `ipcRenderer` أو `IpcRendererEvent`.
  - **الملفات:** `src/preload/preload.ts`, `src/shared/window-lab.d.ts`
  - **تغطّي:** `FR-005`, `S-06`, `S-07`

---

## المرحلة ج: محول المنصة، آلة الحالات السبع، وبوابة التحقق

> بطلب مالك المشروع بتاريخ 2026-12-18، `T102` مؤجلة للتأهيل العملي فقط. ينفع استكمال `T108` مع إرجاع `Realm: unavailable` بوضوح؛ مايتثبتش إصدار Realm ومايتحسبش التأجيل تأهيلًا أو إذن إصدار. تفاصيل الاستثناء في [`plan.md`](./plan.md).

- [x] **`T108`** `[D: T106]` — بناء `PlatformAdapter` باستخدام واجهات Node.js/Electron فقط (من غير أوامر نظام) مع فحص المنصة والمعمارية وبيئة عرض Linux، وإرجاع `Realm: unavailable` بوضوح لحد إغلاق `T102`، وإرجاع قدرات مُنمّطة حالتها أصلية/محاكاة/غير متاحة، وتوليد رسائل عدم التوافق العربية.
  - **الملفات:** `electron/platform-adapter.ts`
  - **تغطّي:** `FR-008`, `S-10`, `U-04`
- [x] **`T109`** `[D: T107, T108]` — تنفيذ هيكل آلة الحالات السبع (`boot`, `environment-check`, `terms`, `login`, `setup`, `workbench`, `failure`) والغلاف الأولي لـ `Renderer` + `HashRouter` والتأكد من غياب أي استيراد Node/Electron أو استخدام `localStorage` للأسرار.
  - **الملفات:** `src/renderer/state/app-machine.ts`, `src/renderer/App.tsx`, `src/renderer/main.tsx`
  - **تغطّي:** `FR-007`, `NFR-001`, `EC-003`, `EC-004`, `S-08`, `S-09`, `U-01`
- [ ] **`T110`** `[D: T109]` — كتابة وتشغيل اختبارات الوحدة والتكامل للحدود الأمنية (`I1`, `I2`)، ومصفوفة `PlatformAdapter`، وفحص `Realm` لكل هدف معتمد (ومنها Windows `ia32`/`x64`) وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/ipc-guard.test.ts`, `tests/unit/app-machine.test.ts`, `.specify/specs/001-foundation-shell-security/checklists/requirements.md`
  - **تغطّي:** `QG-06`, `QG-09`, `QG-10`, `AC-001-01`–`AC-001-06`
