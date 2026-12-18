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
  platform: string;
  arch: string;
  osRelease: string;
  electronVersion: string;
  chromiumVersion: string;
  nodeVersion: string;
  displaySession: 'x11' | 'wayland' | 'unknown' | 'not-applicable';
  capabilities: {
    notifications: 'native' | 'simulated' | 'unavailable';
    transparency: 'native' | 'simulated' | 'unavailable';
    realm: 'native' | 'unavailable';
  };
  compatible: boolean;
  incompatibilityReasons: string[];   // رسائل عربية واضحة للمستخدم
}
```

لحد اكتمال تأهيل `T102`، `capabilities.realm` لازم تفضل `unavailable`؛ وجود الحقل أو اكتشاف تثبيت محلي مش دليل تأهيل على أهداف المصفوفة.
