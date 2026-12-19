import { useMemo, useState } from 'react';
import { CatalogTabs } from '../components/CatalogTabs';
import { CatalogCard } from '../components/CatalogCard';
import { Dialog } from '../components/ui/dialog';
import { WINDOWS_CATALOG } from '../../shared/windows-catalog';
import type { CatalogEntry, CatalogGroup } from '../../shared/catalog.types';
import { W10Worker } from '../playgrounds/electron/W10Worker';

export const HomePage = ({ previewOnly = false }: { previewOnly?: boolean }) => {
  const [selectedGroup, setSelectedGroup] = useState<CatalogGroup>('winforms');
  const [selectedEntry, setSelectedEntry] = useState<CatalogEntry | undefined>();
  const entries = useMemo(
    () => WINDOWS_CATALOG.filter((entry) => entry.group === selectedGroup),
    [selectedGroup],
  );

  const openEntry = (entry: CatalogEntry): void => {
    window.lab.openWindow(entry.key);
    setSelectedEntry(entry);
  };

  return (
    <section className="home-page">
      {previewOnly ? (
        <p className="preview-notice" role="status">
          دي معاينة تطوير محلية بس؛ البيئة مش مؤهلة للإصدار وRealm وكل قدرة غير متحققة هتفضل معلنة بوضوح.
        </p>
      ) : null}
      <header className="home-page__header">
        <h1>استكشف تجارب النوافذ والتفاعلات</h1>
        <p>اختار تجربة عشان تفتحها أو تقارن تنفيذها النظري بين WinForms وElectron.</p>
      </header>
      <CatalogTabs selected={selectedGroup} onSelect={setSelectedGroup} />
      <div id="catalog-tab-panel" role="tabpanel" aria-labelledby={`catalog-tab-${selectedGroup}`} className="catalog-grid">
        {entries.map((entry) => <CatalogCard key={entry.id} entry={entry} onOpen={openEntry} />)}
      </div>
      <Dialog
        open={Boolean(selectedEntry)}
        title={selectedEntry?.title ?? 'تفاصيل التجربة'}
        onClose={() => setSelectedEntry(undefined)}
      >
        {selectedEntry ? (
          <div className="catalog-details">
            {selectedEntry.key === 'electron-worker' ? <W10Worker homeContext /> : null}
            <p>{selectedEntry.overview}</p>
            {selectedEntry.simulationBoundary ? <p>{selectedEntry.simulationBoundary}</p> : null}
            <ul>{selectedEntry.controls.map((control) => <li key={control}>{control}</li>)}</ul>
            <div className="code-compare">
              <section>
                <h3>C# WinForms</h3>
                <pre><code className="ltr-isolate">{selectedEntry.codeComparison.csharp.code}</code></pre>
              </section>
              <section>
                <h3>Electron / TypeScript</h3>
                <pre><code className="ltr-isolate">{selectedEntry.codeComparison.typescript.code}</code></pre>
              </section>
            </div>
          </div>
        ) : null}
      </Dialog>
    </section>
  );
};
