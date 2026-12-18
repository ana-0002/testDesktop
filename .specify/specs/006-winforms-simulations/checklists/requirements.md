# بوابة مراجعة المتطلبات والجودة: 006 — محاكيات نوافذ C# Windows Forms (`W01` – `W05`)

- **المواصفة:** [`../spec.md`](../spec.md)
- **حالة البوابة:** `تنفيذ محلي متحقق جزئيًا؛ فحص Console والقبول الفعلي لسه مفتوح`
- **رقم البنية / النسخة المختبرة:** `Node 16.17.1؛ بناء إنتاجي محلي، Electron 22.3.27`

---

## 1. فحص اكتمال المتطلبات

- [x] كل المحاكيات الخمسة (`W01`–`W05`) محددة بصيغة EARS وليها معايير قبول (`AC-006-01`–`AC-006-05`).
- [x] معادلات `layout.ts` لـ `W03` موثقة بقيم قابلة لإعادة الاختبار.

---

## 2. بوابات الجودة المنطبقة (`QG`)

| البوابة | النتيجة | الدليل / مسار السجل | ملاحظات |
| :--- | :--- | :--- | :--- |
| `QG-01`–`QG-05` (فحوصات CSS) | `[x] نجح محليًا` | `npm run audit:units/colors/physical/cascade/css` + `npm run build` | الخمس فحوصات نجحت على 7 ملفات CSS؛ ده مش تأهيل منصات |
| `QG-06` (`T-ZOD` وحدود IPC) | `[x] نجح محليًا` | `tests/unit/playground-registry.test.ts` + `tests/unit/window-manager.test.ts` | أمثلة كل أداة اتتحققت حسب الدور، واترفضت أوامر مخالفة في اختبارات الوحدة |
| `QG-07` (التفاعل والفوكس والحوارات) | `[~] تحقق جزئي` | `tests/unit/winforms-simulations.test.tsx` + `tests/unit/mdi-layout.test.ts` | اختبار كيبورد ومكونات ومحرك هندسة؛ الحجب الفعلي وسحب النافذة الأصلية لسه محتاجين تشغيل Electron |
| `QG-10` (صفر أخطاء Console) | `[ ] لم يُفحص` | `—` | — |

---

## 3. معايير القبول (`AC-006-YY`)

| المعيار | الحالة | طريقة التحقق | الدليل الفعلي |
| :--- | :--- | :--- | :--- |
| `AC-006-01` (`W01`) | `[~] تحقق جزئي` | `tests/unit/window-manager.test.ts` + `tests/unit/winforms-simulations.test.tsx` | النسخ المستقلة وإرسال النص اتغطّوا محليًا؛ تسلسل الإغلاق وإعادة الفتح مع سجل `W01:<id>` لسه محتاج تشغيل فعلي |
| `AC-006-02` (`W02`) | `[~] تحقق جزئي` | `tests/unit/winforms-handlers.test.ts` + `tests/unit/window-manager.test.ts` + `tests/unit/winforms-simulations.test.tsx` | الخيارات والنتائج و`Cancel` الافتراضي اتغطّوا؛ حجب إدخال الأم في Electron لسه محتاج تحقق فعلي |
| `AC-006-03` (`W03`) | `[x] اختبار وحدة ومحاكاة` | `tests/unit/mdi-layout.test.ts` + `tests/unit/winforms-simulations.test.tsx` | اتغطت `fit` و`Cascade` و`Tile` وباقي القسمة والسحب وتغيير الحجم والتصغير والاستعادة والإغلاق الكلي |
| `AC-006-04` (`W04`) | `[~] تحقق جزئي` | `tests/unit/winforms-handlers.test.ts` + `tests/unit/window-manager.test.ts` + `tests/unit/winforms-simulations.test.tsx` | اتغطى بث القالب لنسختين وحفظ المحتوى وقراءة القالب الحالي؛ سيناريو النوافذ الثلاث على Electron لسه مفتوح |
| `AC-006-05` (`W05`) | `[~] تحقق جزئي` | `tests/unit/window-manager.test.ts` + `tests/unit/winforms-simulations.test.tsx` + تدقيقات CSS | الإعدادات والمدى و`2.75rem` وعقد السحب اتغطّوا؛ السحب الفعلي على منصة مدعومة لسه محتاج تحقق |

## 4. نتائج التحقق المحلي

- `npm test -- --run`: نجحت `44` حالة على `12` ملف قبل إضافة تغطية اختبارات `W03` و`W04` الأخيرة؛ التشغيل الحالي المستهدف نجح كمان في 3 ملفات محورية (`21` حالة).
- `npx tsc --noEmit`: نجح باستخدام Node `16.17.1`.
- `npm run build`: نجح، بما فيه فحص الستاك وبناء Renderer وElectron وتدقيق CSS.
- فحوص `audit:units`, `audit:colors`, `audit:physical`, `audit:cascade`, و`audit:css`: كلها نجحت على 7 ملفات CSS.
- `QG-10` وفحوص القبول اليدوية على Electron لسه مفتوحة؛ نتائج الوحدة مش بديل عنها.
