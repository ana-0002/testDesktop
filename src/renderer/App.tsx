import { useEffect, useReducer, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { initialAppMachineSnapshot, reduceAppMachine } from './state/app-machine';
import { ThemeProvider } from './theme/theme-provider';
import { ThemeDock } from './theme/theme-dock';
import { SpecialFlowLayout } from './layouts/SpecialFlowLayout';
import { WorkbenchLayout } from './layouts/WorkbenchLayout';
import { HomePage } from './pages/HomePage';
import { DynamicWindowPage } from './pages/DynamicWindowPage';
import { UnknownWindowView } from './pages/UnknownWindowView';

const stateLabels = {
  boot: 'جاري تشغيل المختبر',
  'environment-check': 'جاري فحص البيئة',
  terms: 'الشروط والأحكام',
  login: 'تسجيل الدخول',
  setup: 'الإعداد الأولي',
  workbench: 'مساحة العمل',
  failure: 'تعذر تشغيل المختبر',
} as const;

const Home = () => {
  const [machine, dispatch] = useReducer(reduceAppMachine, initialAppMachineSnapshot);
  const [developmentPreview, setDevelopmentPreview] = useState(false);

  useEffect(() => {
    dispatch({ type: 'check-environment' });
    window.lab.getAppBootState()
      .then((snapshot) => dispatch({ type: 'restore', snapshot }))
      .catch(() => dispatch({
        type: 'fail',
        reason: 'خدمة الإقلاع غير متاحة. راجع سجل التشغيل أو أعد المحاولة بعد تجهيز البيئة.',
      }));
  }, []);

  const retryEnvironment = (): void => {
    dispatch({ type: 'retry' });
    window.lab.advanceOnboarding({ action: 'retry-environment' })
      .then((snapshot) => dispatch({ type: 'restore', snapshot }))
      .catch(() => dispatch({ type: 'fail', reason: 'فشلت إعادة فحص البيئة.' }));
  };

  const reasons = machine.environment?.incompatibilityReasons ?? [];

  if (developmentPreview && machine.environment) {
    return (
      <WorkbenchLayout environment={machine.environment}>
        <HomePage previewOnly />
      </WorkbenchLayout>
    );
  }

  if (machine.state === 'workbench' && machine.environment) {
    return (
      <WorkbenchLayout environment={machine.environment}>
        <HomePage />
      </WorkbenchLayout>
    );
  }

  return (
    <SpecialFlowLayout>
      <main className="special-flow" dir="rtl">
        <header className="special-flow__header">
          <p>المختبر التفاعلي لنوافذ سطح المكتب</p>
          <h1>{stateLabels[machine.state]}</h1>
        </header>
        <section aria-live="polite" className="special-flow__content">
          {machine.state === 'boot' || machine.state === 'environment-check' ? (
            <p>بنراجع توافق النظام والقدرات المطلوبة قبل بدء الجلسة.</p>
          ) : null}
          {machine.state === 'failure' ? (
            <>
              <p>{machine.failureReason ?? 'البيئة الحالية غير مؤهلة لتشغيل كل مكونات المختبر.'}</p>
              {reasons.length > 0 ? (
                <ul>
                  {reasons.map((reason) => <li key={reason}>{reason}</li>)}
                </ul>
              ) : null}
              {machine.environment ? (
                <dl>
                  <dt>النظام والمعمارية</dt>
                  <dd dir="ltr">{machine.environment.platform} / {machine.environment.arch}</dd>
                  <dt>جلسة العرض</dt>
                  <dd dir="ltr">{machine.environment.displaySession}</dd>
                  <dt>Realm</dt>
                  <dd>غير متاح لحد اكتمال التأهيل</dd>
                </dl>
              ) : null}
              <button type="button" onClick={retryEnvironment}>إعادة فحص البيئة</button>
              {import.meta.env.DEV ? (
                <button type="button" onClick={() => setDevelopmentPreview(true)}>فتح معاينة التطوير</button>
              ) : null}
            </>
          ) : null}
          {machine.state === 'terms' || machine.state === 'login' || machine.state === 'setup' ? (
            <p>المسار ده هيتاح بعد استكمال خدمات التهيئة.</p>
          ) : null}
        </section>
      </main>
    </SpecialFlowLayout>
  );
};

export const App = () => (
  <ThemeProvider>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/window/:key" element={<DynamicWindowPage />} />
        <Route path="*" element={<UnknownWindowView />} />
      </Routes>
      <ThemeDock />
    </HashRouter>
  </ThemeProvider>
);
