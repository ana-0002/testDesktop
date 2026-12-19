import type { AppState, AppStateSnapshot, EnvironmentReport } from '../../shared/ipc.types';
import { transition } from '../../shared/app-state';

export interface AppMachineSnapshot {
  state: AppState;
  environment?: EnvironmentReport;
  failureReason?: string;
}

export type AppMachineEvent =
  | { type: 'check-environment' }
  | { type: 'restore'; snapshot: AppStateSnapshot }
  | { type: 'fail'; reason: string }
  | { type: 'retry' };

export const initialAppMachineSnapshot: AppMachineSnapshot = { state: 'boot' };

export const mayOpenWindowRoute = (state: AppState, isDevelopment: boolean): boolean =>
  isDevelopment || state === 'workbench';

export const reduceAppMachine = (
  current: AppMachineSnapshot,
  event: AppMachineEvent,
): AppMachineSnapshot => {
  switch (event.type) {
    case 'check-environment':
      return current.state === 'environment-check'
        ? current
        : { state: transition(current.state, 'environment-check') };
    case 'restore':
      return {
        state: current.state === event.snapshot.state
          ? current.state
          : transition(current.state, event.snapshot.state),
        environment: event.snapshot.env,
      };
    case 'fail':
      return {
        state: current.state === 'failure' ? 'failure' : transition(current.state, 'failure'),
        failureReason: event.reason,
      };
    case 'retry':
      return current.state === 'environment-check'
        ? current
        : { state: transition(current.state, 'environment-check') };
  }
};
