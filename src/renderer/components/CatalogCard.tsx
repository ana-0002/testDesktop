import type { CatalogEntry } from '../../shared/catalog.types';

export const CatalogCard = ({
  entry,
  onOpen,
}: {
  entry: CatalogEntry;
  onOpen: (entry: CatalogEntry) => void;
}) => (
  <article className="catalog-card">
    <div className="catalog-card__heading">
      <h2>{entry.title}</h2>
      <span className="badge" aria-label={`التصنيف: ${entry.badgeLabel}`}>
        <span aria-hidden="true">{entry.badge === 'simulation' ? '◉' : entry.badge === 'native-window' ? '▣' : entry.badge === 'os-interaction' ? '◇' : '●'}</span>
        <span>{entry.badgeLabel}</span>
      </span>
    </div>
    <p>{entry.summary}</p>
    <button className="button" type="button" onClick={() => onOpen(entry)}>فتح التجربة</button>
  </article>
);
