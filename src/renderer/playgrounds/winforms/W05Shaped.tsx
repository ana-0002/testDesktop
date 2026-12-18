import { useEffect, useState, type CSSProperties } from 'react';
import { Button } from '../../components/ui/button';

export const W05Shaped = () => {
  const [radius, setRadius] = useState(22);
  const style = { '--shape-radius': `${radius / 16}rem` } as CSSProperties;

  useEffect(() => {
    document.documentElement.dataset.shapedWindow = 'true';
    return () => { delete document.documentElement.dataset.shapedWindow; };
  }, []);

  const changeRadius = (value: number): void => {
    setRadius(value);
    window.lab.sendControl({ op: 'shape-radius', radius: value });
  };

  return (
    <section className="w05-shaped" style={style} aria-label="تجربة النافذة المُشكّلة">
      <header className="w05-shaped__drag-handle">امسك هنا واسحب النافذة</header>
      <p>النافذة بلا إطار وشفافة، ومنزلق الاستدارة بيحوّل القيمة لوحدة rem.</p>
      <p>دي محاكاة واجهة تعليمية؛ مش كائن WinForms فعلي ومش بتمرر النقر من الزوايا الشفافة.</p>
      <label htmlFor="w05-radius">استدارة الحواف: {radius} / 44</label>
      <input id="w05-radius" type="range" min="0" max="44" step="1" value={radius} onChange={(event) => changeRadius(Number(event.currentTarget.value))} />
      <div className="w05-shaped__actions">
        <Button type="button" onClick={() => changeRadius(0)}>حواف مستقيمة</Button>
        <Button type="button" onClick={() => changeRadius(44)}>أقصى استدارة</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
    </section>
  );
};
