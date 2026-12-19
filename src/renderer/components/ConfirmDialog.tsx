import { AssistanceLayout } from '../layouts/AssistanceLayout';

export const ConfirmDialog = ({
  open,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <AssistanceLayout open={open} title={title} onClose={onCancel}>
    <p>{message}</p>
    <div className="special-flow__actions">
      <button type="button" className="button" onClick={onConfirm}>تأكيد</button>
      <button type="button" className="button" onClick={onCancel}>إلغاء</button>
    </div>
  </AssistanceLayout>
);
