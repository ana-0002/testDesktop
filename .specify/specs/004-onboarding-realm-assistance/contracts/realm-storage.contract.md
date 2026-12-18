# عقد تخزين Realm في Main (`004`)

---

## 1. مخططات Realm الداخلية (`electron/realm-store.ts`)

1. **`AppPreferences` (مفتاح وحيد `'default'`):**
   - `theme`: `'light' | 'dark'`
   - `style`: `'winforms-classic' | 'electron-modern' | 'compact-workbench' | 'high-clarity'`
   - `dir`: `'rtl' | 'ltr'`
   - `updatedAt`: `Date`
2. **`OnboardingProgress` (مفتاح وحيد `'default'`):**
   - `termsAccepted`: `boolean`
   - `termsVersion`: `string`
   - `setupCompleted`: `boolean`
   - `learnerAlias`: `string` (اسم عرض اختياري غير سري)

---

## 2. الـ DTOs المصرّح بنقلها للـ Renderer

```typescript
export interface AppStateSnapshot {
  state: AppState;
  env: EnvironmentReport;
  preferences: {
    theme: 'light' | 'dark';
    style: string;
    dir: 'rtl' | 'ltr';
  };
  onboarding: {
    termsAccepted: boolean;
    setupCompleted: boolean;
    learnerAlias: string;
  };
}
```

> **قاعدة صارمة:** لا يُخزّن أي كلمة مرور، رمز جلسة، معرف جهاز فريد، أو مسار ملفات خاصة في `Realm` أو `localStorage`.
