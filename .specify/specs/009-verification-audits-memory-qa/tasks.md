# قائمة المهام: 009 — التحقق الشامل، التدقيق الآلي، وبروتوكول تسرب الذاكرة (`L1`)

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: التدقيق الآلي والأمان والوصول

- [ ] **`T901`** — تشغيل وتوثيق سكربتات التدقيق الخمسة (`audit:units`, `audit:colors`, `audit:physical`, `audit:cascade`, `audit:css`) على كامل المشروع والمخرج المُجمّع (`QG-01`–`QG-05`).
  - **الملفات:** `docs/qa-evidence/css-audit-report.md`
  - **تغطّي:** `FR-001`, `AC-009-01`, `QG-01`–`QG-05`
- [ ] **`T902`** `[P]` — تنفيذ اختبارات الحدود الأمنية الكاملة `I1`–`I4` والتأكد من صفر أخطاء Console في كل العوارض و`Main` (`QG-06`, `QG-10`).
  - **الملفات:** `tests/e2e/security-i1-i4.spec.ts`, `docs/qa-evidence/security-i1-i4.md`
  - **تغطّي:** `FR-002`, `EC-002`, `QG-06`, `QG-10`
- [ ] **`T903`** `[P]` — تنفيذ الفحوصات المشتركة `H1`–`H3` واختبار الكيبورد والفوكس والحوارات والعناصر الأصلية (`QG-07`) وفحص WCO والـ fallback على Windows (`QG-08`).
  - **الملفات:** `tests/e2e/accessibility-h1-h3.spec.ts`, `docs/qa-evidence/wco-and-a11y.md`
  - **تغطّي:** `FR-003`, `QG-07`, `QG-08`

---

## المرحلة ب: مصفوفة التجارب وبروتوكول تسرب الذاكرة (`L1`)

- [ ] **`T904`** `[D: T901, T902]` — تنفيذ مصفوفة `W01`–`W10` و`D01`–`D04` وتوثيق النتيجة المتوقعة مقابل الفعلية وأي قيد موثّق منفصلًا عن العيوب.
  - **الملفات:** `tests/e2e/windows-matrix.spec.ts`, `docs/qa-evidence/matrix-results.md`
  - **تغطّي:** `FR-003`, `AC-009-02`
- [ ] **`T905`** `[D: T904]` — تنفيذ بروتوكول `L1` (`5` دورات تمهيدية + `5 × 20 = 100` دورة) على مسارات `W01`, `W02`, `W09`, `W10` مع تسجيل عدادات `WindowManager`, `app.getAppMetrics()`, ومقارنة لقطات الكومة.
  - **الملفات:** `tests/e2e/memory-leak-l1.spec.ts`, `docs/qa-evidence/memory-leak-l1.md`
  - **تغطّي:** `FR-004`, `NFR-001`, `EC-001`, `AC-009-03`

---

## المرحلة ج: مراجعة المحتوى وإغلاق البوابات

- [ ] **`T906`** `[D: T903, T905]` — مراجعة كل الشروحات العربية المصرية وأمثلة البرامج ومقتطفات C#/TypeScript وتنقية الأدلة من الأسماء الخاصة وإغلاق [`checklists/requirements.md`](./checklists/requirements.md) تمهيدًا لـ `010`.
  - **الملفات:** `docs/qa-evidence/content-review.md`, `.specify/specs/009-verification-audits-memory-qa/checklists/requirements.md`
  - **تغطّي:** `FR-005`, `NFR-002`, `Q-009-01`, `AC-009-04`
