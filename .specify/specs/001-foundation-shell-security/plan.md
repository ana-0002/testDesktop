# خطة التنفيذ التقنية: 001 — التأسيس، حدود العمليات، الأمان، وعقود IPC

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `001-foundation-shell-security`

---

## 1. نظرة معمارية وتوزيع العمليات

| الطبقة | المسؤولية في الميزة دي | الملفات المستهدفة |
| :--- | :--- | :--- |
| **Root / Build** | تهيئة المشروع، قفل النسخ، تعريف مصفوفة أنظمة التشغيل والمعماريات، وسكربتات التحقق والبناء لكل هدف، وتوثيق المخاطر الأمنية | `package.json`, `tsconfig.json`, `vite.config.ts`, `docs/platform-support-matrix.md`, `docs/security-legacy-runtime.md` |
| **Shared** | عقود القنوات السبع، الـ DTOs الصارمة، مخططات Zod، تعريف الحالات السبع | `src/shared/ipc.types.ts`, `src/shared/ipc.schemas.ts`, `src/shared/app-state.ts` |
| **Main** | نقطة الدخول، حرس الأمان (CSP/Nav/Popup/Perm)، مصادق IPC، `PlatformAdapter`، مبدئي `WindowManager` | `electron/main.ts`, `electron/security.ts`, `electron/ipc-guard.ts`, `electron/platform-adapter.ts`, `electron/window-manager.ts` |
| **Preload** | جسر `contextBridge` الضيق (`window.lab`) بدون تسريب `ipcRenderer` أو `IpcRendererEvent` | `src/preload/preload.ts` |
| **Renderer** | هيكل دخول آمن، `HashRouter` الأساسي، غلاف استهلاك آلة الحالات السبع بدون أي استيراد Node/Electron | `src/renderer/main.tsx`, `src/renderer/App.tsx`, `src/renderer/state/app-machine.ts` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **الستاك المجمّد (`C-01`, `C-08`):** Node `16.17.x` في البناء؛ Electron `22.3.27`؛ React `18.2.0`؛ Vite `4.5.14` مضبوط على `build.target = 'chrome108'`؛ Tailwind `3.4.17`؛ TypeScript `5.4.5`؛ `react-resizable-panels` `2.1.7`.
2. **لا `BaseWindow` (`C-01`):** كل النوافذ تُدار عبر `BrowserWindow` فقط لأن `BaseWindow` مش موجود في Electron `22.3.27`.
3. **أدوات المنصة (`S-10`):** كل فحوصات `PlatformAdapter` تستخدم `os` و`process` و`app` و`Notification.isSupported()` و`systemPreferences` عبر Node/Electron فقط — صفر استدعاءات `exec`/`spawn` لأوامر النظام. تقرير القدرات يفرّق Windows وmacOS وLinux، وX11 وWayland.
4. **العزل الكامل:** `preload` يُبنى بملف منفصل (`cjs` متوافق مع `sandbox: true` في Electron 22) بحيث يشتغل بسلاسة داخل الساندبوكس من غير اعتماد على `require` لمكتبات خارجية غير مدعومة في preload معزول.

---

## 3. العقود والكيانات المرتبطة

- عقد قنوات IPC والواجهات: [`contracts/ipc.contract.md`](./contracts/ipc.contract.md)
- نموذج البيانات وحالات التطبيق: [`data-model.md`](./data-model.md)

---

## 4. ترتيب التنفيذ الإلزامي والمحظورات

1. **خطوة 1 (إلزامية):** تهيئة المشروع بالنسخ المجمّدة والتحقق من عدم وجود أي نطاقات عائمة في `package.json`.
2. **خطوة 2 (إلزامية — تأهيل Realm):** بعد اعتماد مصفوفة الأنظمة والمعماريات في `docs/platform-support-matrix.md`، اختبار تثبيت وبناء `realm` مع `@electron/rebuild` لكل هدف على Electron `22.3.27`. Windows `ia32` و`x64` إلزاميان؛ لو فشل أي هدف إصدار يتوقف اعتماده، وفشل `ia32` يتصعّد فورًا كمانع إصدار (`EC-001`).
3. **خطوة 3:** كتابة العقود المشتركة (`ipc.types.ts` + `ipc.schemas.ts`) قبل أي كود في `Main` أو `Preload` أو `Renderer`.
4. **خطوة 4:** بناء حراس الأمان في `Main` (`security.ts`, `ipc-guard.ts`, `window-manager.ts` الأساسي) ثم `preload.ts`.
5. **خطوة 5:** بناء `PlatformAdapter` وآلة الحالات السبع (`boot` → `workbench` / `failure`).
6. **محظورات:** ممنوع كتابة أي `new BrowserWindow` خارج `electron/window-manager.ts`؛ ممنوع استخدام `localStorage` لأي أسرار؛ ممنوع ترك `sandbox: false` مؤقتًا في أي بيئة.

### استثناء تنفيذ مؤقت بطلب مالك المشروع — 2026-12-18

- طُلب تأجيل `T102` حاليًا ومتابعة التنفيذ؛ ده إذن بتأجيل **الاعتماد العملي** مش إثبات نجاحه أو إسقاطه من بوابة الإصدار.
- يسمح مؤقتًا بتنفيذ محول المنصة وشاشات الإقلاع مع الإبلاغ الصريح عن `Realm` كقدرة `unavailable`؛ ممنوع استيراد Realm أو تثبيت نسخة غير مؤهلة أو ادعاء جاهزية قاعدة البيانات.
- تفضل `T102` غير مكتملة، ويُمنع إعلان دعم أو إصدار أي هدف قبل استكمال تأهيل Realm على كل أهداف المصفوفة، وبالأخص Windows `ia32` و`x64`.
- اتعدل اعتماد `T108` في قائمة المهام للسماح بتنفيذه بهذا السلوك الآمن. مايتحسبش تعديل الاعتماد ده إغلاقًا لـ`T102` أو تنازلًا عن مانع الإصدار.

---

## 5. استراتيجية الاختبار وبوابات القبول

- **وحدة (`Unit`):** اختبار مخططات Zod لقنوات IPC السبع، واختبار انتقالات آلة الحالات السبع (`app-machine.ts`) لكل المسارات بما فيها `failure`.
- **تكامل (`Integration`):** فحص رفض `senderFrame` غير المسجل، رفض قناة غير مدرجة، رفض حمولة مخالفة، وفحص `window.lab` في بيئة التشغيل.
- **نظام/معمارية:** تشغيل دخاني لفتح `Realm` وإغلاقه على كل تركيبة معتمدة، ومنها Windows `ia32` و`x64`، وتسجيل بيئة Linux (X11 أو Wayland) بدقة.
- **البوابات المسجّلة في `checklists/requirements.md`:** `QG-06`, `QG-09` (مرحلة التأهيل الأولي), `QG-10`.
