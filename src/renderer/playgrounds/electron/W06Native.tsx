import { Button } from '../../components/ui/button';
import { useWindowState } from '../../hooks/use-window-state';

export const W06Native = () => {
  const state = useWindowState();

  return (
    <section className="native-window-demo" aria-label="تجربة نافذة النظام الأصلية">
      <header className="native-window-demo__titlebar"><strong>نافذة بإطار النظام</strong><span>التحكم في النافذة من Main</span></header>
      <p>الأزرار بتنفّذ أوامر على BrowserWindow وبتعرض الحالة اللي رجعت من Electron.</p>
      <dl className="native-window-demo__state" aria-live="polite">
        <dt>مثبتة في المقدمة</dt><dd>{state ? state.alwaysOnTop ? 'أيوه' : 'لأ' : 'لسه مفيش قراءة'}</dd>
        <dt>مكبّرة</dt><dd>{state ? state.maximized ? 'أيوه' : 'لأ' : 'لسه مفيش قراءة'}</dd>
        <dt>المقاس المرصود</dt><dd dir="ltr">{state ? `${state.bounds.width} × ${state.bounds.height}` : '—'}</dd>
      </dl>
      <div className="native-window-demo__actions">
        <Button type="button" aria-pressed={state?.alwaysOnTop ?? false} onClick={() => window.lab.sendControl({ op: 'pin', enabled: !state?.alwaysOnTop })}>تبديل التثبيت</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'maximize' })}>تكبير / استعادة</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'minimize' })}>تصغير</Button>
        <Button type="button" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
    </section>
  );
};
