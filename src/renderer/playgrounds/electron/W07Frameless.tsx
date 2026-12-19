import { useState } from 'react';
import { Button } from '../../components/ui/button';

export const W07Frameless = () => {
  const [style, setStyle] = useState<'windows' | 'macos'>('windows');
  const [value, setValue] = useState('');

  const chooseStyle = (next: 'windows' | 'macos'): void => {
    window.lab.sendControl({ op: 'title-style', style: next });
    setStyle(next);
  };

  return (
    <section className="frameless-demo" data-title-style={style} aria-label="تجربة شريط العنوان المخصص">
      <header className="frameless-demo__titlebar">
        {style === 'macos' ? (
          <span className="frameless-demo__traffic">
            <Button type="button" className="frameless-demo__traffic-button" aria-label="إغلاق النافذة" onClick={() => window.lab.sendControl({ op: 'close' })}>●</Button>
            <Button type="button" className="frameless-demo__traffic-button" aria-label="تصغير النافذة" onClick={() => window.lab.sendControl({ op: 'minimize' })}>●</Button>
            <Button type="button" className="frameless-demo__traffic-button" aria-label="تكبير النافذة" onClick={() => window.lab.sendControl({ op: 'maximize' })}>●</Button>
          </span>
        ) : null}
        <strong>شريط عنوان مخصص</strong>
        <span className="frameless-demo__drag" aria-hidden="true" />
        {style === 'windows' ? (
          <span className="frameless-demo__window-buttons">
            <Button type="button" aria-label="تصغير النافذة" onClick={() => window.lab.sendControl({ op: 'minimize' })}>−</Button>
            <Button type="button" aria-label="تكبير النافذة" onClick={() => window.lab.sendControl({ op: 'maximize' })}>□</Button>
            <Button type="button" aria-label="إغلاق النافذة" onClick={() => window.lab.sendControl({ op: 'close' })}>×</Button>
          </span>
        ) : null}
      </header>
      <p>بدّل الشكل من غير ما يتعاد إنشاء النافذة أو يضيع النص.</p>
      <label htmlFor="w07-input">نص محفوظ جوه نفس النسخة</label>
      <input id="w07-input" value={value} onChange={(event) => setValue(event.currentTarget.value)} />
      <div className="frameless-demo__actions">
        <Button type="button" aria-pressed={style === 'windows'} onClick={() => chooseStyle('windows')}>نمط Windows</Button>
        <Button type="button" aria-pressed={style === 'macos'} onClick={() => chooseStyle('macos')}>نمط macOS</Button>
        {style === 'macos' ? <Button type="button" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button> : null}
      </div>
    </section>
  );
};
