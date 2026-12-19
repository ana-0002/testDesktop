import type { ToastStatus } from '../../shared/ipc.types';

export interface ToastMessage {
  id: string;
  status: ToastStatus;
  text: string;
}

const toastLabels: Record<ToastStatus, { label: string; icon: string }> = {
  Loading: { label: 'جارٍ التحميل', icon: '◷' },
  Success: { label: 'تم بنجاح', icon: '✓' },
  Error: { label: 'حصل خطأ', icon: '!' },
};

export const ToastContainer = ({ toasts }: { toasts: readonly ToastMessage[] }) => (
  <section className="toast-container" aria-label="تنبيهات المختبر" aria-live="polite" aria-relevant="additions text">
    {toasts.map((toast) => {
      const presentation = toastLabels[toast.status];
      return (
        <article className="toast-item" data-status={toast.status} key={toast.id} role="status">
          <span className="toast-item__icon" aria-hidden="true">{presentation.icon}</span>
          <div className="toast-item__content">
            <strong>{presentation.label}</strong>
            <p>{toast.text}</p>
          </div>
        </article>
      );
    })}
  </section>
);
