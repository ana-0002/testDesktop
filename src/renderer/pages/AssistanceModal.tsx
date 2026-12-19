import { useState } from 'react';
import type { EnvironmentReport } from '../../shared/ipc.types';
import { AssistanceLayout } from '../layouts/AssistanceLayout';
import { useTheme } from '../theme/theme-provider';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const AssistanceModal = ({
  open,
  environment,
  onClose,
}: {
  open: boolean;
  environment?: EnvironmentReport;
  onClose: () => void;
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const { setTheme, setStyle, setDirection } = useTheme();

  if (!open) return null;

  if (confirmingReset) {
    return (
      <ConfirmDialog
        open
        title="إعادة ضبط تفضيلات الشكل؟"
        message="هنرجّع الوضع الفاتح والنمط الكلاسيكي والاتجاه RTL. مفيش بيانات جلسة أو أسرار هتتمسح."
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          setTheme('light');
          setStyle('winforms-classic');
          setDirection('rtl');
          setConfirmingReset(false);
        }}
      />
    );
  }

  return (
    <AssistanceLayout open title="مساعدة المختبر" onClose={onClose}>
      <h3>الدليل السريع</h3>
      <p>اختار تجربة من الكتالوج. كل بطاقة بتوضح هل السلوك أصلي أو محاكاة أو غير متاح.</p>
      <h3>تفاصيل البيئة</h3>
      {environment ? (
        <dl>
          <dt>النظام والمعمارية</dt>
          <dd dir="ltr" className="ltr-isolate">{environment.platform} / {environment.arch}</dd>
          <dt>جلسة العرض</dt>
          <dd dir="ltr" className="ltr-isolate">{environment.displaySession}</dd>
          <dt>حالة Realm</dt>
          <dd>{environment.capabilities.realm === 'native' ? 'متاح' : 'غير متاح لحد التأهيل'}</dd>
        </dl>
      ) : <p>تقرير البيئة لسه مش جاهز.</p>}
      <button type="button" className="button" onClick={() => setConfirmingReset(true)}>إعادة ضبط تفضيلات الشكل</button>
    </AssistanceLayout>
  );
};
