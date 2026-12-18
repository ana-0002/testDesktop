# قائمة المهام: 010 — تحزيم المنصات وبوابة الإصدار

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: حسم القرارات وإعداد التحزيم

- [ ] **`T1001`** — تأكيد مصفوفة أهداف الإصدار من [`docs/platform-support-matrix.md`](../../../docs/platform-support-matrix.md): إصدارات Windows وmacOS وLinux، المعماريات وتنسيقات الحزم والـrunners، ونتائج X11 وWayland كلٌّ لوحده؛ مع تأكيد Windows `ia32` و`x64` كهدفين إلزاميين. حسم قرارات `C-09` التشغيلية المتبقية وتوقيع المحضر.
  - **الملفات:** `docs/platform-support-matrix.md`, `docs/release/decisions-signoff.md`
  - **تغطّي:** `FR-005`, `Q-010-01`
- [ ] **`T1002`** `[D: T1001]` — إعداد `electron-builder.yml` وسكربت التحزيم المعزول لكل هدف في المصفوفة، مع `extraResources` لـ`worker/task.cjs`، وفحص `@electron/rebuild` لكل نظام/معمارية؛ إضافة إعداد Windows لمطابقة `appId` مع `AppUserModelID`.
  - **الملفات:** `electron-builder.yml`, `scripts/package-target.mjs`, `package.json`
  - **تغطّي:** `FR-001`, `FR-002`, `EC-002`

---

## المرحلة ب: إنتاج حزمتي `ia32` و`x64` واختبار النسخ المثبّتة

- [ ] **`T1003`** `[D: T1001, T1002]` — تشغيل البناء النظيف من ملف القفل (`npm ci`, `tsc`, `audit:*`, بناء الطبقات والعامل)، وإعادة بناء `Realm` لهدف Windows `ia32` وإنتاج الحزمة وبصمة `SHA-256`.
  - **الملفات:** `dist-release/win32/ia32/*`, `docs/release/checksums.txt`
  - **تغطّي:** `FR-001`, `FR-002`, `NFR-001`, `NFR-002`
- [ ] **`T1004`** `[D: T1001, T1002]` — إعادة بناء `Realm` لهدف Windows `x64` وإنتاج الحزمة وبصمة `SHA-256`.
  - **الملفات:** `dist-release/win32/x64/*`, `docs/release/checksums.txt`
  - **تغطّي:** `FR-002`, `NFR-002`, `AC-010-01`
- [ ] **`T1007`** `[D: T1001, T1002]` — بناء حزم macOS وLinux لكل هدف نظام/معمارية معتمد في مصفوفة الدعم، وإعادة بناء `Realm` والإضافات الأصلية لكل هدف، وحفظ البصمات وسجلات البناء؛ مايتعلنش نجاح هدف بناء من غير runner أو جهاز مطابق.
  - **الملفات:** `dist-release/<platform>/<arch>/*`, `docs/release/checksums.txt`, `docs/qa-evidence/build-matrix.md`
  - **تغطّي:** `FR-001`, `FR-002`, `NFR-001`, `NFR-002`, `Q-010-01`
- [ ] **`T1005`** `[D: T1003, T1004, T1007]` — اختبار التثبيت/التشغيل/الإزالة لكل حزمة على هدفها، وفحص الموارد تحت `process.resourcesPath`, `Realm`, `W10`, `D03`, وشريط العنوان أو الـFallback. فحوصات `AppUserModelID` واختصار قائمة ابدأ و`ToastActivatorCLSID` تخص Windows فقط؛ سجّل X11 وWayland منفصلين.
  - **الملفات:** `docs/release/installed-verification-<platform>-<arch>.md` لكل هدف معتمد
  - **تغطّي:** `FR-003`, `FR-004`, `EC-001`, `AC-010-02`, `QG-09`

---

## المرحلة ج: ملف قرار الإصدار

- [ ] **`T1006`** `[D: T1005]` — تجميع وتوقيع «ملف قرار الإصدار» الشامل بنتائج معايير القبول التسعة (`A1`–`A9`) وكل البوابات `QG-01`–`QG-10` لكل هدف معتمد، وإغلاق [`checklists/requirements.md`](./checklists/requirements.md). أي هدف بلا دليل يفضل `not tested` ويمنع إعلان دعم شامل.
  - **الملفات:** `docs/release/release-decision.md`, `.specify/specs/010-cross-platform-packaging-release/checklists/requirements.md`
  - **تغطّي:** `FR-005`, `AC-010-03`, `QG-09`
