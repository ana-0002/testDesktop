# نموذج البيانات: 005 — دورة حياة النافذة

---

## 1. حالات النافذة في `WindowManager`

```text
request ─→ reserve ─→ loadFile ─→ active ─→ closed (disposeFor + delete)
             │            │
             └─── فشل ────┴──→ cleanup & release slot
```

## 2. سجل التتبع في `WindowManager`

```typescript
export interface ManagedWindowRecord {
  id: number;                    // BrowserWindow.id
  webContentsId: number;
  key: CatalogKey | 'home';
  slot: string;                  // حساب فريد حسب السياسة
  parentId?: number;
  state: 'reserved' | 'loading' | 'active';
  disposers: Set<() => void>;    // لتنظيف المؤقتات والمستمعين عند closed
}
```
