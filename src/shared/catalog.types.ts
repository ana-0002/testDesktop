import { z } from 'zod';
import { CATALOG_KEYS, INTERACTION_KEYS } from './ipc.types';
import type { CatalogEntryKey } from './ipc.types';

export type CatalogGroup = 'winforms' | 'electron' | 'interactions';
export type BadgeKind = 'simulation' | 'native-window' | 'os-interaction' | 'inapp-ui';
export type UniquenessPolicy = 'multi-instance' | 'single-per-parent' | 'multi-template-pair' | 'singleton-focus' | 'stateless-action';
export type { CatalogEntryKey, InteractionKey } from './ipc.types';

export interface CodeSample {
  layer: 'WinForms' | 'Main' | 'Renderer' | 'React' | 'utilityProcess';
  code: string;
}

export interface CatalogEntry {
  id: string;
  key: CatalogEntryKey;
  group: CatalogGroup;
  title: string;
  subtitle: string;
  badge: BadgeKind;
  badgeLabel: string;
  summary: string;
  overview: string;
  simulationBoundary?: string;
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
  controls: string[];
  codeComparison: {
    csharp: CodeSample;
    typescript: CodeSample;
  };
}

export const catalogEntrySchema = z.object({
  id: z.string().regex(/^(W0[1-9]|W10|D0[1-4])$/),
  key: z.union([
    z.enum(CATALOG_KEYS),
    z.enum(INTERACTION_KEYS),
  ]),
  group: z.enum(['winforms', 'electron', 'interactions']),
  title: z.string().trim().min(1),
  subtitle: z.string().trim().min(1),
  badge: z.enum(['simulation', 'native-window', 'os-interaction', 'inapp-ui']),
  badgeLabel: z.string().trim().min(1),
  summary: z.string().trim().min(1).max(180),
  overview: z.string().trim().min(1),
  simulationBoundary: z.string().optional(),
  useCases: z.array(z.object({ app: z.string().trim().min(1), note: z.string().trim().min(1) }).strict()).min(1),
  defaultOptions: z.object({
    frame: z.boolean().optional(),
    transparent: z.boolean().optional(),
    resizable: z.boolean().optional(),
    modal: z.boolean().optional(),
    show: z.boolean().optional(),
    alwaysOnTop: z.boolean().optional(),
  }).strict(),
  uniquenessPolicy: z.enum(['multi-instance', 'single-per-parent', 'multi-template-pair', 'singleton-focus', 'stateless-action']),
  controls: z.array(z.string().trim().min(1)),
  codeComparison: z.object({
    csharp: z.object({ layer: z.literal('WinForms'), code: z.string().trim().min(1) }).strict(),
    typescript: z.object({ layer: z.enum(['Main', 'Renderer', 'React', 'utilityProcess']), code: z.string().trim().min(1) }).strict(),
  }).strict(),
}).strict();

export const windowsCatalogSchema = z.array(catalogEntrySchema).length(14).superRefine((entries, context) => {
  const ids = new Set<string>();
  const keys = new Set<string>();
  entries.forEach((entry, index) => {
    if (ids.has(entry.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, 'id'], message: 'معرّف كتالوج مكرر.' });
    if (keys.has(entry.key)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, 'key'], message: 'مفتاح كتالوج مكرر.' });
    ids.add(entry.id);
    keys.add(entry.key);
  });
});
