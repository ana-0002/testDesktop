# قائمة المهام: 008 — الرسائل، حوارات الملفات، إشعارات النظام، والتنبيهات الداخلية (`D01` – `D04`)

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: معالجات النظام في Main (`D01`, `D02`, `D03`)

- [ ] **`T801`** — تنفيذ معالج `dialog:message` (`D01`) في `electron/dialog-handlers.ts`: دعم الأنواع الأربعة، `buttons: ['Yes', 'No', 'Cancel']`، `cancelId: 2`، وخانة الاختيار مع تسجيل النتيجة الفعلية في `event-logger.ts` بدون حفظ دائم للخانة.
  - **الملفات:** `electron/dialog-handlers.ts`, `electron/main.ts`
  - **تغطّي:** `FR-001`, `Q-008-02`, `AC-008-01`
- [ ] **`T802`** `[P]` — تنفيذ معالج `dialog:file` (`D02`) للأوضاع الأربعة (`open-single`, `open-multi`, `open-dir`, `save`) مع توحيد نتيجة الإلغاء `{ canceled: true, paths: [] }` وربط `#reqId` في السجل ومنع أي كتابة على القرص.
  - **الملفات:** `electron/dialog-handlers.ts`
  - **تغطّي:** `FR-002`, `EC-001`, `Q-008-01`, `AC-008-02`
- [ ] **`T803`** `[P]` — تنفيذ معالج `notify:os` (`D03`) في `electron/notify-handler.ts`: تطبيق إعدادات Windows الخاصة بـ`app.setAppUserModelId` على Windows فقط، وفحص `Notification.isSupported()` ومتطلبات المنصة الحالية، وإرجاع `unsupported` لما يلزم، وحل `iconKey` محليًا، وحفظ مراجع الإشعارات النشطة ورصد الأحداث الحقيقية بمعرّف الإشعار.
  - **الملفات:** `electron/notify-handler.ts`, `electron/main.ts`, `assets/icons/*`
  - **تغطّي:** `FR-003`, `NFR-001`, `EC-002`, `AC-008-03`

---

## المرحلة ب: واجهات التفاعل الأربعة ومسار الدمج

- [ ] **`T804`** `[D: T801, T802, T803]` — بناء واجهات `D01MessageBox.tsx` و`D02FileDialogs.tsx` و`D03OsNotification.tsx` وربطها بالـ `PLAYGROUND_REGISTRY` و`DynamicWindowPage`.
  - **الملفات:** `src/renderer/playgrounds/interactions/D01MessageBox.tsx`, `D02FileDialogs.tsx`, `D03OsNotification.tsx`, `src/shared/playground-registry.ts`
  - **تغطّي:** `FR-001`, `FR-002`, `FR-003`
- [ ] **`T805`** `[P]` — بناء نظام التنبيهات الداخلية `ToastContainer.tsx` وتجربة `D04Toasts.tsx` (`Loading` ← `Success`/`Error` بنفس المعرّف، أيقونة + نص، `aria-live="polite"`، تنظيف المؤقتات عند `unmount`، وبث حدث تجربة إلى `console:log` بدون `notify:os`) + زر سيناريو الدمج الكامل (`file -> message -> toast -> log`).
  - **الملفات:** `src/renderer/components/ToastContainer.tsx`, `src/renderer/playgrounds/interactions/D04Toasts.tsx`
  - **تغطّي:** `FR-004`, `FR-005`, `NFR-002`, `EC-003`, `AC-008-04`

---

## المرحلة ج: الاختبارات وبوابة القبول

- [ ] **`T806`** `[D: T804, T805]` — كتابة وتشغيل اختبارات الوحدة والتكامل لعقود `D01`–`D04` (الإلغاء، `cancelId`, مراجع الإشعار، تنظيف مؤقتات `Toast`) وفحوصات `audit:css`، مع توثيق دعم الإشعارات على كل هدف نظام/معمارية معتمد، وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/dialog-handlers.test.ts`, `tests/unit/notify-handler.test.ts`, `tests/unit/toast-demo.test.tsx`, `.specify/specs/008-dialogs-notifications-toasts/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-07`, `QG-09`, `QG-10`, `AC-008-01`–`AC-008-04`, `NFR-003`
