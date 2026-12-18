import { useState, type ReactNode } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import type { EnvironmentReport } from '../../shared/ipc.types';
import { AssistanceLayout } from './AssistanceLayout';
import { LiveEventLog } from '../components/LiveEventLog';

const sendChromeControl = (op: 'minimize' | 'maximize' | 'close'): void => {
  window.lab.sendControl({ op });
};

const isOverlayVisible = (environment: EnvironmentReport): boolean => {
  if (!environment.compatible) return false;
  const overlay = (navigator as Navigator & {
    windowControlsOverlay?: { visible: boolean };
  }).windowControlsOverlay;
  return overlay?.visible === true;
};

export const WorkbenchLayout = ({
  environment,
  children,
  sidebar,
}: {
  environment: EnvironmentReport;
  children: ReactNode;
  sidebar?: ReactNode;
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [assistanceOpen, setAssistanceOpen] = useState(false);
  const titlebarOverlay = isOverlayVisible(environment);
  const nativeTitlebar = environment.platform === 'darwin';
  const titlebarMode = titlebarOverlay ? 'overlay' : nativeTitlebar ? 'native' : 'fallback';

  return (
    <div className="workbench">
      <header className="workbench__titlebar" data-titlebar-mode={titlebarMode}>
        <div className="workbench__chrome">
          <strong>المختبر التفاعلي</strong>
          <span>{titlebarOverlay ? 'تراكب عناصر النظام' : nativeTitlebar ? 'أزرار النظام الأصلية' : 'شريط عنوان بديل'}</span>
        </div>
        <div className="workbench__chrome" role="group" aria-label="أوامر النافذة">
          <button className="workbench__chrome-button" type="button" onClick={() => setAssistanceOpen(true)}>مساعدة</button>
          {!titlebarOverlay && !nativeTitlebar ? <div className="workbench__system-controls">
            <button className="workbench__chrome-button" type="button" aria-label="تصغير النافذة" onClick={() => sendChromeControl('minimize')}>تصغير</button>
            <button className="workbench__chrome-button" type="button" aria-label="تكبير النافذة أو استعادتها" onClick={() => sendChromeControl('maximize')}>تكبير</button>
            <button className="workbench__chrome-button" type="button" aria-label="إغلاق النافذة" onClick={() => sendChromeControl('close')}>إغلاق</button>
          </div> : null}
        </div>
      </header>
      <div className="workbench__main">
        <button
          className="workbench__chrome-button"
          type="button"
          aria-pressed={sidebarOpen}
          onClick={() => setSidebarOpen((open) => !open)}
        >
          {sidebarOpen ? 'إخفاء القائمة' : 'إظهار القائمة'}
        </button>
        <PanelGroup direction="horizontal" className="workbench__panels">
          {sidebarOpen ? (
            <>
              <Panel defaultSize={24} minSize={18} className="workbench__sidebar">
                {sidebar ?? <nav aria-label="التنقل الرئيسي"><a href="#/">الرئيسية</a></nav>}
              </Panel>
              <PanelResizeHandle className="workbench__resize-handle" aria-label="تغيير حجم القائمة الجانبية" />
            </>
          ) : null}
          <Panel defaultSize={76} minSize={40} className="workbench__content">
            <PanelGroup direction="vertical" className="workbench__content-panels">
              <Panel defaultSize={72} minSize={40} className="workbench__page-panel">{children}</Panel>
              <PanelResizeHandle className="workbench__resize-handle workbench__resize-handle--horizontal" aria-label="تغيير حجم سجل الأحداث" />
              <Panel defaultSize={28} minSize={16} maxSize={55} className="workbench__log-panel">
                <LiveEventLog />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
      <footer className="workbench__statusbar" aria-label="حالة المختبر">
        <span>البيئة: {environment.platform} / {environment.arch}</span>
        <span>Realm: {environment.capabilities.realm === 'native' ? 'جاهز' : 'غير متاح'}</span>
      </footer>
      <AssistanceLayout
        open={assistanceOpen}
        title="مساعدة المختبر"
        onClose={() => setAssistanceOpen(false)}
      >
        <p>هنا هتلاقي دليل التجارب وحالة البيئة بعد استكمال محتوى المختبر.</p>
      </AssistanceLayout>
    </div>
  );
};
