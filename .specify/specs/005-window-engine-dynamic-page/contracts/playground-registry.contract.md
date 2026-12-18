# عقد سجل الأدوات والتحقق `PLAYGROUND_REGISTRY` (`005`)

---

## 1. بنية تسجيل الأداة في `src/shared/playground-registry.ts`

```typescript
export interface PlaygroundSpec {
  key: CatalogKey;
  role: WindowRole;
  allowedControls: readonly ControlOp[];
  payloadSchema: z.ZodType<Control>;   // بوابة T-ZOD الإجبارية
  uiControls: readonly PlaygroundControlDef[];
}
```

---

## 2. مصفوفة الصلاحيات حسب الدور (`Role -> Allowed Controls`)

| مفتاح النافذة / الدور | الأوامر المسموحة على `window:control` |
| :--- | :--- |
| `csharp-standard` (`W01`) | `open-extra`, `text`, `close` |
| `csharp-modal` (`W02`) | `result` (`OK` \| `Cancel` \| `Retry`), `close` |
| `csharp-mdi` (`W03`) | `mdi-event` (`add` \| `cascade` \| `tile` \| `minimize` \| `restore` \| `closeAll`), `close` |
| `csharp-inherited` (`W04`) | `template-toggle`, `open-extra`, `close` |
| `csharp-shaped` (`W05`) | `shape-radius` (`0..44`), `close` |
| `electron-native` (`W06`) | `pin` (`boolean`), `maximize`, `minimize`, `restore`, `close` |
| `electron-frameless` (`W07`) | `title-style` (`'windows' | 'macos'`), `minimize`, `maximize`, `close` |
| `electron-linked` (`W08`) | `detach`, `reset`, `close` |
| `electron-overlay` (`W09`) | `opacity` (`0..1`), `pass5s`, `close` |
| `electron-worker` (`W10`) | `reveal`, `hide`, `close` (وبدء المهمة عبر `worker:task`) |
| `home` (الرئيسية) | `open` (عبر `window:open`) + حوارات وإشعارات |

> **قاعدة `T-ZOD`:** يختبر `tests/unit/playground-registry.test.ts` أن كل مفتاح في `windows-catalog.ts` له سجل مطابق في `PLAYGROUND_REGISTRY` وأن `payloadSchema` تقبل الحالات الشرعية وترفض أي `op` غير مسموح أو قيمة خارج النطاق (مثل `opacity: 1.5` أو مفتاح غير معروف).
