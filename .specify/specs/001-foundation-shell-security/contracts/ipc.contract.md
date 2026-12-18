# عقد قنوات IPC وجسر التحميل المسبق (`001`)

- **المصدر المرجعي:** [`Electron.Plan.PRD.md`](../../../Electron.Plan.PRD.md) (§4)، [`Electron.Plan.PDF`](../../../Electron.Plan.PDF) (ص 7, 9, 10)، [`constitution.md`](../../memory/constitution.md) (§3)

---

## 1. جدول القنوات السبع المحصور (`src/shared/ipc.types.ts`)

| القناة | الاتجاه | النمط | الحمولة الصادرة (Request / Event) | النتيجة (Response) |
| :--- | :--- | :--- | :--- | :--- |
| `window:open` | `R ➔ M` | `send` | `{ key: CatalogKey }` | — (ينشئ أو ينشّط عبر `WindowManager`) |
| `window:control` | `R ➔ M` | `send` | `Control` (Union من الأوامر المسموحة للدور) | — |
| `dialog:message` | `R ⟺ M` | `invoke / handle` | `MessageReq` (`type`, `message`, `buttons`, `cancelId`, `checkboxLabel`) | `MessageResult` (`response`, `checkboxChecked`) |
| `dialog:file` | `R ⟺ M` | `invoke / handle` | `FileReq` (`mode`: `'open-single' \| 'open-multi' \| 'open-dir' \| 'save'`, `filters?`, `defaultPath?`) | `FileResult` (`{ canceled: true; paths: [] } \| { canceled: false; paths: [string, ...string[]] }`) |
| `notify:os` | `R ➔ M` | `send` | `Notice` (`title`, `body`, `iconKey`) | — (`Main` يختار الأيقونة من أصول التطبيق) |
| `worker:task` | `R ⟺ M` | `send + on` | `{ op: 'start' }` أو `{ op: 'status' }` | `TaskEvent` (`kind`: `'progress' \| 'done' \| 'error'`, `jobId`, `done`, `total`, `pct`, `reason?`) |
| `console:log` | `M ➔ R` | `webContents.send + on` | — | `LogEntry` (`id`, `ts`, `reqId`, `source`, `type`, `text`) |

> **ملاحظة من `001` لـ `004`:** أي قراءة أو كتابة تفضيلات غير حساسة أو حالة إكمال الـ Onboarding في `Realm` تُضاف بعقود DTOs فرعية صارمة (أو تحت قناة مسموح بها مُعتمدة في `004`) مع نفس فحص الـ Zod والـ `senderFrame` — وممنوع تمامًا تمرير كائنات Realm خام.

### مسار داخلي محدود للتهيئة (`004`)

تستخدم دوال `getAppBootState` و`advanceOnboarding` قناة داخلية واحدة باسم `internal:onboarding` بحمولة اتحاد مميّزة (`get-state` أو `advance`). القناة دي **مش قناة عامة إضافية** في عقد المنتج؛ `Main` بيسجلها جوه `ipc-guard.ts` فقط، وبيقصرها على دور `home` والإطار الرئيسي المسجل، وبيتحقق من كل طلب ونتيجة بـ Zod. تفضل قنوات المنتج العامة السبع في الجدول ثابتة، ومفيش أي واجهة IPC عامة أو أسماء قنوات بتيجي من `Renderer`.

---

## 2. عقد `window.lab` في `src/preload/preload.ts`

```typescript
export interface LabApi {
  openWindow: (key: CatalogKey) => void;
  sendControl: (cmd: Control) => void;
  showMessage: (req: MessageReq) => Promise<MessageResult>;
  openFileDialog: (req: FileReq) => Promise<FileResult>;
  sendNotification: (notice: Notice) => void;
  startWorkerTask: () => void;
  onWorkerEvent: (cb: (ev: TaskEvent) => void) => () => void;
  onConsoleLog: (cb: (entry: LogEntry) => void) => () => void;
  getAppBootState: () => Promise<AppStateSnapshot>;
  advanceOnboarding: (action: OnboardingAction) => Promise<AppStateSnapshot>;
}
```

### قيود إجبارية على الجسر
1. ممنوع كشف `ipcRenderer` أو `send(channel, ...)` أو `invoke(channel, ...)` عامة.
2. دالتا `onWorkerEvent` و`onConsoleLog` تغلفان المستمع الداخلي وتُرجعان دالة `() => void` لإلغاء الاشتراك (`removeListener`) فور إزالة المكون.
3. لا يُمرّر كائن `Electron.IpcRendererEvent` أبدًا إلى `Renderer`.
