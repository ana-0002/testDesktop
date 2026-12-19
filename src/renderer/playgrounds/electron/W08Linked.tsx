import { Button } from '../../components/ui/button';
import { useWindowState } from '../../hooks/use-window-state';

export const W08Linked = () => {
  const state = useWindowState();

  return (
    <section className="linked-window-demo" aria-label="تجربة النافذة الابنة المرتبطة">
      <h2>نافذة أم وابنة</h2>
      <p>Electron بيحاول يحافظ على علاقة الأم والابنة. مزامنة الموقع الفعلية محتاجة تحقق على هدف التشغيل.</p>
      <p role="status" aria-live="polite">{state?.note ?? (state?.linked ? 'النافذة مرتبطة بالأم.' : 'مستني حالة الارتباط من Main.')}</p>
      <dl>
        <dt>علاقة النافذة بالأم</dt><dd>{state?.linked ? 'مرتبطة' : 'غير مرتبطة'}</dd>
        <dt>قدرة تتبع الموقع</dt><dd>{state?.capability ?? 'لسه مفيش نتيجة'}</dd>
        {state ? <><dt>الموقع المرصود</dt><dd dir="ltr">{state.bounds.x}, {state.bounds.y}</dd></> : null}
      </dl>
      <div className="linked-window-demo__actions">
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'reset' })}>إعادة ضبط الموقع النسبي</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'detach' })}>فك الارتباط</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
    </section>
  );
};
