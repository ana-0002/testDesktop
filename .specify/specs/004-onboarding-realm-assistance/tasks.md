# قائمة المهام: 004 — شاشات التهيئة الأولية، المساعدة، والتخزين المحلي عبر Realm

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: طبقة Realm وخدمة التهيئة في Main

- [ ] **`T401`** — بناء `electron/realm-store.ts` بالمخططات المعتمدة (`AppPreferences`, `OnboardingProgress`) مع إغلاق نظيف عند `app.on('will-quit')` وتغطية حالة تلف الملف.
  - **الملفات:** `electron/realm-store.ts`, `electron/main.ts`
  - **تغطّي:** `FR-005`, `NFR-001`, `EC-001`, `S-11`
- [ ] **`T402`** `[D: T401]` — بناء `electron/onboarding-service.ts` وDTOs الانتقال في `src/shared/onboarding.types.ts` لمنع تخطي المراحل وتخزين حالة الجلسة في ذاكرة `Main` فقط دون `localStorage`.
  - **الملفات:** `src/shared/onboarding.types.ts`, `electron/onboarding-service.ts`, `electron/ipc-guard.ts`, `src/preload/preload.ts`
  - **تغطّي:** `FR-002`, `FR-005`, `FR-006`, `EC-002`, `S-07`, `S-08`, `S-09`

---

## المرحلة ب: شاشات المسار الخاص والمساعدة

- [ ] **`T403`** `[D: T402]` — بناء شاشات `boot`، `environment-check`، و`failure` جوه `SpecialFlowLayout` مع رسائل توافق واضحة وإعادة الفحص الآمنة.
  - **الملفات:** `src/renderer/pages/onboarding/BootPage.tsx`, `EnvCheckPage.tsx`, `FailurePage.tsx`
  - **تغطّي:** `FR-001`, `FR-003`, `EC-003`, `U-04`
- [ ] **`T404`** `[P]` `[D: T402]` — بناء شاشات `terms`، `login`، و`setup` جوه `SpecialFlowLayout` مع وصول كامل بالكيبورد وربط التفضيلات غير الحساسة بـ `ThemeProvider` و`Realm`.
  - **الملفات:** `src/renderer/pages/onboarding/TermsPage.tsx`, `LoginPage.tsx`, `SetupPage.tsx`
  - **تغطّي:** `FR-002`, `NFR-002`, `U-06`, `U-07`
- [ ] **`T405`** `[D: T403, T404]` — بناء مكون وشاشات `AssistanceLayout` (دليل المختبر، تفاصيل البيئة، وحوارات التأكيد) مع إدارة الفوكس واستعادته عند الإغلاق.
  - **الملفات:** `src/renderer/pages/AssistanceModal.tsx`, `src/renderer/components/ConfirmDialog.tsx`
  - **تغطّي:** `FR-004`, `AC-004-04`, `QG-07`

---

## المرحلة ج: الاختبارات وبوابة القبول

- [ ] **`T406`** `[D: T405]` — اختبار مسار الحالات السبع، خلو `localStorage` من الأسرار، فتح وإغلاق `Realm`، وفحوصات `audit:css` وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/onboarding-service.test.ts`, `tests/unit/realm-store.test.ts`, `.specify/specs/004-onboarding-realm-assistance/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-07`, `QG-09`, `QG-10`, `AC-004-01`–`AC-004-04`
