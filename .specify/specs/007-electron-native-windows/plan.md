# خطة التنفيذ التقنية: 007 — نوافذ Electron الفعلية والعامل الخلفي (`W06` – `W10`)

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `007-electron-native-windows`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Worker** | سكريبت العامل المستقل في `utilityProcess` (`40` دفعة حسابية) + مسار تجميعه لـ `build-worker/task.cjs` | `electron/worker/task.ts` |
| **Main** | معالجات `W06`–`W09` في `WindowManager`، ومُدير دورة حياة العامل `worker-manager.ts` | `electron/electron-windows-handlers.ts`, `electron/worker-manager.ts`, `electron/window-manager.ts` |
| **Renderer** | مكونات التجارب التفاعلية `W06`–`W10`، وحفظ النص المحلي في `W07` بدون إعادة إنشاء النافذة | `src/renderer/playgrounds/electron/W06Native.tsx`, `W07Frameless.tsx`, `W08Linked.tsx`, `W09Overlay.tsx`, `W10Worker.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **مسار ملف العامل في التطوير والإنتاج:** في التطوير يشير `worker-manager.ts` إلى ناتج بناء `task.cjs` المحلي، وفي الإنتاج (المحزّم) يشير إلى `path.join(process.resourcesPath, 'worker/task.cjs')` كما هو مقرر في `PDF` ص 31 (`010`).
2. **تقييد عتامة `W09` (`T-ZOD`):** قبول قيم `opacity` بين `0.15` و`1.0` (أو `[0, 1]` بالتحقق في Zod مع حماية بصرية في الواجهة عشان النافذة ما تختفيش كليًا بلا إمكانية تحكم).
3. **تمرير النقرات على Windows (`W09`):** استدعاء `w.setIgnoreMouseEvents(true, { forward: true })` وتخزين المؤقت جوه `disposers` الخاص بالنافذة في `WindowManager`.
4. **متابعة الابنة `W08`:** حساب الإزاحة الابتدائية `dx = childBounds.x - parentBounds.x`, `dy = childBounds.y - parentBounds.y` عند الربط وعند `reset`, وتحديث موقع الابنة عند `parent.on('move')` مع إزالة المستمع فورًا عند `detach` أو `closed`.

---

## 3. العقود والكيانات المرتبطة

- عقد العامل الخلفي وحساب الدفعات: [`contracts/worker.contract.md`](./contracts/worker.contract.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. تنفيذ `W06` و`W07` (التثبيت وتبديل الشريط المخصص).
2. تنفيذ `W08` (تتبع الحركة النسبي وفك الارتباط) و`W09` (الشفافية ومهلة الـ 5 ثوانٍ).
3. بناء `electron/worker/task.ts` وتجميعه إلى `.cjs`، ثم بناء `worker-manager.ts` وربطه بـ `W10Worker.tsx`.
4. **محظورات:** ممنوع تشغيل الحساب الثقيل في `Main` أو `Renderer`؛ ممنوع استخدام `setInterval` وهمي بدل دفعات العامل الحقيقية.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار آلة حالة `worker-manager.ts` (عدم التكرار، حساب `Math.floor(100 * done / total)` غير متناقص، الخروج المبكر، تجاهل الرسائل المتأخرة)، واختبار مؤقت `W09` بساعة اصطناعية (`4999ms` vs `5000ms`), واختبار حساب الإزاحة في `W08`.
- **تكامل/نظام:** اختبار `W06`–`W10` على Windows حسب مصفوفة `PDF` ص 33.
- **البوابات:** `QG-01`–`QG-07`, `QG-10`.
