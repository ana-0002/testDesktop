export const LoginPage = ({ onContinue }: { onContinue: () => void }) => (
  <section className="special-flow__content" aria-labelledby="login-title">
    <h1 id="login-title">جلسة تدريب محلية</h1>
    <p>مفيش تسجيل دخول لخادم أو كلمة مرور في النسخة التعليمية دي. بيانات الجلسة بتفضل جوه Main.</p>
    <button type="button" className="button" onClick={onContinue}>ابدأ الإعداد المحلي</button>
  </section>
);
