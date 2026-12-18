import { randomUUID } from 'node:crypto';
import { logEntrySchema } from '../src/shared/ipc.schemas';
import type { LogEntry } from '../src/shared/ipc.types';

const MAX_ENTRIES = 500;

export class EventLogger {
  private readonly recentEntries: LogEntry[] = [];
  private nextRequestId = 1;

  public constructor(private readonly publish: (entry: LogEntry) => void) {}

  public log(source: string, type: string, text: string, reqId?: string): LogEntry {
    const entry = logEntrySchema.parse({
      id: randomUUID(),
      ts: new Date().toISOString(),
      reqId: reqId ?? String(this.nextRequestId++),
      source: source.slice(0, 80),
      type: type.slice(0, 80),
      text: text.slice(0, 4000),
    });
    this.recentEntries.push(entry);
    if (this.recentEntries.length > MAX_ENTRIES) this.recentEntries.shift();
    this.publish(entry);
    return entry;
  }

  public snapshot(): readonly LogEntry[] {
    return this.recentEntries.map((entry) => ({ ...entry }));
  }
}
