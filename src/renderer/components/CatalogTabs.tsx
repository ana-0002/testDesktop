import type { KeyboardEvent } from 'react';
import type { CatalogGroup } from '../../shared/catalog.types';

const tabs: { id: CatalogGroup; label: string }[] = [
  { id: 'winforms', label: 'نوافذ C#' },
  { id: 'electron', label: 'نوافذ Electron' },
  { id: 'interactions', label: 'الرسائل والحوارات والإشعارات' },
];

export const CatalogTabs = ({
  selected,
  onSelect,
}: {
  selected: CatalogGroup;
  onSelect: (group: CatalogGroup) => void;
}) => {
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    const tab = event.currentTarget.closest('[role="tablist"]')
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
    tab?.focus();
    if (tabs[next]) onSelect(tabs[next].id);
  };

  return (
    <div className="catalog-tabs" role="tablist" aria-label="أقسام التجارب" dir="rtl">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          id={`catalog-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={selected === tab.id}
          aria-controls="catalog-tab-panel"
          tabIndex={selected === tab.id ? 0 : -1}
          onClick={() => onSelect(tab.id)}
          onKeyDown={(event) => moveFocus(event, index)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
