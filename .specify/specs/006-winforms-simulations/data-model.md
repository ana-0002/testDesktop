# نموذج البيانات: 006 — محاكيات WinForms (`W01` – `W05`)

---

## 1. مستطيل نافذة MDI (`W03` — `layout.ts`)

```typescript
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MdiChildDoc {
  id: string;
  title: string;
  rect: Rect;
  minimized: boolean;
  restoreRect?: Rect;
  zOrder: number;
}
```

## 2. حالة حوار `W02` في `Main`

```typescript
export interface ModalSession {
  windowId: number;
  parentId: number;
  selectedChoice: Choice; // افتراضي 'Cancel'
  resolved: boolean;      // يضمن إرسال DialogResult مرة واحدة فقط عند closed
}
```
