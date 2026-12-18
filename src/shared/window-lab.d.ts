import type { LabApi } from './ipc.types';

declare global {
  interface Window {
    lab: LabApi;
  }
}

export {};
