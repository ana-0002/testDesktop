import { contextBridge, ipcRenderer } from 'electron';
import { INTERNAL_ONBOARDING_CHANNEL } from '../shared/ipc.types';
import type {
  FileReq,
  FileResult,
  LabApi,
  OnboardingAction,
} from '../shared/ipc.types';
import {
  appStateSnapshotSchema,
  fileResultSchema,
  logEntrySchema,
  messageResultSchema,
  taskEventSchema,
} from '../shared/ipc.schemas';

const subscribe = <T>(channel: string, callback: (payload: T) => void, parse: (value: unknown) => T): (() => void) => {
  const listener = (_event: Electron.IpcRendererEvent, payload: unknown) => {
    try {
      callback(parse(payload));
    } catch {
      return;
    }
  };
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

const api: LabApi = {
  openWindow: (key) => ipcRenderer.send('window:open', { key }),
  sendControl: (command) => ipcRenderer.send('window:control', command),
  showMessage: async (request) => messageResultSchema.parse(await ipcRenderer.invoke('dialog:message', request)),
  openFileDialog: async (request) => fileResultSchema.parse(await ipcRenderer.invoke('dialog:file', request)),
  sendNotification: (notice) => ipcRenderer.send('notify:os', notice),
  startWorkerTask: () => ipcRenderer.send('worker:task', { op: 'start' }),
  onWorkerEvent: (callback) => subscribe('worker:task', callback, (value) => taskEventSchema.parse(value)),
  onConsoleLog: (callback) => subscribe('console:log', callback, (value) => logEntrySchema.parse(value)),
  getAppBootState: async () => appStateSnapshotSchema.parse(
    await ipcRenderer.invoke(INTERNAL_ONBOARDING_CHANNEL, { op: 'get-state' }),
  ),
  advanceOnboarding: async (action: OnboardingAction) => appStateSnapshotSchema.parse(
    await ipcRenderer.invoke(INTERNAL_ONBOARDING_CHANNEL, { op: 'advance', action }),
  ),
};

contextBridge.exposeInMainWorld('lab', api);
