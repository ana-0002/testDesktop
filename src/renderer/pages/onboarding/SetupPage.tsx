import { useState, type FormEvent } from 'react';
import { useTheme } from '../../theme/theme-provider';

export const SetupPage = ({ onComplete }: { onComplete: (learnerAlias: string) => void }) => {
  const { theme, style, setTheme, setStyle } = useTheme();
  const [learnerAlias, setLearnerAlias] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onComplete(learnerAlias.trim().slice(0, 80));
  };

  return (
    <form className="special-flow__content" aria-labelledby="setup-title" onSubmit={submit}>
      <h1 id="setup-title">الإعداد الأولي</h1>
      <p>اختار شكل الواجهة واكتب اسم عرض اختياري للجلسة. ما تكتبش بيانات سرية.</p>
      <label>
        <span>اسم العرض</span>
        <input
          autoComplete="off"
          maxLength={80}
          value={learnerAlias}
          onChange={(event) => setLearnerAlias(event.currentTarget.value)}
        />
      </label>
      <label>
        <span>الوضع</span>
        <select value={theme} onChange={(event) => setTheme(event.currentTarget.value as typeof theme)}>
          <option value="light">فاتح</option>
          <option value="dark">داكن</option>
        </select>
      </label>
      <label>
        <span>النمط الهيكلي</span>
        <select value={style} onChange={(event) => setStyle(event.currentTarget.value as typeof style)}>
          <option value="winforms-classic">كلاسيكي</option>
          <option value="electron-modern">حديث</option>
          <option value="compact-workbench">مكثف</option>
          <option value="high-clarity">وضوح عالي</option>
        </select>
      </label>
      <p role="note">تفضيلات الشكل بتتطبق دلوقتي؛ حفظها في Realm مش هيتفعل قبل تأهيل التخزين على كل هدف.</p>
      <button type="submit" className="button">افتح مساحة العمل</button>
    </form>
  );
};
