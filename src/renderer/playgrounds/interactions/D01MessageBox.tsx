import { useState } from 'react';
import { Button } from '../../components/ui/button';
import type { MessageReq, MessageResult } from '../../../shared/ipc.types';

const messageTypes: Array<{ value: MessageReq['type']; label: string }> = [
  { value: 'info', label: 'معلومة' },
  { value: 'warning', label: 'تحذير' },
  { value: 'error', label: 'خطأ' },
  { value: 'question', label: 'سؤال' },
];

const resultLabel = (result: MessageResult): string => {
  const labels = ['موافق', 'لأ', 'إلغاء'];
  return `الاختيار الفعلي: ${labels[result.response]}؛ خانة الاختيار ${result.checkboxChecked ? 'متفعّلة' : 'مش متفعّلة'}.`;
};

export const D01MessageBox = () => {
  const [type, setType] = useState<MessageReq['type']>('info');
  const [title, setTitle] = useState('رسالة من المختبر');
  const [message, setMessage] = useState('دي تجربة لصندوق رسالة أصلي من النظام.');
  const [checkboxLabel, setCheckboxLabel] = useState('ما تعرضش الرسالة دي تاني في الجلسة دي');
  const [status, setStatus] = useState('نتيجة الزر وخانة الاختيار هيتسجلوا بعد إغلاق الحوار.');

  const showDialog = async (): Promise<void> => {
    setStatus('الحوار مفتوح؛ النتيجة هتظهر بعد اختيار المستخدم.');
    try {
      const result = await window.lab.showMessage({ type, title, message, checkboxLabel });
      setStatus(resultLabel(result));
    } catch {
      setStatus('الحوار الأصلي مش متاح أو حصل خطأ؛ راجع سجل الأحداث.');
    }
  };

  return (
    <section className="interaction-demo" aria-label="تجربة صندوق الرسالة">
      <h2>صندوق رسالة من النظام</h2>
      <label className="interaction-demo__field">
        نوع الرسالة
        <select value={type} onChange={(event) => setType(event.currentTarget.value as MessageReq['type'])}>
          {messageTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className="interaction-demo__field">
        العنوان
        <input value={title} maxLength={120} onChange={(event) => setTitle(event.currentTarget.value)} />
      </label>
      <label className="interaction-demo__field">
        نص الرسالة
        <textarea value={message} maxLength={4000} rows={3} onChange={(event) => setMessage(event.currentTarget.value)} />
      </label>
      <label className="interaction-demo__field">
        نص خانة الاختيار المؤقتة
        <input value={checkboxLabel} maxLength={120} onChange={(event) => setCheckboxLabel(event.currentTarget.value)} />
      </label>
      <div className="interaction-demo__actions">
        <Button type="button" onClick={() => void showDialog()}>عرض صندوق الرسالة</Button>
        <Button type="button" variant="secondary" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
      <p role="status" aria-live="polite">{status}</p>
    </section>
  );
};
