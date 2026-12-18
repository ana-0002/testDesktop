# خطة التنفيذ التقنية: 005 — محرك النوافذ (`WindowManager`)، سجل الأدوات (`PLAYGROUND_REGISTRY`)، والقالب الموحد (`DynamicWindowPage`)

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `005-window-engine-dynamic-page`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Shared** | سجل `PLAYGROUND_REGISTRY` التعريفي + مخططات Zod (`T-ZOD`) للأدوات والأوامر المسموحة لكل مفتاح | `src/shared/playground-registry.ts`, `src/shared/ipc.schemas.ts` |
| **Main** | `WindowManager` المركزي، مصفوفة `AllowedUI`، آلة حالات دورة الحياة، و`disposeFor` | `electron/window-manager.ts`, `electron/window-policies.ts`, `electron/ipc-guard.ts` |
| **Renderer** | `HashRouter`، صفحة `DynamicWindowPage` بالأجزاء الأربعة، ومعالج المفتاح المجهول | `src/renderer/App.tsx`, `src/renderer/pages/DynamicWindowPage.tsx`, `src/renderer/components/CodeCompare.tsx`, `UnknownWindowView.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **التجميد المركزي للإنشاء (`S-01`):** دالة `createLab(key, ui)` جوه `electron/window-manager.ts` هي المكان الوحيد المسموح له باستدعاء `new BrowserWindow`, وتدمج دائمًا `prefs` المقفولة (`contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true`) بعد أي خصائص شكلية من `AllowedUI` عشان ما تتغطاش أبدًا.
2. **فصل التوجيه عن الصلاحية:** `HashRouter` يقرأ `#/window/:key` لاختيار واجهة العرض فقط، أما صلاحية أوامر `window:control` فتُربط في `Main` بـ `webContents.id` / `BrowserWindow.id` وقت الإنشاء.
3. **التوسع المستقبلي (`SKILL.md` §8):** أي نافذة جديدة تُضاف في `003` (`windows-catalog.ts`) لازم تُسجل أداتها في `PLAYGROUND_REGISTRY` هنا وتعدي فحص `T-ZOD`.

---

## 3. العقود والكيانات المرتبطة

- عقد سجل الأدوات والتحقق (`PLAYGROUND_REGISTRY` & `T-ZOD`): [`contracts/playground-registry.contract.md`](./contracts/playground-registry.contract.md)
- نموذج دورة حياة النافذة: [`data-model.md`](./data-model.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. تعريف `AllowedUI` وسياسات التفرد (`window-policies.ts`) ودورة حياة `WindowManager` (`reserve -> loadFile -> active -> closed`).
2. تعريف `PLAYGROUND_REGISTRY` وربط مخططات Zod (`T-ZOD`) بمصادق `ipc-guard.ts` لفحص الدور والمفتاح والأمر.
3. بناء `HashRouter` في `Renderer` مع فحص رفض المفتاح المجهول.
4. بناء `DynamicWindowPage` بالأجزاء الأربعة ومكون `CodeCompare` (عمودين ثابتين + `.ltr-isolate`).
5. **محظورات:** ممنوع تمرير خيارات نافذة من `Renderer`؛ ممنوع حذف مرجع نافذة في حدث `close` (يُحذف فقط في `closed` أو فشل الإنشاء/التحميل).

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار آلة دورة الحياة في `WindowManager` (تزامن الطلبات، إلغاء `close`، فشل `loadFile`، تحرير `disposeFor`، تطابق `byKey.get(slot) === id`) واختبار `T-ZOD` لكل مدخلات `PLAYGROUND_REGISTRY`.
- **تكامل (`Integration`):** اختبار رفض مفتاح مجهول، رفض أمر من دور خاطئ (`I2`)، وثبات الصلاحية رغم تغيير الـ hash.
- **البوابات:** `QG-01`–`QG-05`, `QG-06`, `QG-07`, `QG-10`.
