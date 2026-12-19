import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CodeCompare } from '../components/CodeCompare';
import { Button } from '../components/ui/button';
import { PLAYGROUND_REGISTRY } from '../../shared/playground-registry';
import { WINDOWS_CATALOG } from '../../shared/windows-catalog';
import type { CatalogEntry } from '../../shared/catalog.types';
import type { CatalogEntryKey, Control } from '../../shared/ipc.types';
import { UnknownWindowView } from './UnknownWindowView';
import { W01Standard } from '../playgrounds/winforms/W01Standard';
import { W02Modal } from '../playgrounds/winforms/W02Modal';
import { W03MdiContainer } from '../playgrounds/winforms/W03MdiContainer';
import { W04Inherited } from '../playgrounds/winforms/W04Inherited';
import { W05Shaped } from '../playgrounds/winforms/W05Shaped';
import { W06Native } from '../playgrounds/electron/W06Native';
import { W07Frameless } from '../playgrounds/electron/W07Frameless';
import { W08Linked } from '../playgrounds/electron/W08Linked';
import { W09Overlay } from '../playgrounds/electron/W09Overlay';
import { W10Worker } from '../playgrounds/electron/W10Worker';
import { D01MessageBox } from '../playgrounds/interactions/D01MessageBox';
import { D02FileDialogs } from '../playgrounds/interactions/D02FileDialogs';
import { D03OsNotification } from '../playgrounds/interactions/D03OsNotification';
import { D04Toasts } from '../playgrounds/interactions/D04Toasts';

const LivePlayground = ({ entry }: { entry: CatalogEntry }) => {
  const definition = PLAYGROUND_REGISTRY[entry.key];
  const [message, setMessage] = useState('اختار أداة؛ حالة التنفيذ هتظهر في سجل الأحداث بعد ما Main يرد.');
  const tools = useMemo(() => definition.tools, [definition]);

  useEffect(() => window.lab.onWindowCommand((command) => {
    setMessage(`وصل أمر ${command.op} من Main؛ التحديث المحلي تابع للتجربة دي بس.`);
  }), []);

  const run = (command: Control): void => {
    window.lab.sendControl(command);
    setMessage(`اترسل طلب ${command.op}، ولسه النتيجة الفعلية بتتسجل في Main.`);
  };

  const runTool = (command: Control): void => {
    if (command.op === 'open-extra') {
      window.lab.sendControl(command);
      setMessage('اتطلب فتح نسخة إضافية، ونتيجة التحميل هتظهر في سجل الأحداث.');
      return;
    }
    run(command);
  };

  return (
    <section className="live-playground" aria-label="أدوات التجربة الحية">
      <h2>جرّب التفاعل</h2>
      <p>الأوامر بتعدّي من Main بعد التحقق؛ مفيش تغيير بصري بيتحسب نجاح قبل قراءة النتيجة.</p>
      <div className="live-playground__tools">
        {tools.map((item, index) => (
          <Button key={`${item.op}-${index}`} type="button" onClick={() => runTool(item.example)}>
            {item.label}
          </Button>
        ))}
      </div>
      <p role="status" aria-live="polite">{message}</p>
    </section>
  );
};

export const DynamicWindowPage = () => {
  const { key } = useParams<{ key: string }>();
  const entry = WINDOWS_CATALOG.find((item) => item.key === key);
  if (!entry || !Object.prototype.hasOwnProperty.call(PLAYGROUND_REGISTRY, key as CatalogEntryKey)) {
    return <UnknownWindowView />;
  }

  const isWinFormsSimulation = ['csharp-standard', 'csharp-modal', 'csharp-mdi', 'csharp-inherited', 'csharp-shaped'].includes(entry.key);
  const isElectronWindow = ['electron-native', 'electron-frameless', 'electron-linked', 'electron-overlay', 'electron-worker'].includes(entry.key);
  const isDedicatedInteraction = ['dialog-message', 'dialog-file', 'notify-os', 'toast-inapp'].includes(entry.key);
  const isShapedWindow = entry.key === 'csharp-shaped';
  const simulation = (() => {
    switch (entry.key) {
      case 'csharp-standard': return <W01Standard />;
      case 'csharp-modal': return <W02Modal />;
      case 'csharp-mdi': return <W03MdiContainer />;
      case 'csharp-inherited': return <W04Inherited />;
      case 'csharp-shaped': return <W05Shaped />;
      case 'electron-native': return <W06Native />;
      case 'electron-frameless': return <W07Frameless />;
      case 'electron-linked': return <W08Linked />;
      case 'electron-overlay': return <W09Overlay />;
      case 'electron-worker': return <W10Worker />;
      case 'dialog-message': return <D01MessageBox />;
      case 'dialog-file': return <D02FileDialogs />;
      case 'notify-os': return <D03OsNotification />;
      case 'toast-inapp': return <D04Toasts />;
      default: return null;
    }
  })();

  return (
    <main className="dynamic-window-page" dir="rtl">
      {!isShapedWindow ? <header className="dynamic-window-page__header">
        <p>المختبر التفاعلي لنوافذ سطح المكتب</p>
        <h1>{entry.title}</h1>
        <span className="badge" aria-label={`التصنيف: ${entry.badgeLabel}`}>
          <span aria-hidden="true">{entry.badge === 'simulation' ? '◉' : entry.badge === 'native-window' ? '▣' : entry.badge === 'os-interaction' ? '◇' : '●'}</span>
          <span>{entry.badgeLabel}</span>
        </span>
        <p>{entry.overview}</p>
        {entry.simulationBoundary ? <p>{entry.simulationBoundary}</p> : null}
      </header> : null}

      {!isShapedWindow ? <section className="dynamic-window-page__use-cases" aria-labelledby="use-cases-title">
        <h2 id="use-cases-title">أمثلة استخدام</h2>
        <ul>
          {entry.useCases.map((useCase) => (
            <li key={`${useCase.app}-${useCase.note}`}><strong>{useCase.app}:</strong> {useCase.note}</li>
          ))}
        </ul>
      </section> : null}

      {isWinFormsSimulation || isElectronWindow
        ? <section className="live-playground" aria-label="أدوات التجربة الحية">{simulation}</section>
        : isDedicatedInteraction ? simulation : <LivePlayground entry={entry} />}
      {!isShapedWindow ? <CodeCompare entry={entry} /> : null}
    </main>
  );
};
