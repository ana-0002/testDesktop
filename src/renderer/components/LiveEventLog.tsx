import { useEffect, useRef, useState } from 'react';
import type { LogEntry } from '../../shared/ipc.types';

const MAX_VISIBLE_ENTRIES = 500;

const displayTime = (timestamp: string): string => {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleTimeString('ar-EG');
};

export const LiveEventLog = () => {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => window.lab.onConsoleLog((entry) => {
    setEntries((current) => [...current, entry].slice(-MAX_VISIBLE_ENTRIES));
  }), []);

  useEffect(() => {
    if (autoScroll && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [autoScroll, entries]);

  return (
    <section className="live-event-log" aria-label="سجل الأحداث الحي">
      <header className="live-event-log__header">
        <h2>سجل الأحداث</h2>
        <label>
          <input type="checkbox" checked={autoScroll} onChange={(event) => setAutoScroll(event.currentTarget.checked)} />
          تمرير تلقائي
        </label>
        <button className="button" type="button" onClick={() => setEntries([])}>مسح السجل</button>
      </header>
      <ol ref={listRef} className="live-event-log__entries" aria-live="polite" aria-relevant="additions text">
        {entries.map((entry) => (
          <li key={entry.id} className="live-event-log__entry">
            <time dateTime={entry.ts} dir="ltr">{displayTime(entry.ts)}</time>
            <bdi dir="ltr">#{entry.reqId}</bdi>
            <bdi className="ltr-isolate">{entry.source}</bdi>
            <bdi className="ltr-isolate">{entry.type}</bdi>
            <span className="live-event-log__text">{entry.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
