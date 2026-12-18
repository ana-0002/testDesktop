# عقد الحوارات والإشعارات والتنبيهات (`008`)

---

## 1. عقد `dialog:message` (`D01`)

```typescript
export interface MessageReq {
  type: 'info' | 'warning' | 'error' | 'question';
  title: string;
  message: string;
  checkboxLabel: string; // 'عدم الإظهار مرة أخرى'
}

export interface MessageResult {
  response: 0 | 1 | 2;   // 0 = Yes, 1 = No, 2 = Cancel (Esc => 2)
  buttonLabel: 'Yes' | 'No' | 'Cancel';
  checkboxChecked: boolean;
}
```

---

## 2. عقد `dialog:file` (`D02`)

```typescript
export type FileMode = 'open-single' | 'open-multi' | 'open-dir' | 'save';

export interface FileReq {
  mode: FileMode;
  extensions?: ('png' | 'jpg' | 'txt' | 'json')[]; // بدون نقطة
  defaultPath?: string;
}

export type FileResult =
  | { canceled: true; paths: [] }
  | { canceled: false; paths: [string, ...string[]] };
```

---

## 3. عقد `notify:os` (`D03`) و`Toast` (`D04`)

- `Notice`: `{ title: string; body: string; iconKey: 'lab' | 'info' | 'alert' }`
- `ToastStatus`: `'Loading' | 'Success' | 'Error'` مع نص صريح وأيقونة غير لونية.
