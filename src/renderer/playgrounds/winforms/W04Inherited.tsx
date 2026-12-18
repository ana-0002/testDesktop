import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/button';
import type { BaseTemplate, Control } from '../../../shared/ipc.types';

export const W04Inherited = () => {
  const [template, setTemplate] = useState<BaseTemplate>('classic');
  const [content, setContent] = useState('');
  const revision = useRef(0);

  useEffect(() => {
    let active = true;
    const unsubscribe = window.lab.onWindowCommand((command: Control) => {
      if (command.op !== 'template-toggle') return;
      revision.current += 1;
      setTemplate((current) => current === 'classic' ? 'modern-base' : 'classic');
    });
    window.lab.getInheritedTemplate().then((value) => {
      if (active && revision.current === 0) setTemplate(value);
    }).catch(() => undefined);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <section className="winforms-simulation inherited-form" data-template={template} aria-label="تجربة النموذج الموروث">
      <header className="inherited-form__fixed">موروث من BaseForm — الرأس ثابت</header>
      <div className="inherited-form__content">
        <label htmlFor="w04-content">محتوى مستقل للنسخة دي</label>
        <textarea id="w04-content" value={content} onChange={(event) => setContent(event.currentTarget.value)} />
      </div>
      <footer className="inherited-form__fixed">موروث من BaseForm — التذييل ثابت</footer>
      <Button type="button" onClick={() => window.lab.sendControl({ op: 'template-toggle' })}>تبديل القالب لكل النسخ</Button>
      <Button type="button" onClick={() => window.lab.sendControl({ op: 'open-extra' })}>فتح نسخة إضافية</Button>
    </section>
  );
};
