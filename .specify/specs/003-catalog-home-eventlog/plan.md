# خطة التنفيذ التقنية: 003 — كتالوج النوافذ، الشاشة الرئيسية، وسجل الأحداث الحي

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `003-catalog-home-eventlog`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Shared** | تعريف أنواع الكتالوج وكتابة الـ 14 مدخل (`W01`–`W10` و`D01`–`D04`) بمقارنات الكود والأمثلة | `src/shared/catalog.types.ts`, `src/shared/windows-catalog.ts` |
| **Main** | توليد `LogEntry` موحد التوقيت ورقم الربط `#reqId` وإرساله فقط عبر `console:log` | `electron/event-logger.ts` |
| **Renderer** | الشاشة الرئيسية، شريط الأقسام الثلاثة، شبكة البطاقات، ولوحة سجل الأحداث الحي | `src/renderer/pages/HomePage.tsx`, `src/renderer/components/CatalogTabs.tsx`, `CatalogCard.tsx`, `LiveEventLog.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **الشيفرة التعليمية في الكتالوج (`PDF` ص 5 و39):** كل مقتطف `C#` و`TypeScript` يتخزّن مع تحديد طبقة التنفيذ (`WinForms` vs `Main` / `Renderer` / `React` / `utilityProcess`)، ويُعرض جوه حاوية `.ltr-isolate` (`DS-13`).
2. **ثبات السجل (`WorkbenchLayout`):** `LiveEventLog` يتحط جوه اللوحة السفلية القابلة لتغيير الحجم (`react-resizable-panels 2.1.7`) داخل `WorkbenchLayout` عشان يفضل ظاهر أثناء تبديل الأقسام أو استكشاف البطاقات.
3. **اتجاه مصدر السجل:** كل أحداث `console:log` بتوصل من `Main` فقط (`event-logger.ts`)؛ العارض ما يكتبش في السجل مباشرة من غير مرور بأمر محكوم في `Main` (`PDF` ص 9).

---

## 3. العقود والكيانات المرتبطة

- نموذج بيانات الكتالوج والسجل: [`data-model.md`](./data-model.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. تعريف `catalog.types.ts` والتحقق من تطابق مفاتيحها مع `ipc.types.ts`.
2. تعبئة `windows-catalog.ts` لكل من `W01`–`W10` و`D01`–`D04` مع اختبار الوحدة للتأكد من تفرد المفاتيح واكتمال الحقول.
3. بناء `electron/event-logger.ts` لإصدار `LogEntry` موحد الصيغة.
4. بناء `CatalogTabs`, `CatalogCard`, `LiveEventLog` ودمجهم في `HomePage` داخل `WorkbenchLayout`.
5. **محظورات:** ممنوع وضع HTML خام في سجل الأحداث؛ ممنوع استخدام `px` أو HEX أو خصائص فيزيائية في CSS البطاقات والسجل.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** فحص تفرد مفاتيح `windows-catalog.ts`، اكتمال كل الحقول الإلزامية، وصحة تنسيق `event-logger.ts`.
- **تكامل/واجهة (`Component`):** فحص التنقل بالكيبورد في `CatalogTabs`، ثبات `LiveEventLog`، وهروب النصوص في السجل (`<script>`).
- **البوابات:** `QG-01`–`QG-05`, `QG-07` (`H1`, `H2`), `QG-10`.
