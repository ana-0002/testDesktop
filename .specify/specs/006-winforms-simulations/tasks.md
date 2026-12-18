# قائمة المهام: 006 — محاكيات نوافذ C# Windows Forms (`W01` – `W05`)

- **المواصفة:** [`spec.md`](./spec.md)
- **الخطة:** [`plan.md`](./plan.md)

---

## المرحلة أ: المحاكيات المستقلة والمشروطة (`W01`, `W02`)

- [x] **`T601`** — تنفيذ تجربة `W01` (النموذج المستقل): دعم فتح نسخ إضافية لا تحجب الرئيسية، وإرسال نصوص بهوية كل نسخة (`W01:<id>`) إلى `console:log`.
  - **الملفات:** `electron/winforms-handlers.ts`, `src/renderer/playgrounds/winforms/W01Standard.tsx`
  - **تغطّي:** `FR-001`, `EC-001`, `AC-006-01`
- [x] **`T602`** `[P]` — تنفيذ تجربة `W02` (الحوار المشروط): ربط `parent: home, modal: true`، أزرار `OK` / `Cancel` / `Retry`، وحسم نتيجة واحدة فقط (`Cancel` عند الإغلاق المباشر) في `ModalSession` عند `closed`.
  - **الملفات:** `electron/winforms-handlers.ts`, `src/renderer/playgrounds/winforms/W02Modal.tsx`
  - **تغطّي:** `FR-002`, `EC-002`, `Q-006-01`, `AC-006-02`

---

## المرحلة ب: محرك وحاوية `MDI` (`W03`)

- [x] **`T603`** — بناء خوارزميات الهندسة النقية في `layout.ts`: `fit(d, W, H)`، `cascade(list, area)`، و`tileHorizontal(list, area)` مع حساب باقي القسمة وتفسير عدم اتساع الصفوف.
  - **الملفات:** `src/renderer/playgrounds/winforms/layout.ts`
  - **تغطّي:** `FR-003`, `FR-004`, `EC-003`
- [x] **`T604`** `[D: T603]` — بناء واجهة `W03MdiContainer.tsx`: سحب الأبناء وتغيير الحجم داخل الحدود بـ `transform: translate3d` و`inline-size`/`block-size` (بلا `px` أو خصائص فيزيائية)، التصغير/الاستعادة، الترتيب، و`closeAll` شامل المصغّرين.
  - **الملفات:** `src/renderer/playgrounds/winforms/W03MdiContainer.tsx`
  - **تغطّي:** `FR-003`, `FR-004`, `NFR-001`, `AC-006-03`

---

## المرحلة ج: الموروثة والمُشكّلة (`W04`, `W05`)

- [x] **`T605`** `[P]` — تنفيذ تجربة `W04` (النموذج الموروث): مكون `BaseForm` برأس وتذييل مقفلين، محتوى وسطي مستقل لكل مثيل، وبث `template.changed` من `Main` لكل النسخ المفتوحة دون مسح بياناتها.
  - **الملفات:** `electron/winforms-handlers.ts`, `src/renderer/playgrounds/winforms/W04Inherited.tsx`
  - **تغطّي:** `FR-005`, `NFR-002`, `AC-006-04`
- [x] **`T606`** `[P]` — تنفيذ تجربة `W05` (النافذة المُشكّلة بلا حدود): `frame: false, transparent: true, resizable: false`، منزلق استدارة الحواف `0..2.75rem`، مقبض `app-region: drag` واستثناء `no-drag` للأزرار والمنزلق.
  - **الملفات:** `electron/window-policies.ts`, `src/renderer/playgrounds/winforms/W05Shaped.tsx`
  - **تغطّي:** `FR-006`, `NFR-001`, `EC-004`, `AC-006-05`

---

## المرحلة د: التسجيل، الاختبارات، وبوابة القبول

- [x] **`T607`** `[D: T601, T602, T604, T605, T606]` — ربط مكونات `W01`–`W05` بـ `DynamicWindowPage` والتحقق من مرور كل أدواتها من `PLAYGROUND_REGISTRY` و`T-ZOD`.
  - **الملفات:** `src/renderer/pages/DynamicWindowPage.tsx`, `src/shared/playground-registry.ts`
  - **تغطّي:** `FR-001`–`FR-006`, `AC-006-01`–`AC-006-05`
- [ ] **`T608`** `[D: T607]` — كتابة وتشغيل اختبارات الوحدة (`layout.ts`، `ModalSession`) وتجارب `W01`–`W05` وفحوصات `audit:css` وتسجيل النتائج في [`checklists/requirements.md`](./checklists/requirements.md).
  - **الملفات:** `tests/unit/mdi-layout.test.ts`, `tests/unit/winforms-handlers.test.ts`, `.specify/specs/006-winforms-simulations/checklists/requirements.md`
  - **تغطّي:** `QG-01`–`QG-07`, `QG-10`, `AC-006-01`–`AC-006-05`
