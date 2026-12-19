import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { useWindowState } from '../../hooks/use-window-state';

export const W09Overlay = () => {
  const [opacity, setOpacity] = useState(85);
  const state = useWindowState();

  const changeOpacity = (value: number): void => {
    setOpacity(value);
    window.lab.sendControl({ op: 'opacity', value: value / 100 });
  };

  return (
    <section className="overlay-demo" aria-label="تجربة الطبقة الشفافة">
      <h2>طبقة شفافة فوق سطح المكتب</h2>
      <p>العتامة غير تمرير النقرات؛ قدرة المرور بتتحدد من Main حسب تأهيل المنصة ومش بنعتبر الطلب نجاح قبل الرد.</p>
      <label htmlFor="w09-opacity">العتامة: {opacity}%</label>
      <input id="w09-opacity" type="range" min="15" max="100" value={opacity} onChange={(event) => changeOpacity(Number(event.currentTarget.value))} />
      <p>النتيجة المرصودة: {state?.note ?? 'غيّر العتامة أو اطلب فحص تمرير النقرات.'}</p>
      <div className="overlay-demo__actions">
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'pass5s' })}>طلب تمرير النقرات 5 ثواني</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
    </section>
  );
};
