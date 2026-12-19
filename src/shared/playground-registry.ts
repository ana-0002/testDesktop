import { z } from 'zod';
import type { CatalogEntryKey, Control } from './ipc.types';

const operationSchemas = {
  'open-extra': z.object({ op: z.literal('open-extra') }).strict(),
  text: z.object({ op: z.literal('text'), text: z.string().trim().min(1).max(2000) }).strict(),
  result: z.object({ op: z.literal('result'), result: z.enum(['OK', 'Cancel', 'Retry']) }).strict(),
  'mdi-event': z.object({ op: z.literal('mdi-event'), event: z.enum(['add', 'cascade', 'tile', 'minimize', 'restore', 'closeAll']) }).strict(),
  'template-toggle': z.object({ op: z.literal('template-toggle') }).strict(),
  'shape-radius': z.object({ op: z.literal('shape-radius'), radius: z.number().min(0).max(44) }).strict(),
  'reveal-worker': z.object({ op: z.literal('reveal-worker') }).strict(),
  pin: z.object({ op: z.literal('pin'), enabled: z.boolean() }).strict(),
  maximize: z.object({ op: z.literal('maximize') }).strict(),
  minimize: z.object({ op: z.literal('minimize') }).strict(),
  restore: z.object({ op: z.literal('restore') }).strict(),
  close: z.object({ op: z.literal('close') }).strict(),
  'title-style': z.object({ op: z.literal('title-style'), style: z.enum(['windows', 'macos']) }).strict(),
  detach: z.object({ op: z.literal('detach') }).strict(),
  reset: z.object({ op: z.literal('reset') }).strict(),
  opacity: z.object({ op: z.literal('opacity'), value: z.number().min(0.15).max(1) }).strict(),
  pass5s: z.object({ op: z.literal('pass5s') }).strict(),
  'toast-event': z.object({
    op: z.literal('toast-event'),
    event: z.enum(['start', 'finish']),
    toastId: z.string().trim().min(1).max(80),
    status: z.enum(['Loading', 'Success', 'Error']),
    text: z.string().trim().min(1).max(4000),
  }).strict(),
  reveal: z.object({ op: z.literal('reveal') }).strict(),
  hide: z.object({ op: z.literal('hide') }).strict(),
} as const;

const operations = Object.keys(operationSchemas) as (keyof typeof operationSchemas)[];
export const controlSchema = z.discriminatedUnion('op', operations.map((op) => operationSchemas[op]) as [
  (typeof operationSchemas)[keyof typeof operationSchemas],
  (typeof operationSchemas)[keyof typeof operationSchemas],
  ...(typeof operationSchemas)[keyof typeof operationSchemas][],
]);

export type PlaygroundOperation = Control['op'];

export interface PlaygroundTool {
  op: PlaygroundOperation;
  label: string;
  example: Control;
}

export interface PlaygroundDefinition {
  key: CatalogEntryKey;
  title: string;
  tools: readonly PlaygroundTool[];
}

const tool = (op: PlaygroundOperation, label: string, example: Control): PlaygroundTool => ({ op, label, example });
const close = tool('close', 'إغلاق النافذة', { op: 'close' });

const definitions: Record<CatalogEntryKey, PlaygroundDefinition> = {
  'csharp-standard': {
    key: 'csharp-standard', title: 'النموذج المستقل',
    tools: [tool('open-extra', 'فتح نسخة إضافية', { op: 'open-extra' }), tool('text', 'إرسال نص تجريبي', { op: 'text', text: 'رسالة من النموذج المستقل' }), close],
  },
  'csharp-modal': {
    key: 'csharp-modal', title: 'الحوار المشروط',
    tools: [tool('result', 'موافق', { op: 'result', result: 'OK' }), tool('result', 'إلغاء', { op: 'result', result: 'Cancel' }), tool('result', 'إعادة المحاولة', { op: 'result', result: 'Retry' }), close],
  },
  'csharp-mdi': {
    key: 'csharp-mdi', title: 'حاوية المستندات المتعددة',
    tools: [tool('mdi-event', 'إضافة مستند', { op: 'mdi-event', event: 'add' }), tool('mdi-event', 'ترتيب متتالي', { op: 'mdi-event', event: 'cascade' }), tool('mdi-event', 'ترتيب أفقي', { op: 'mdi-event', event: 'tile' }), tool('mdi-event', 'تصغير المستند', { op: 'mdi-event', event: 'minimize' }), tool('mdi-event', 'استعادة المستند', { op: 'mdi-event', event: 'restore' }), tool('mdi-event', 'إغلاق الكل', { op: 'mdi-event', event: 'closeAll' }), close],
  },
  'csharp-inherited': {
    key: 'csharp-inherited', title: 'النموذج الموروث',
    tools: [tool('template-toggle', 'تغيير القالب', { op: 'template-toggle' }), tool('open-extra', 'فتح نسخة إضافية', { op: 'open-extra' }), close],
  },
  'csharp-shaped': {
    key: 'csharp-shaped', title: 'النافذة المُشكّلة بلا حدود',
    tools: [tool('shape-radius', 'تجربة استدارة الحواف', { op: 'shape-radius', radius: 22 }), close],
  },
  'electron-native': {
    key: 'electron-native', title: 'نافذة بإطار النظام',
    tools: [tool('pin', 'تثبيت في المقدمة', { op: 'pin', enabled: true }), tool('maximize', 'تكبير', { op: 'maximize' }), tool('minimize', 'تصغير', { op: 'minimize' }), tool('restore', 'استعادة', { op: 'restore' }), close],
  },
  'electron-frameless': {
    key: 'electron-frameless', title: 'شريط عنوان مخصّص',
    tools: [tool('title-style', 'نمط Windows', { op: 'title-style', style: 'windows' }), tool('title-style', 'نمط macOS', { op: 'title-style', style: 'macos' }), tool('minimize', 'تصغير', { op: 'minimize' }), tool('maximize', 'تكبير', { op: 'maximize' }), close],
  },
  'electron-linked': {
    key: 'electron-linked', title: 'نافذة ابنة مرتبطة',
    tools: [tool('reset', 'إعادة ضبط الموقع', { op: 'reset' }), tool('detach', 'فك الارتباط', { op: 'detach' }), close],
  },
  'electron-overlay': {
    key: 'electron-overlay', title: 'طبقة شفافة فوق سطح المكتب',
    tools: [tool('opacity', 'تجربة العتامة', { op: 'opacity', value: 0.6 }), tool('pass5s', 'تمرير النقرات لخمس ثواني', { op: 'pass5s' }), close],
  },
  'electron-worker': {
    key: 'electron-worker', title: 'حالة العامل الخلفي',
    tools: [tool('reveal', 'إظهار نافذة التقدم', { op: 'reveal' }), tool('hide', 'إخفاء النافذة', { op: 'hide' }), close],
  },
  'dialog-message': { key: 'dialog-message', title: 'صناديق الرسائل', tools: [tool('close', 'إغلاق تجربة الرسائل', { op: 'close' })] },
  'dialog-file': { key: 'dialog-file', title: 'حوارات الملفات', tools: [tool('close', 'إغلاق تجربة الملفات', { op: 'close' })] },
  'notify-os': { key: 'notify-os', title: 'إشعارات النظام', tools: [tool('close', 'إغلاق تجربة الإشعار', { op: 'close' })] },
  'toast-inapp': {
    key: 'toast-inapp', title: 'التنبيهات الداخلية',
    tools: [tool('toast-event', 'تسجيل حالة التنبيه', {
      op: 'toast-event', event: 'start', toastId: 'toast-sample', status: 'Loading', text: 'جارٍ التحميل',
    }), close],
  },
};

const allowedOperations = Object.fromEntries(
  Object.entries(definitions).map(([key, definition]) => [key, new Set(definition.tools.map((item) => item.op))]),
) as unknown as Record<CatalogEntryKey, ReadonlySet<PlaygroundOperation>>;

export const PLAYGROUND_REGISTRY: Readonly<Record<CatalogEntryKey, PlaygroundDefinition>> = definitions;

export const homeControlOperations: ReadonlySet<PlaygroundOperation> = new Set(['minimize', 'maximize', 'restore', 'close', 'reveal-worker']);

export const controlSchemaForRole = (role: 'home' | CatalogEntryKey) => controlSchema.superRefine((command, context) => {
  const allowed = role === 'home' ? homeControlOperations : allowedOperations[role];
  if (!allowed.has(command.op)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['op'], message: 'الأمر مش مسموح للدور ده.' });
  }
});

export const playgroundDefinitionSchema = z.object({
  key: z.enum([
    'csharp-standard', 'csharp-modal', 'csharp-mdi', 'csharp-inherited', 'csharp-shaped',
    'electron-native', 'electron-frameless', 'electron-linked', 'electron-overlay', 'electron-worker',
    'dialog-message', 'dialog-file', 'notify-os', 'toast-inapp',
  ]),
  title: z.string().trim().min(1),
  tools: z.array(z.object({
    op: z.string().trim().min(1),
    label: z.string().trim().min(1),
    example: controlSchema,
  }).strict()).min(1),
}).strict();

export const playgroundRegistrySchema = z.record(playgroundDefinitionSchema);
