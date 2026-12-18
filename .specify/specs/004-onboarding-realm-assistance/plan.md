# خطة التنفيذ التقنية: 004 — شاشات التهيئة الأولية، المساعدة، والتخزين المحلي عبر Realm

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `004-onboarding-realm-assistance`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Shared** | أنواع وDTOs التفضيلات/التهيئة والتحقق بـ Zod | `src/shared/onboarding.types.ts`, `src/shared/ipc.schemas.ts` |
| **Main** | مستودع `Realm`، حارس انتقال الحالات، قراءة/كتابة DTOs | `electron/realm-store.ts`, `electron/onboarding-service.ts`, `electron/ipc-guard.ts` |
| **Preload** | دوال قراءة الحالة وتنفيذ انتقالات `onboarding` و`preferences` المُتحقّق منها | `src/preload/preload.ts` |
| **Renderer** | شاشات `SpecialFlowLayout` الست وشاشات/حوارات `AssistanceLayout` | `src/renderer/pages/onboarding/*`, `src/renderer/pages/AssistanceModal.tsx` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **ممنوع القنوات الثامنة (`PDF` ص 9 + `AGENTS.md`):** التواصل لقراءة/تحديث حالة التهيئة والتفضيلات يتم عبر دوال محددة في `window.lab` مع تقييد قنوات IPC السبع للمختبر أو استخدام آلية تهيئة داخلية معرّفة صراحةً في `ipc-guard.ts` وبفحص `senderFrame` + Zod، مع إبقاء قنوات المختبر السبع (`window:open`, `window:control`, `dialog:message`, `dialog:file`, `notify:os`, `worker:task`, `console:log`) ثابتة ونظيفة.
2. **Realm في Main فقط:** أي ملف في `src/renderer/` أو `src/preload/` لا يستورد `realm`.
3. **إدارة التركيز في `AssistanceLayout`:** عند فتح المساعدة/الحوار، ينتقل الفوكس إلى أول عنصر تفاعلي أو العنوان، وعند الإغلاق بـ Esc أو الزر، يرجع الفوكس للزر الذي فتحه.

---

## 3. العقود والكيانات المرتبطة

- عقد تخزين `Realm` والـ DTOs: [`contracts/realm-storage.contract.md`](./contracts/realm-storage.contract.md)
- نماذج الشاشات: [`data-model.md`](./data-model.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. تصميم مخطط `Realm` (`PreferencesSchema`, `OnboardingSchema`) في `electron/realm-store.ts` واختباره مع دورة الفتح والإغلاق النظيف.
2. بناء `onboarding-service.ts` في `Main` للتحقق من الانتقالات الشرعية ومنع تخطي `terms`/`login`.
3. بناء شاشات `boot`, `environment-check`, `terms`, `login`, `setup`, `failure` جوه `SpecialFlowLayout`.
4. بناء `AssistanceLayout` للدليل وحوارات التأكيد وإدارة الفوكس.
5. **محظورات:** ممنوع `localStorage` لأي أسرار؛ ممنوع بصمات العتاد؛ ممنوع `alert`/`confirm`/`prompt`.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار `realm-store.ts`، اختبار منع تخطي الحالات في `onboarding-service.ts`.
- **تكامل (`Integration`):** فحص خلو `localStorage` من الأسرار، وفحص `AssistanceLayout` بالكيبورد.
- **البوابات:** `QG-01`–`QG-07`, `QG-09`, `QG-10`.
