# خطة التنفيذ التقنية: 008 — الرسائل، حوارات الملفات، إشعارات النظام، والتنبيهات الداخلية (`D01` – `D04`)

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `008-dialogs-notifications-toasts`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Shared** | عقود `MessageReq`/`MessageResult`, `FileReq`/`FileResult`, `Notice` (`iconKey` فقط), ومخططات Zod | `src/shared/ipc.types.ts`, `src/shared/ipc.schemas.ts` |
| **Main** | معالجات `dialog:message`, `dialog:file`, `notify:os`، حجز مراجع `Notification` النشطة، وضبط `AppUserModelId` | `electron/dialog-handlers.ts`, `electron/notify-handler.ts`, `electron/main.ts` |
| **Renderer** | صفحات التفاعل `D01`–`D04`، مكون `ToastDemo` و`ToastContainer`، وسيناريو الدمج المتسلسل | `src/renderer/playgrounds/interactions/D01MessageBox.tsx`, `D02FileDialogs.tsx`, `D03OsNotification.tsx`, `D04Toasts.tsx`, `src/renderer/components/ToastContainer.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **تهيئة إشعارات النظام حسب المنصة:** إعداد `AppUserModelId` المطابق لحزمة Windows على Windows فقط، وتطبيق متطلبات التوقيع/الإذن/الخدمة على macOS وLinux حسب مصفوفة الدعم؛ تسجيل القدرة المرصودة مش افتراض نجاح موحد.
2. **منع الـ GC على كائنات `Notification` (`D03`):** الاحتفاظ بمراجع `Notification` الحية في `Map<string, Notification>` في `notify-handler.ts` وحذفها فقط بعد حدث `close` أو `failed`، عشان حدث `click` يفضل شغال لو اتأخر المستخدم في النقر.
3. **مسار الأيقونات:** تخزين الأيقونات داخل `assets/icons/` وتمرير `iconKey` مثل `'info' | 'lab' | 'alert'` فقط من `Renderer`.
4. **أحداث `Toast` (`D04`):** تمرير إشعارات حالة التوست لـ `console:log` عبر `window:control` مسموح لها لدور `D04` (بأمر `toast-event`) لضمان عدم حاجة قناة ثامنة (`PDF` ص 9).

---

## 3. العقود والكيانات المرتبطة

- عقد الحوارات والإشعارات والتنبيهات: [`contracts/dialogs-notifications.contract.md`](./contracts/dialogs-notifications.contract.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. بناء `electron/dialog-handlers.ts` (`D01` و`D02`) مع توحيد `FileResult` وربط `#reqId`.
2. بناء `electron/notify-handler.ts` (`D03`) مع الاحتفاظ بالمراجع وحل الأيقونات محليًا.
3. بناء واجهات `D01`–`D04` وتدفق الدمج الاختياري (`file -> message -> toast -> log`).
4. **محظورات:** ممنوع تمرير مسار أيقونة حر من العارض؛ ممنوع كتابة ملف فعلي في `D02`؛ ممنوع استدعاء `notify:os` من `D04`.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار توحيد `FileResult` عند الإلغاء، اختبار ربط `cancelId: 2` في `D01`, اختبار إدارة مراجع `D03`, واختبار إزالة مؤقتات `D04` عند `unmount`.
- **تكامل/نظام:** اختبار `D01`–`D04` على كل هدف نظام/معمارية معتمد، مع اختبار `D03` على النسخة المثبّتة ومتطلبات كل نظام (`010`).
- **البوابات:** `QG-01`–`QG-07`, `QG-10`.
