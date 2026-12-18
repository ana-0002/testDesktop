import { describe, expect, it, vi } from 'vitest';
import { EventLogger } from '../../electron/event-logger';

describe('سجل الأحداث في الذاكرة', () => {
  it('بيتحقق من السطر وبيحتفظ بآخر 500 حدث بس', () => {
    const publish = vi.fn();
    const logger = new EventLogger(publish);
    for (let index = 0; index < 501; index += 1) logger.log('W01:1', 'form.text', `حدث ${index}`);

    const entries = logger.snapshot();
    expect(entries).toHaveLength(500);
    expect(entries[0].reqId).toBe('2');
    expect(entries[499].text).toBe('حدث 500');
    expect(publish).toHaveBeenCalledTimes(501);
    expect(entries[0].ts).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
