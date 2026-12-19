# بوابة مراجعة المتطلبات والجودة: 007 — نوافذ Electron الفعلية والعامل الخلفي (`W06` – `W10`)

- **المواصفة:** [`../spec.md`](../spec.md)
- **حالة البوابة:** `T707 مكتملة محليًا؛ T708 وفحص Console والقبول الفعلي وتأهيل المنصات مفتوحين`
- **رقم البنية / النسخة المختبرة:** `Node 16.17.1؛ Electron 22.3.27؛ بناء محلي`

---

## 1. فحص اكتمال المتطلبات

- [x] تغطية نوافذ Electron الخمس (`W06`–`W10`) وعقد `utilityProcess` بالكامل.
- [x] مراعاة قيود Electron `22.3.27` واختلاف القدرات بين Windows وmacOS وLinux، مع فصل X11 وWayland (`C-01`, `C-02`).

---

## 2. بوابات الجودة المنطبقة (`QG`)

| البوابة | النتيجة | الدليل / مسار السجل | ملاحظات |
| :--- | :--- | :--- | :--- |
| `QG-01`–`QG-05` (فحوصات CSS) | `[x] نجح محليًا` | `npm run audit:units/colors/physical/cascade/css` + `npm run build` | الفحوصات الخمسة نجحت على 7 ملفات CSS؛ ده مش تأهيل منصات |
| `QG-06` (`T-ZOD` وحدود IPC) | `[x] نجح محليًا` | `tests/unit/playground-registry.test.ts` + `tests/unit/window-manager.test.ts` | الأوامر اتحققت حسب الدور، وحالة النافذة وعقود العامل اتغطوا باختبارات الوحدة |
| `QG-07` (كيبورد `W07` وتفاعلات `W06`–`W10`) | `[~] تحقق جزئي` | `tests/unit/electron-window-demos.test.tsx` + `tests/unit/window-manager.test.ts` + `tests/unit/worker-manager.test.ts` | تبديل النمط والحالة والمؤقت والخروج المبكر متغطّيين محليًا؛ تجربة الكيبورد والقدرات داخل Electron الفعلي لسه مفتوحة |
| `QG-10` (صفر أخطاء Console) | `[~] محاولة محلية جزئية؛ البوابة مش مجتازة` | تشغيل Electron مع CDP على Linux `x64` / `X11` | شاشة الإقلاع بس ظهرت من غير أخطاء Renderer بعد الإصلاح؛ Main سجل أخطاء تهيئة GPU وغياب DRI3، ونوافذ `W06`–`W10` وخروج العامل المبكر لسه ما اتفحصوش |

---

## 3. معايير القبول (`AC-007-YY`)

| المعيار | الحالة | طريقة التحقق | الدليل الفعلي |
| :--- | :--- | :--- | :--- |
| `AC-007-01` (`W06`) | `[~] تحقق محلي جزئي` | `tests/unit/electron-window-demos.test.tsx` + `tests/unit/window-manager.test.ts` | تبديل التثبيت وقراءة الحالة والحجم متغطّيين؛ مفيش تحقق فعلي لنافذة النظام |
| `AC-007-02` (`W07`) | `[~] تحقق محلي جزئي` | `tests/unit/electron-window-demos.test.tsx` | حفظ النص وتبديل النمط متغطّيين؛ السحب والكيبورد الفعليين لسه مفتوحين |
| `AC-007-03` (`W08`) | `[~] تحقق محلي جزئي` | `tests/unit/window-manager.test.ts` + `tests/unit/electron-window-demos.test.tsx` | إزاحة الحركة وإعادة الضبط والفصل متغطّيين بمحاكيات؛ ما اتجربتش على كل منصات الدعم |
| `AC-007-04` (`W09`) | `[~] تحقق محلي جزئي` | `tests/unit/window-manager.test.ts` | المؤقت 5 ثواني والتنظيف متغطّيين؛ المرور الحقيقي للنقرات غير مؤهل على البيئة الحالية |
| `AC-007-05` (`W10`) | `[~] تحقق محلي جزئي` | `tests/unit/worker-manager.test.ts` + `tests/unit/electron-window-demos.test.tsx` | التقدم والخروج المبكر ونافذة الحالة متغطّيين؛ Console الفعلي لسه مفتوح |
| `AC-007-06` (مصفوفة القدرات) | `[ ]` | `tests/e2e/platform-capabilities.spec.ts` + `docs/qa-evidence/platform-capabilities.md` | لسه ما اتشغلتش اختبارات على أهداف النظام والمعمارية وجلسات X11/Wayland المعتمدة |

## 4. نتائج التحقق المحلي

- `npm test -- --run`: نجحت `85` حالة على `22` ملف؛ اختبارات `W08` و`W09` (4999/5000 مللي ثانية) والعامل (40 دفعة وخروج مبكر) اجتازت، والسجل في `tests/unit/window-manager.test.ts` و`tests/unit/worker-manager.test.ts`.
- فحص TypeScript والبناء الإنتاجي نجحوا تحت Node `16.17.1`؛ بناء العامل جهّز `build-worker/task.cjs` و`resources/worker/task.cjs`.
- فحوصات CSS الخمسة نجحت على 7 ملفات، والتقرير في [`docs/qa-evidence/css-audit-report.md`](../../../../docs/qa-evidence/css-audit-report.md).
- شاشة الإقلاع اتشغلت محليًا على Linux `x64` / `X11`؛ `QG-10` غير مجتاز بسبب أخطاء GPU في Main. نوافذ `W06`–`W10`، جلسة Wayland، وباقي أهداف النظام/المعمارية لسه ما اتفحصوش؛ `T707` مكتملة محليًا و`T708` مفتوحة.
