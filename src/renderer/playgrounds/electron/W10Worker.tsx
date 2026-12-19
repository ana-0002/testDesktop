import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button';
import type { TaskEvent } from '../../../shared/ipc.types';

export const W10Worker = ({ homeContext = false }: { homeContext?: boolean }) => {
  const [event, setEvent] = useState<TaskEvent | undefined>();

  useEffect(() => window.lab.onWorkerEvent(setEvent), []);

  const start = (): void => window.lab.startWorkerTask();
  const reveal = (): void => window.lab.sendControl({ op: homeContext ? 'reveal-worker' : 'reveal' });

  return (
    <section className="worker-demo" aria-label="تجربة العامل الخلفي">
      <h2>عامل حسابي منفصل</h2>
      <p>التقدم جاي من utilityProcess؛ إظهار النافذة مش بيبدأ المهمة من جديد.</p>
      <progress aria-label="تقدم المهمة" max={100} value={event?.pct ?? 0} />
      <p role="status" aria-live="polite">
        {event ? event.kind === 'error'
          ? `فشلت المهمة عند ${event.pct}%: ${event.reason ?? 'سبب غير معروف'}`
          : event.kind === 'done'
            ? `اكتملت المهمة عند ${event.pct}%. الناتج: ${event.sum ?? '—'}`
            : `المهمة شغالة: ${event.done}/40 (${event.pct}%).`
          : 'مفيش مهمة بدأت لسه.'}
      </p>
      <div className="worker-demo__actions">
        <Button type="button" onClick={start} disabled={event?.kind === 'progress'}>بدء مهمة 40 دفعة</Button>
        <Button type="button" onClick={reveal}>{homeContext ? 'إظهار نافذة الحالة مؤقتًا' : 'إظهار النافذة مؤقتًا'}</Button>
        {homeContext ? null : <Button type="button" onClick={() => window.lab.sendControl({ op: 'hide' })}>إخفاء دلوقتي</Button>}
      </div>
    </section>
  );
};
