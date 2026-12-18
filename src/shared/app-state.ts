import type { AppState } from './ipc.types';

const transitions: Record<AppState, readonly AppState[]> = {
  boot: ['environment-check', 'failure'],
  'environment-check': ['terms', 'login', 'setup', 'workbench', 'failure'],
  terms: ['login', 'setup', 'failure'],
  login: ['setup', 'workbench', 'failure'],
  setup: ['workbench', 'failure'],
  workbench: ['failure'],
  failure: ['environment-check'],
};

export const canTransition = (current: AppState, next: AppState): boolean => transitions[current].includes(next);

export const transition = (current: AppState, next: AppState): AppState => {
  if (!canTransition(current, next)) throw new Error(`انتقال حالة التطبيق غير مسموح: ${current} إلى ${next}`);
  return next;
};
