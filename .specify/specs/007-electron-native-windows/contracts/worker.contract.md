# عقد العامل الخلفي (`utilityProcess`) — `W10` (`007`)

---

## 1. رسائل العامل (`electron/worker/task.ts` ➔ `Main`)

```typescript
export type WorkerPortMsg =
  | { kind: 'progress'; done: number; total: number } // total = 40
  | { kind: 'done'; sum: number };
```

---

## 2. آلة حالات جلسة العامل في `electron/worker-manager.ts`

| الحالة | السلوك المطلوب في `Main` | الحالة المرئية للعارض |
| :--- | :--- | :--- |
| `idle` | جاهز لبدء مهمة جديدة | زر «بدء المهمة» متاح |
| `running` | ربط `jobId` وحيد؛ رفض أي `start` مكرر؛ حفظ `lastProgress` وتحديث `W10` والرئيسية | شريط يبدأ عند `0%`، وحالة «قيد العمل» مع تحديث الدفعات |
| `completed` | استلام رسالة `done` + خروج العملية `code === 0`؛ تنظيف المستمعين مرة واحدة | نتيجة نهائية واحدة (`pct=100`, `sum`) |
| `failed` | خروج قبل `done` أو `code !== 0` أو فشل `fork`؛ تجاهل أي رسائل متأخرة | سبب مختصر واضح + إتاحة بدء مهمة جديدة؛ لا تجميد ولا نتيجة نجاح |
