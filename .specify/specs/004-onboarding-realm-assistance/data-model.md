# نموذج البيانات: 004 — حالات التهيئة والمساعدة

---

## 1. إجراءات الانتقال (`OnboardingAction`)

| الإجراء | الحالة الحالية المسموح فيها | النتيجة |
| :--- | :--- | :--- |
| `{ type: 'RUN_ENV_CHECK' }` | `boot` أو `failure` | تشغيل `PlatformAdapter` والانتقال إلى `environment-check` ← `terms` / `workbench` / `failure` |
| `{ type: 'ACCEPT_TERMS' }` | `terms` | تسجيل القبول في `Realm` والانتقال إلى `login` |
| `{ type: 'SIGN_IN'; alias: string }` | `login` | بدء جلسة ذاكرة في `Main` والانتقال إلى `setup` (أو `workbench` لو مكتمل) |
| `{ type: 'COMPLETE_SETUP'; preferences }` | `setup` | حفظ التفضيلات غير الحساسة في `Realm` والانتقال إلى `workbench` |
| `{ type: 'RESET_ONBOARDING' }` | `workbench` (بعد تأكيد `AssistanceLayout`) | إعادة ضبط التهيئة والرجوع إلى `terms` |
