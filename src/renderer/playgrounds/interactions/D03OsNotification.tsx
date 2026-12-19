import { useState } from 'react';
import { Button } from '../../components/ui/button';
import type { Notice } from '../../../shared/ipc.types';

const iconOptions: Array<{ value: Notice['iconKey']; label: string }> = [
  { value: 'lab', label: 'المختبر' },
  { value: 'info', label: 'معلومة' },
  { value: 'alert', label: 'تنبيه' },
];

export const D03OsNotification = () => {
  const [title, setTitle] = useState('إشعار من المختبر');
  const [body, setBody] = useState('ده طلب إشعار أصلي؛ الظهور الفعلي بيتحدد من النظام.');
  const [iconKey, setIconKey] = useState<Notice['iconKey']>('lab');
  const [status, setStatus] = useState('النتيجة الفعلية هتظهر في سجل الأحداث، ومش هنفترض إن النظام عرض الإشعار.');

  const send = (): void => {
    window.lab.sendNotification({ title, body, iconKey });
    setStatus('طلب الإشعار اتبعت لـMain؛ راجع السجل عشان تعرف إذا ظهر أو اتعلن إنه غير مدعوم.');
  };

  return (
    <section className="interaction-demo" aria-label="تجربة إشعار النظام">
      <h2>إشعار نظام أصلي</h2>
      <label className="interaction-demo__field">
        عنوان الإشعار
        <input value={title} maxLength={120} onChange={(event) => setTitle(event.currentTarget.value)} />
      </label>
      <label className="interaction-demo__field">
        نص الإشعار
        <textarea value={body} maxLength={1000} rows={3} onChange={(event) => setBody(event.currentTarget.value)} />
      </label>
      <label className="interaction-demo__field">
        الأيقونة المحلية
        <select value={iconKey} onChange={(event) => setIconKey(event.currentTarget.value as Notice['iconKey'])}>
          {iconOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <div className="interaction-demo__actions">
        <Button type="button" onClick={send}>طلب إشعار النظام</Button>
        <Button type="button" variant="secondary" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
      <p role="status" aria-live="polite">{status}</p>
    </section>
  );
};
