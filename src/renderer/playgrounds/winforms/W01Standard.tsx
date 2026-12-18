import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/button';

export const W01Standard = () => {
  const [text, setText] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (value) window.lab.sendControl({ op: 'text', text: value });
  };

  return (
    <section className="winforms-simulation" aria-label="تجربة النموذج المستقل">
      <h2>نموذج مستقل</h2>
      <p>كل نسخة بتشتغل لوحدها، وتقدر تبعت نص عربي أو رموز زي C# لسجل الأحداث.</p>
      <form className="winforms-simulation__form" onSubmit={submit}>
        <label htmlFor="w01-message">النص اللي هيتسجل</label>
        <textarea id="w01-message" value={text} maxLength={2000} onChange={(event) => setText(event.currentTarget.value)} />
        <Button type="submit" disabled={!text.trim()}>إرسال النص</Button>
      </form>
      <Button type="button" onClick={() => window.lab.sendControl({ op: 'open-extra' })}>فتح نسخة إضافية</Button>
    </section>
  );
};
