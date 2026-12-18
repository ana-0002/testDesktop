# نموذج البيانات وآلة الحالات (`001`)

---

## 1. آلة الحالات السبع للتطبيق (`AppState`)

| الحالة | القالب المستخدم | شرط الدخول | الانتقال المسموح |
| :--- | :--- | :--- | :--- |
| `boot` | `SpecialFlowLayout` | عند تشغيل التطبيق | ➔ `environment-check` (أو `failure` عند فشل تهيئة حرج) |
| `environment-check` | `SpecialFlowLayout` | بعد جاهزية `Main` و`Preload` | ➔ `terms` (عند النجاح) / `failure` (عند عدم التوافق) |
| `terms` | `SpecialFlowLayout` | نجاح فحص البيئة وعدم قبول الشروط مسبقًا | ➔ `login` (أو تخطي للـ `setup` حسب حالة الجلسة) |
| `login` | `SpecialFlowLayout` | بعد قبول الشروط | ➔ `setup` (أو `workbench` لو الإعداد مكتمل) |
| `setup` | `SpecialFlowLayout` | بعد تسجيل الدخول | ➔ `workbench` |
| `workbench` | `WorkbenchLayout` | اكتمال التهيئة | الحالة التشغيلية الرئيسية (+ فتح نوافذ فرعية و`AssistanceLayout`) |
| `failure` | `SpecialFlowLayout` | أي خطأ بيئة/تأهيل غير قابل للاستمرار | إعادة المحاولة (`environment-check`) أو الخروج الآمن |

---

## 2. مخرجات `PlatformAdapter` (`EnvironmentReport`)

```typescript
export interface EnvironmentReport {
  platform: NodeJS.Platform;          // 'win32' في الهدف الرسمي
  arch: 'ia32' | 'x64' | string;
  osRelease: string;
  electronVersion: string;            // '22.3.27'
  chromiumVersion: string;            // '108.x'
  nodeVersion: string;
  supportsNotifications: boolean;
  supportsTransparency: boolean;
  realmReady: boolean;
  compatible: boolean;
  incompatibilityReasons: string[];   // رسائل عربية واضحة للمستخدم
}
```
