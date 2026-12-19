import { useState } from 'react';
import { Button } from '../../components/ui/button';
import type { FileMode, FileResult } from '../../../shared/ipc.types';

const fileModes: Array<{ value: FileMode; label: string }> = [
  { value: 'open-single', label: 'فتح ملف واحد' },
  { value: 'open-multi', label: 'فتح ملفات متعددة' },
  { value: 'open-dir', label: 'اختيار مجلد' },
  { value: 'save', label: 'اختيار مسار حفظ' },
];

const describeResult = (result: FileResult): string => result.canceled
  ? 'الاختيار اتلغى؛ مفيش مسارات اتبعتت.'
  : `اتحدد ${result.paths.length} مسار؛ التطبيق مش هيقرأ الملفات أو يكتب فيها.`;

export const D02FileDialogs = () => {
  const [mode, setMode] = useState<FileMode>('open-single');
  const [status, setStatus] = useState('اختار وضع الحوار؛ الإلغاء هيرجع نتيجة موحدة من غير تعديل الملفات.');
  const [result, setResult] = useState<FileResult | undefined>();

  const openDialog = async (): Promise<void> => {
    setStatus('حوار الملفات مفتوح؛ استنى اختيار المستخدم.');
    setResult(undefined);
    try {
      const nextResult = await window.lab.openFileDialog({
        mode,
        extensions: ['png', 'jpg', 'txt', 'json'],
      });
      setResult(nextResult);
      setStatus(describeResult(nextResult));
    } catch {
      setStatus('حوار الملفات الأصلي مش متاح؛ مفيش ملف اتقري أو اتكتب.');
    }
  };

  return (
    <section className="interaction-demo" aria-label="تجربة حوارات الملفات">
      <h2>حوارات اختيار الملفات</h2>
      <label className="interaction-demo__field">
        وضع الحوار
        <select value={mode} onChange={(event) => setMode(event.currentTarget.value as FileMode)}>
          {fileModes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <p>الامتدادات المسموح اختيارها: PNG وJPG وTXT وJSON. اختيار المسار مش بيقرأ المحتوى ولا بيكتب ملف.</p>
      <div className="interaction-demo__actions">
        <Button type="button" onClick={() => void openDialog()}>فتح الحوار</Button>
        <Button type="button" variant="secondary" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
      <p role="status" aria-live="polite">{status}</p>
      {result && !result.canceled ? (
        <ul aria-label="المسارات المختارة">
          {result.paths.map((path) => <li className="ltr-isolate" key={path}>{path}</li>)}
        </ul>
      ) : null}
    </section>
  );
};
