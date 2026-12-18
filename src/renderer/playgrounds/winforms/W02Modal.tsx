import { Button } from '../../components/ui/button';
import type { ModalChoice } from '../../../shared/ipc.types';

const choices: readonly ModalChoice[] = ['OK', 'Cancel', 'Retry'];
const labels: Record<ModalChoice, string> = { OK: 'موافق', Cancel: 'إلغاء', Retry: 'إعادة المحاولة' };

export const W02Modal = () => (
  <section className="winforms-simulation" aria-label="تجربة الحوار المشروط">
    <h2>حوار مشروط</h2>
    <p>النافذة الرئيسية بتفضل محجوبة لحد ما تختار نتيجة أو تقفل الحوار.</p>
    <div className="winforms-simulation__actions">
      {choices.map((choice) => (
        <Button key={choice} type="button" onClick={() => window.lab.sendControl({ op: 'result', result: choice })}>
          {labels[choice]}
        </Button>
      ))}
    </div>
  </section>
);
