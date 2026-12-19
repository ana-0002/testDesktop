import { useState } from 'react';

export const TermsPage = ({ onAccept }: { onAccept: () => void }) => {
  const [accepted, setAccepted] = useState(false);

  return (
    <section className="special-flow__content" aria-labelledby="terms-title">
      <h1 id="terms-title">الشروط وطريقة الاستخدام</h1>
      <p>المختبر تعليمي ومحاكاة بعض خصائص النظام مش معناها إنها مدعومة على جهازك.</p>
      <p>هنعرض القدرات غير المتاحة بوضوح، ومش هنحفظ كلمة مرور أو سر أو بصمة عتاد.</p>
      <label className="onboarding-check">
        <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.currentTarget.checked)} />
        <span>قريت الشروط وفهمت حدود المحاكاة</span>
      </label>
      <button type="button" className="button" disabled={!accepted} onClick={onAccept}>موافق، كمّل</button>
    </section>
  );
};
