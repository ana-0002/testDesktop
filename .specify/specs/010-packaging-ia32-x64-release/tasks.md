# قائمة المهام: 010 — التحزيم المنفصل لـ Windows (`ia32` و`x64`) وبوابة الإصدار

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: حسم القرارات وإعداد التحزيم

- [ ] **`T1001`** — تحضير وتوثيق محضر حسم القرارات المفتوحة (`C-09`: نطاق المنصات المؤكد بـ Windows، تكرار النوافذ، إغلاق الحوار، حفظ الملفات، عمر العامل، السجل وخصوصيته، وحالة Circular Reveal) وتوقيعه من أصحاب القرار.
  - **الملفات:** `docs/release/decisions-signoff.md`
  - **تغطّي:** `FR-005`, `Q-010-01`
- [ ] **`T1002`** — إعداد `electron-builder.yml` وسكربت التحزيم المنفصل `scripts/package-win.mjs` (تطابق `appId` مع `AppUserModelID`، و`extraResources` لـ `worker/task.cjs`، وفحص `@electron/rebuild` لكل معمارية).
  - **الملفات:** `electron-builder.yml`, `scripts/package-win.mjs`, `package.json`
  - **تغطّي:** `FR-001`, `FR-002`, `EC-002`

---

## المرحلة ب: إنتاج حزمتي `ia32` و`x64` واختبار النسخ المثبّتة

- [ ] **`T1003`** `[D: T1001, T1002]` — تشغيل البناء النظيف من ملف القفل (`npm ci`, `tsc`, `audit:*`, بناء الطبقات والعامل)، وإعادة بناء `Realm` لـ `ia32` وإنتاج مثبّت `ia32` وبصمة `SHA-256`.
  - **الملفات:** `dist-release/ia32/*`, `docs/release/checksums.txt`
  - **تغطّي:** `FR-001`, `FR-002`, `NFR-001`, `NFR-002`
- [ ] **`T1004`** `[D: T1001, T1002]` — إعادة بناء `Realm` لـ `x64` وإنتاج مثبّت `x64` وبصمة `SHA-256`.
  - **الملفات:** `dist-release/x64/*`, `docs/release/checksums.txt`
  - **تغطّي:** `FR-002`, `NFR-002`, `AC-010-01`
- [ ] **`T1005`** `[D: T1003, T1004]` — اختبار التثبيت، البدء، وجود الموارد تحت `process.resourcesPath`, `Realm`, `W10`, `WCO`, وإشعارات `D03` (مع اختصار قائمة ابدأ و`ToastActivatorCLSID`) والإزالة النظيفة لكل من مثبّت `ia32` ومثبّت `x64` على Windows.
  - **الملفات:** `docs/release/installed-verification-ia32.md`, `docs/release/installed-verification-x64.md`
  - **تغطّي:** `FR-003`, `FR-004`, `EC-001`, `AC-010-02`, `QG-09`

---

## المرحلة ج: ملف قرار الإصدار

- [ ] **`T1006`** `[D: T1005]` — تجميع وتوقيع «ملف قرار الإصدار» الشامل بالأدلة السبع (`A1`–`A7`) وكل البوابات `QG-01`–`QG-10` وإغلاق [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `docs/release/release-decision.md`, `.specify/specs/010-packaging-ia32-x64-release/checklists/requirements.md`
  - **تغطّي:** `FR-005`, `AC-010-03`, `QG-09`
