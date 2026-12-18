import type { BrowserWindowConstructorOptions } from 'electron';
import type { CatalogEntryKey } from '../src/shared/ipc.types';
import { WINDOWS_CATALOG } from '../src/shared/windows-catalog';
import type { UniquenessPolicy } from '../src/shared/catalog.types';

export interface AllowedUI {
  title: string;
  uniquenessPolicy: UniquenessPolicy;
  parentToMain: boolean;
  options: Pick<BrowserWindowConstructorOptions, 'frame' | 'transparent' | 'resizable' | 'modal' | 'show' | 'alwaysOnTop'>;
}

const entries = new Map(WINDOWS_CATALOG.map((entry) => [entry.key, entry]));

export const ALLOWED_UI: Readonly<Record<CatalogEntryKey, AllowedUI>> = Object.fromEntries(
  WINDOWS_CATALOG.map((entry) => {
    const options = { ...entry.defaultOptions };
    return [entry.key, {
      title: entry.title,
      uniquenessPolicy: entry.uniquenessPolicy,
      parentToMain: options.modal === true || entry.key === 'electron-linked' || entry.group === 'interactions',
      options: {
        frame: options.frame ?? true,
        transparent: options.transparent ?? false,
        resizable: options.resizable ?? true,
        ...(options.modal === undefined ? {} : { modal: options.modal }),
        show: options.show ?? true,
        alwaysOnTop: options.alwaysOnTop ?? false,
      },
    } satisfies AllowedUI];
  }),
) as Record<CatalogEntryKey, AllowedUI>;

export interface SlotSelection {
  slot: string;
  reuseExisting: boolean;
}

export const selectWindowSlot = (
  key: CatalogEntryKey,
  parentId: number,
  instanceNumber: number,
  occupiedSlots: ReadonlyMap<string, number>,
): SlotSelection => {
  const policy = ALLOWED_UI[key].uniquenessPolicy;
  if (policy === 'multi-instance') {
    return { slot: `${key}:instance:${instanceNumber}`, reuseExisting: false };
  }
  if (policy === 'single-per-parent') {
    const slot = `${key}:parent:${parentId}`;
    return { slot, reuseExisting: occupiedSlots.has(slot) };
  }
  if (policy === 'multi-template-pair') {
    const availableIndex = [0, 1].find((index) => !occupiedSlots.has(`${key}:pair:${index}`));
    const index = availableIndex ?? 0;
    const slot = `${key}:pair:${index}`;
    return { slot, reuseExisting: availableIndex === undefined };
  }
  const slot = policy === 'stateless-action' ? `${key}:action` : `${key}:singleton`;
  return { slot, reuseExisting: occupiedSlots.has(slot) };
};

export const getCatalogTitle = (key: CatalogEntryKey): string => entries.get(key)?.title ?? ALLOWED_UI[key].title;
