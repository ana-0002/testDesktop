# خطة التنفيذ التقنية: 006 — محاكيات نوافذ C# Windows Forms (`W01` – `W05`)

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `006-winforms-simulations`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Shared** | تسجيل أدوات `W01`–`W05` في `PLAYGROUND_REGISTRY` والتحقق بـ `T-ZOD` | `src/shared/playground-registry.ts`, `src/shared/ipc.schemas.ts` |
| **Main** | تطبيق سياسات `W01`–`W05` في `WindowManager` (تعدد `W01`, حجب `W02`, بث قالب `W04`, إعداد شفافية `W05`) | `electron/window-manager.ts`, `electron/winforms-handlers.ts` |
| **Renderer** | أدوات التفاعل الخمس، محرك هندسة `MDI` (`layout.ts`), ومكون `BaseForm` الموروث | `src/renderer/playgrounds/winforms/W01Standard.tsx`, `W02Modal.tsx`, `W03MdiContainer.tsx`, `layout.ts`, `W04Inherited.tsx`, `W05Shaped.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **هندسة `W03` بدون CSS فيزيائي (`C-03`, `C-05`):** `layout.ts` دالة نقية (`fit`, `cascade`, `tileHorizontal`) تعمل بأرقام DIP مجردة، وتطبيق المستطيل في JSX يستخدم متغيرات CSS أو `style={{ transform: 'translate3d(...)', inlineSize: '...rem', blockSize: '...rem' }}` بحيث لا تظهر أي خاصية `left`/`right`/`width`/`height` أو `px` في CSS المكتوب أو المجمّع.
2. **نصف قطر الحواف في `W05` (`C-03`):** منزلق الواجهة يرسل درجة التشكيل الرقمية `0..44` لـ `console:log` (لمطابقة سجل `shape.radius` المرجعي في PDF) بينما يطبقها في CSS بوحدة `rem` (`value / 16 + 'rem'`)، صفر `px`!
3. **حالة `W04` المشتركة:** `Main` يحتفظ بقالب `BaseForm` الحالي (`classic` / `modern-base`) ويبث التحديث لكل نوافذ `W04` المفتوحة عند تغييره، ويمرر القالب الأولي عند فتح أي نسخة جديدة.

---

## 3. الكيانات المرتبطة

- نماذج بيانات المحاكيات: [`data-model.md`](./data-model.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. تنفيذ `W01` و`W02` أولاً للتحقق من تعدد النسخ مقابل الحجب المشروط.
2. بناء `layout.ts` لـ `W03` واختبارها رياضيًا قبل ربط واجهة `W03MdiContainer.tsx`.
3. تنفيذ `W04` (مع بث القالب من `Main`) ثم `W05` (النافذة المشكّلة بلا إطار).
4. **محظورات:** ممنوع `px` أو `left`/`width` في CSS؛ ممنوع تسريب حالة وسطية بين نسختي `W04`.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار `layout.ts` (`fit` بأمثلة `PDF` ص 21 + `cascade` + `tileHorizontal` مع 0 أبناء)، واختبار منع تكرار نتيجة `W02`.
- **تكامل/نظام:** اختبارات `W01`–`W05` من مصفوفة التجارب العشر (`PDF` ص 33) + `npm run audit:*`.
- **البوابات:** `QG-01`–`QG-05`, `QG-06`, `QG-07`, `QG-10`.
