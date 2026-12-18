# نموذج البيانات: 003 — الكتالوج وسجل الأحداث

---

## 1. كيان مدخل الكتالوج (`CatalogEntry`)

```typescript
export type CatalogGroup = 'winforms' | 'electron' | 'interactions';
export type BadgeKind = 'simulation' | 'native-window' | 'os-interaction' | 'inapp-ui';
export type UniquenessPolicy = 'multi-instance' | 'single-per-parent' | 'multi-template-pair' | 'singleton-focus' | 'stateless-action';

export interface CodeSample {
  layer: 'WinForms' | 'Main' | 'Renderer' | 'React' | 'utilityProcess';
  code: string;
}

export interface CatalogEntry {
  id: string;                       // 'W01'..'W10' | 'D01'..'D04'
  key: CatalogKey;                  // مثال: 'csharp-mdi', 'dialog-message'
  group: CatalogGroup;
  title: string;                    // الاسم العربي
  subtitleEn: string;               // الاسم التقني بالإنجليزية
  badge: BadgeKind;
  badgeLabel: string;               // 'محاكاة' | 'نافذة فعلية' | 'تفاعل نظام' | 'تنبيه داخلي'
  summary: string;                  // وصف من سطر واحد للبطاقة
  overview: string;                 // شرح نظري مبسط
  simulationBoundary?: string;      // حد المحاكاة أو القيد التقني
  useCases: { app: string; note: string }[];
  defaultOptions: {
    frame?: boolean;
    transparent?: boolean;
    resizable?: boolean;
    modal?: boolean;
    show?: boolean;
    alwaysOnTop?: boolean;
  };
  uniquenessPolicy: UniquenessPolicy;
  controls: string[];               // قائمة أسماء الأدوات التفاعلية المسجلة
  codeComparison: {
    csharp: CodeSample;
    typescript: CodeSample;
  };
}
```

---

## 2. كيان سطر السجل (`LogEntry`)

```typescript
export interface LogEntry {
  id: string;        // معرّف فريد للسطر
  ts: string;        // HH:mm:ss.SSS
  reqId?: number;    // رقم الربط # مثل 42
  source: string;    // مثال: 'W01:17' أو 'D02' أو 'SYSTEM'
  type: string;      // مثال: 'window.opened' | 'form.text' | 'file.selected'
  text: string;      // نص صريح غير منسّق بـ HTML
  severity: 'info' | 'success' | 'warning' | 'error';
}
```
