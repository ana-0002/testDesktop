import { useEffect, useRef, useState } from 'react';
import { ToastContainer, type ToastMessage } from '../../components/ToastContainer';
import { Button } from '../../components/ui/button';
import type { ToastStatus } from '../../../shared/ipc.types';

const TOAST_DELAY_MS = 900;
const TOAST_VISIBLE_MS = 4500;
const MAX_VISIBLE_TOASTS = 4;

const createToastId = (): string => globalThis.crypto?.randomUUID?.()
  ?? `toast-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const D04Toasts = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [message, setMessage] = useState('جرّب النجاح أو الخطأ، أو شغّل مسار الملف ثم التأكيد.');
  const [integrationBusy, setIntegrationBusy] = useState(false);
  const timers = useRef(new Map<string, number>());
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      timers.current.forEach((timerId) => window.clearTimeout(timerId));
      timers.current.clear();
    };
  }, []);

  const updateToast = (toast: ToastMessage): void => {
    if (!mounted.current) return;
    setToasts((current) => {
      const exists = current.some((item) => item.id === toast.id);
      const next = exists
        ? current.map((item) => item.id === toast.id ? toast : item)
        : [toast, ...current];
      return next.slice(0, MAX_VISIBLE_TOASTS);
    });
  };

  const publishToastEvent = (event: 'start' | 'finish', toast: ToastMessage): void => {
    window.lab.sendControl({
      op: 'toast-event',
      event,
      toastId: toast.id,
      status: toast.status,
      text: toast.text,
    });
  };

  const startToast = (outcome: Exclude<ToastStatus, 'Loading'>, resultText: string): void => {
    const id = createToastId();
    const loadingToast: ToastMessage = { id, status: 'Loading', text: 'جارٍ تجهيز نتيجة التجربة.' };
    updateToast(loadingToast);
    setMessage('التنبيه بدأ؛ هيتحدّث بنفس المعرّف بعد لحظات.');
    publishToastEvent('start', loadingToast);

    const existingTimer = timers.current.get(id);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const resultTimer = window.setTimeout(() => {
      timers.current.delete(id);
      const resultToast: ToastMessage = { id, status: outcome, text: resultText };
      updateToast(resultToast);
      publishToastEvent('finish', resultToast);

      const dismissTimer = window.setTimeout(() => {
        timers.current.delete(id);
        if (mounted.current) setToasts((current) => current.filter((toast) => toast.id !== id));
      }, TOAST_VISIBLE_MS);
      timers.current.set(id, dismissTimer);
    }, TOAST_DELAY_MS);
    timers.current.set(id, resultTimer);
  };

  const runIntegration = async (): Promise<void> => {
    setIntegrationBusy(true);
    setMessage('بنفتح حوار اختيار ملف؛ إلغاء أي خطوة هيوقف المسار من غير نتيجة نجاح.');
    try {
      const fileResult = await window.lab.openFileDialog({ mode: 'open-single', extensions: ['txt', 'json', 'png', 'jpg'] });
      if (!mounted.current) return;
      if (fileResult.canceled) {
        setMessage('اختيار الملف اتلغى؛ مفيش تنبيه نجاح اتعرض.');
        return;
      }

      const confirmation = await window.lab.showMessage({
        type: 'question',
        title: 'تأكيد استكمال التجربة',
        message: `تم اختيار ${fileResult.paths.length} ملف. نكمل سيناريو التنبيه؟`,
        checkboxLabel: 'تأكيد للجولة دي بس',
      });
      if (!mounted.current) return;
      if (confirmation.response !== 0) {
        setMessage('التأكيد اتلغى أو اترفض؛ مفيش تنبيه نجاح اتعرض.');
        return;
      }

      setMessage('التأكيد تم؛ التنبيه هيبدأ ويتسجل في سجل الأحداث.');
      startToast('Success', 'اكتمل مسار الملف والتأكيد بنجاح.');
    } catch {
      if (mounted.current) {
        setMessage('خطوة من مسار الدمج فشلت؛ النتيجة هتظهر كخطأ مش كنجاح.');
        startToast('Error', 'ماقدرناش نكمل مسار الدمج.');
      }
    } finally {
      if (mounted.current) setIntegrationBusy(false);
    }
  };

  return (
    <section className="interaction-demo toast-demo" aria-label="تجربة التنبيهات الداخلية">
      <h2>التنبيهات الداخلية</h2>
      <p>كل نتيجة لها أيقونة ونص؛ سجل الأحداث بياخد نفس معرّف التنبيه من غير إرسال إشعار للنظام.</p>
      <div className="interaction-demo__actions">
        <Button type="button" onClick={() => startToast('Success', 'التجربة خلصت بنجاح.')}>تجربة نجاح</Button>
        <Button type="button" onClick={() => startToast('Error', 'التجربة انتهت بخطأ واضح.')}>تجربة خطأ</Button>
        <Button type="button" disabled={integrationBusy} onClick={() => void runIntegration()}>
          {integrationBusy ? 'مسار الدمج شغال' : 'تشغيل سيناريو الدمج الكامل'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => window.lab.sendControl({ op: 'close' })}>إغلاق</Button>
      </div>
      <p role="status">{message}</p>
      <ToastContainer toasts={toasts} />
    </section>
  );
};
