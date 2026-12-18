import { z } from 'zod';
import { CATALOG_KEYS } from './ipc.types';

const text = (max: number) => z.string().trim().min(1).max(max);

export const catalogKeySchema = z.enum(CATALOG_KEYS);

export const controlSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('open-extra') }).strict(),
  z.object({ op: z.literal('text'), text: text(2000) }).strict(),
  z.object({ op: z.literal('result'), result: z.enum(['OK', 'Cancel', 'Retry']) }).strict(),
  z.object({ op: z.literal('mdi-event'), event: z.enum(['add', 'cascade', 'tile', 'minimize', 'restore', 'closeAll']) }).strict(),
  z.object({ op: z.literal('template-toggle') }).strict(),
  z.object({ op: z.literal('shape-radius'), radius: z.number().min(0).max(44) }).strict(),
  z.object({ op: z.literal('pin'), enabled: z.boolean() }).strict(),
  z.object({ op: z.enum(['maximize', 'minimize', 'restore', 'close']) }).strict(),
  z.object({ op: z.literal('title-style'), style: z.enum(['windows', 'macos']) }).strict(),
  z.object({ op: z.enum(['detach', 'reset']) }).strict(),
  z.object({ op: z.literal('opacity'), value: z.number().min(0).max(1) }).strict(),
  z.object({ op: z.literal('pass5s') }).strict(),
  z.object({ op: z.enum(['reveal', 'hide']) }).strict(),
]);

export const messageRequestSchema = z.object({
  type: z.enum(['info', 'warning', 'error', 'question']),
  title: text(120),
  message: text(4000),
  checkboxLabel: text(120),
}).strict();

export const messageResultSchema = z.object({
  response: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  buttonLabel: z.enum(['Yes', 'No', 'Cancel']),
  checkboxChecked: z.boolean(),
}).strict();

export const fileRequestSchema = z.object({
  mode: z.enum(['open-single', 'open-multi', 'open-dir', 'save']),
  extensions: z.array(z.enum(['png', 'jpg', 'txt', 'json'])).max(8).optional(),
  defaultPath: text(240).optional(),
}).strict();

export const fileResultSchema = z.union([
  z.object({ canceled: z.literal(true), paths: z.tuple([]) }).strict(),
  z.object({ canceled: z.literal(false), paths: z.tuple([z.string().min(1)]).rest(z.string().min(1)) }).strict(),
]);

export const noticeSchema = z.object({
  title: text(120),
  body: text(1000),
  iconKey: z.enum(['lab', 'info', 'alert']),
}).strict();

export const taskCommandSchema = z.object({ op: z.enum(['start', 'status']) }).strict();

export const taskEventSchema = z.object({
  kind: z.enum(['progress', 'done', 'error']),
  jobId: z.string().min(1).max(80),
  done: z.number().int().min(0),
  total: z.number().int().min(0),
  pct: z.number().min(0).max(100),
  reason: z.string().max(500).optional(),
}).strict();

export const logEntrySchema = z.object({
  id: z.string().min(1).max(80),
  ts: z.string().datetime(),
  reqId: z.string().min(1).max(80),
  source: text(80),
  type: text(80),
  text: z.string().max(4000),
}).strict();

export const onboardingActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('accept-terms') }).strict(),
  z.object({ action: z.literal('continue-login') }).strict(),
  z.object({ action: z.literal('complete-setup'), learnerAlias: text(80).optional() }).strict(),
  z.object({ action: z.literal('retry-environment') }).strict(),
]);

export const internalOnboardingRequestSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('get-state') }).strict(),
  z.object({ op: z.literal('advance'), action: onboardingActionSchema }).strict(),
]);

export const environmentReportSchema = z.object({
  platform: z.string().min(1).max(32),
  arch: z.string().min(1).max(32),
  osRelease: z.string().max(120),
  electronVersion: z.string().max(32),
  chromiumVersion: z.string().max(32),
  nodeVersion: z.string().max(32),
  displaySession: z.enum(['x11', 'wayland', 'unknown', 'not-applicable']),
  capabilities: z.object({
    notifications: z.enum(['native', 'simulated', 'unavailable']),
    transparency: z.enum(['native', 'simulated', 'unavailable']),
    realm: z.enum(['native', 'unavailable']),
  }).strict(),
  compatible: z.boolean(),
  incompatibilityReasons: z.array(z.string().max(500)).max(32),
}).strict();

export const appStateSnapshotSchema = z.object({
  state: z.enum(['boot', 'environment-check', 'terms', 'login', 'setup', 'workbench', 'failure']),
  env: environmentReportSchema,
  preferences: z.object({
    theme: z.enum(['light', 'dark']),
    style: z.enum(['winforms-classic', 'electron-modern', 'compact-workbench', 'high-clarity']),
    dir: z.enum(['rtl', 'ltr']),
  }).strict(),
  onboarding: z.object({
    termsAccepted: z.boolean(),
    setupCompleted: z.boolean(),
    learnerAlias: z.string().max(80),
  }).strict(),
}).strict();

export const requestSchemas = {
  'window:open': z.object({ key: catalogKeySchema }).strict(),
  'window:control': controlSchema,
  'dialog:message': messageRequestSchema,
  'dialog:file': fileRequestSchema,
  'notify:os': noticeSchema,
  'worker:task': taskCommandSchema,
} as const;
