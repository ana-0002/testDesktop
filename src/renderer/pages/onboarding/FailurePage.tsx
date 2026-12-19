import type { EnvironmentReport } from '../../../shared/ipc.types';

export const FailurePage = ({
  environment,
  reason,
  onRetry,
  onHelp,
  onDevelopmentPreview,
}: {
  environment?: EnvironmentReport;
  reason?: string;
  onRetry: () => void;
  onHelp: () => void;
  onDevelopmentPreview?: () => void;
}) => (
  <section className="special-flow__content" aria-labelledby="failure-title" aria-live="polite">
    <h1 id="failure-title">تعذر تشغيل المختبر</h1>
    <p>{reason ?? 'البيئة الحالية مش مؤهلة لتشغيل كل مكونات المختبر.'}</p>
    {environment?.incompatibilityReasons.length ? (
      <ul>
        {environment.incompatibilityReasons.map((item) => <li key={item}>{item}</li>)}
      </ul>
    ) : null}
    {environment ? (
      <dl>
        <dt>النظام والمعمارية</dt>
        <dd dir="ltr" className="ltr-isolate">{environment.platform} / {environment.arch}</dd>
        <dt>جلسة العرض</dt>
        <dd dir="ltr" className="ltr-isolate">{environment.displaySession}</dd>
        <dt>Realm</dt>
        <dd>{environment.capabilities.realm === 'native' ? 'جاهز' : 'غير متاح لحد اكتمال التأهيل'}</dd>
      </dl>
    ) : null}
    <div className="special-flow__actions">
      <button type="button" className="button" onClick={onRetry}>إعادة فحص البيئة</button>
      <button type="button" className="button" onClick={onHelp}>عرض تفاصيل المساعدة</button>
      {onDevelopmentPreview ? (
        <button type="button" className="button" onClick={onDevelopmentPreview}>فتح معاينة التطوير</button>
      ) : null}
    </div>
  </section>
);
