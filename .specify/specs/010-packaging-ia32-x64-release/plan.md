# خطة التنفيذ التقنية: 010 — التحزيم المنفصل لـ Windows (`ia32` و`x64`) وبوابة الإصدار

- **المواصفة المرجعية:** [`spec.md`](./spec.md)
- **المعرّف:** `010-packaging-ia32-x64-release`

---

## 1. نظرة معمارية وتوزيع العمليات

| الملف / الأداة | المسؤولية في الميزة دي | المسار |
| :--- | :--- | :--- |
| **Builder Config** | إعداد `electron-builder.yml` الموحد (`appId: org.windowlab.desktop`, `extraResources`, `nsis`) | `electron-builder.yml` |
| **Build Pipeline** | سكربتات بناء منفصلة لـ `ia32` و`x64` تستدعي `@electron/rebuild` لكل معمارية ثم `electron-builder` | `package.json`, `scripts/package-win.mjs` |
| **Release Package** | محضر حسم القرارات المفتوحة + ملف قرار الإصدار النهائي بالبصمات وأدلة الاختبار | `docs/release/release-decision.md`, `docs/release/decisions-signoff.md` |

---

## 2. القرارات التقنية المقيّدة بالدستور

1. **فصل مسارات البناء (`ia32` مقابل `x64`):** تشغيل `@electron/rebuild -v 22.3.27 -a ia32` قبل تحزيم `ia32`، و`-a x64` قبل تحزيم `x64` في خطوات معزولة عشان ما يتبقاش ملف `.node` لمعمارية غلط جوه `app.asar.unpacked`.
2. **تطابق الهوية للإشعارات (`D03`):** التأكد آليًا من تطابق `appId` في `electron-builder.yml` مع القيمة المُمرّرة لـ `app.setAppUserModelId(...)` في `electron/notify-handler.ts`.
3. **بصمات التحقق:** حساب `SHA-256` لكل مثبّت `.exe` وحفظه في `release-decision.md`.

---

## 3. ترتيب التنفيذ الإلزامي والمحظورات

1. مراجعة وحسم القرارات المفتوحة (`C-09`) في `decisions-signoff.md`.
2. تشغيل `npm ci` + فحص النسخ المجمّدة + `tsc` + `audit:*` + اختبارات `009`.
3. بناء وإعادة بناء الإضافات ثم تحزيم `ia32` وتوليد البصمة، ثم نفس الشيء لـ `x64`.
4. تثبيت واختبار الحزمتين على بيئات Windows المستهدفة (فحص `process.resourcesPath`, `Realm`, `W10`, `WCO`, `D03`, الإزالة).
5. توقيع `release-decision.md` وإغلاق `checklists/requirements.md`.
6. **محظورات:** ممنوع إصدار حزمة واحدة فقط؛ ممنوع تعديل ملف القفل في خطوة التحزيم؛ ممنوع إعلان قبول بدون أدلة المثبّت الفعلي.

---

## 4. استراتيجية الاختبار وبوابات القبول

- اختبار النظام المثبت الكامل على `ia32` و`x64` (`QG-09`) وتوثيق المخرجات النهائية.
