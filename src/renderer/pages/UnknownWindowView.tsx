import { useNavigate } from 'react-router-dom';

export const UnknownWindowView = () => {
  const navigate = useNavigate();
  return (
    <main className="dynamic-window-page" dir="rtl">
      <section className="card" role="alert">
        <h1>التجربة مش موجودة</h1>
        <p>المفتاح المطلوب مش ضمن كتالوج المختبر، ومش هيتحول لمسار ملف أو عنوان خارجي.</p>
        <button className="button" type="button" onClick={() => navigate('/')}>الرجوع للرئيسية</button>
      </section>
    </main>
  );
};
