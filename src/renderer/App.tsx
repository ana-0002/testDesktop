import { useEffect, useReducer, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { initialAppMachineSnapshot, mayOpenWindowRoute, reduceAppMachine } from './state/app-machine';
import type { OnboardingAction } from '../shared/onboarding.types';
import { ThemeProvider } from './theme/theme-provider';
import { ThemeDock } from './theme/theme-dock';
import { SpecialFlowLayout } from './layouts/SpecialFlowLayout';
import { WorkbenchLayout } from './layouts/WorkbenchLayout';
import { HomePage } from './pages/HomePage';
import { DynamicWindowPage } from './pages/DynamicWindowPage';
import { UnknownWindowView } from './pages/UnknownWindowView';
import { BootPage } from './pages/onboarding/BootPage';
import { EnvCheckPage } from './pages/onboarding/EnvCheckPage';
import { FailurePage } from './pages/onboarding/FailurePage';
import { TermsPage } from './pages/onboarding/TermsPage';
import { LoginPage } from './pages/onboarding/LoginPage';
import { SetupPage } from './pages/onboarding/SetupPage';
import { AssistanceModal } from './pages/AssistanceModal';

const Home = () => {
  const [machine, dispatch] = useReducer(reduceAppMachine, initialAppMachineSnapshot);
  const [developmentPreview, setDevelopmentPreview] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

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

  const advance = (action: OnboardingAction): void => {
    window.lab.advanceOnboarding(action)
      .then((snapshot) => dispatch({ type: 'restore', snapshot }))
      .catch(() => dispatch({ type: 'fail', reason: 'تعذر إكمال خطوة التهيئة الحالية.' }));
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

  const content = machine.state === 'boot'
    ? <BootPage />
    : machine.state === 'environment-check'
      ? <EnvCheckPage />
      : machine.state === 'terms'
        ? <TermsPage onAccept={() => advance({ action: 'accept-terms' })} />
        : machine.state === 'login'
          ? <LoginPage onContinue={() => advance({ action: 'continue-login' })} />
          : machine.state === 'setup'
            ? <SetupPage onComplete={(learnerAlias) => advance({ action: 'complete-setup', learnerAlias })} />
            : <FailurePage
              environment={machine.environment}
              reason={machine.failureReason ?? reasons[0]}
              onRetry={retryEnvironment}
              onHelp={() => setHelpOpen(true)}
              onDevelopmentPreview={import.meta.env.DEV ? () => setDevelopmentPreview(true) : undefined}
            />;

  return (
    <SpecialFlowLayout>
      <main className="special-flow" dir="rtl">
        <header className="special-flow__header">
          <p>المختبر التفاعلي لنوافذ سطح المكتب</p>
        </header>
        {content}
        {machine.state === 'failure' ? (
          <AssistanceModal open={helpOpen} environment={machine.environment} onClose={() => setHelpOpen(false)} />
        ) : null}
      </main>
    </SpecialFlowLayout>
  );
};

const ProtectedWindowPage = () => {
  const [allowed, setAllowed] = useState<boolean | undefined>();

  useEffect(() => {
    window.lab.getAppBootState()
      .then((snapshot) => setAllowed(mayOpenWindowRoute(snapshot.state, import.meta.env.DEV)))
      .catch(() => setAllowed(false));
  }, []);

  if (allowed === undefined) {
    return <SpecialFlowLayout><main className="special-flow" dir="rtl"><p role="status">بنتحقق من صلاحية فتح التجربة.</p></main></SpecialFlowLayout>;
  }
  return allowed ? <DynamicWindowPage /> : <Navigate to="/" replace />;
};

export const App = () => (
  <ThemeProvider>
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/window/:key" element={<ProtectedWindowPage />} />
        <Route path="*" element={<UnknownWindowView />} />
      </Routes>
      <ThemeDock />
    </HashRouter>
  </ThemeProvider>
);
