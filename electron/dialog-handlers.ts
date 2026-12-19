import { randomUUID } from 'node:crypto';
import type { BrowserWindow } from 'electron';
import { fileResultSchema, messageResultSchema } from '../src/shared/ipc.schemas';
import type { FileReq, FileResult, MessageReq, MessageResult, WindowRole } from '../src/shared/ipc.types';

export interface DialogApi {
  showMessageBox: (parent: BrowserWindow | undefined, options: Electron.MessageBoxOptions) => Promise<Electron.MessageBoxReturnValue>;
  showOpenDialog: (parent: BrowserWindow | undefined, options: Electron.OpenDialogOptions) => Promise<Electron.OpenDialogReturnValue>;
  showSaveDialog: (parent: BrowserWindow | undefined, options: Electron.SaveDialogOptions) => Promise<Electron.SaveDialogReturnValue>;
}

export interface DialogHandlersDependencies {
  dialog: DialogApi;
  getWindowForSender: (senderId: number) => BrowserWindow | undefined;
  log: (source: string, type: string, text: string, reqId: string) => unknown;
}

const fileFilters = (extensions: FileReq['extensions']): Electron.FileFilter[] | undefined => {
  if (!extensions?.length) return undefined;
  return [{ name: 'امتدادات مسموح بيها', extensions: [...extensions] }];
};

export class DialogHandlers {
  public constructor(private readonly dependencies: DialogHandlersDependencies) {}

  public async showMessage(request: MessageReq, role: WindowRole, senderId: number): Promise<MessageResult> {
    const reqId = randomUUID();
    const options: Electron.MessageBoxOptions = {
      type: request.type,
      title: request.title,
      message: request.message,
      buttons: ['Yes', 'No', 'Cancel'],
      defaultId: 0,
      cancelId: 2,
      checkboxLabel: request.checkboxLabel,
      checkboxChecked: false,
      noLink: true,
    };

    try {
      const nativeResult = await this.dependencies.dialog.showMessageBox(
        this.dependencies.getWindowForSender(senderId),
        options,
      );
      const result = messageResultSchema.parse({
        response: nativeResult.response,
        buttonLabel: options.buttons?.[nativeResult.response],
        checkboxChecked: nativeResult.checkboxChecked,
      });
      this.dependencies.log(role, 'dialog.message.result', JSON.stringify(result), reqId);
      return result;
    } catch {
      this.dependencies.log(role, 'dialog.message.failed', 'الحوار الأصلي فشل؛ مفيش نتيجة مؤكدة.', reqId);
      throw new Error('تعذر فتح صندوق الرسالة.');
    }
  }

  public async showFile(request: FileReq, role: WindowRole, senderId: number): Promise<FileResult> {
    const reqId = randomUUID();
    const parent = this.dependencies.getWindowForSender(senderId);
    const filters = fileFilters(request.extensions);

    try {
      let canceled = false;
      let paths: string[] = [];

      if (request.mode === 'save') {
        const result = await this.dependencies.dialog.showSaveDialog(parent, {
          title: 'اختيار مسار الحفظ',
          ...(request.defaultPath ? { defaultPath: request.defaultPath } : {}),
          ...(filters ? { filters } : {}),
        });
        canceled = result.canceled;
        paths = result.filePath ? [result.filePath] : [];
      } else {
        const properties: Electron.OpenDialogOptions['properties'] = request.mode === 'open-dir'
          ? ['openDirectory']
          : request.mode === 'open-multi'
            ? ['openFile', 'multiSelections']
            : ['openFile'];
        const result = await this.dependencies.dialog.showOpenDialog(parent, {
          title: request.mode === 'open-dir' ? 'اختيار مجلد' : 'اختيار ملف',
          properties,
          ...(request.defaultPath ? { defaultPath: request.defaultPath } : {}),
          ...(filters ? { filters } : {}),
        });
        canceled = result.canceled;
        paths = result.filePaths;
      }

      const normalized = fileResultSchema.parse(canceled || paths.length === 0
        ? { canceled: true, paths: [] }
        : { canceled: false, paths });
      const itemCount = normalized.canceled ? 0 : normalized.paths.length;
      this.dependencies.log(
        role,
        'dialog.file.result',
        normalized.canceled ? 'المستخدم لغى اختيار المسار.' : `المستخدم اختار ${itemCount} مسار؛ مفيش قراءة أو كتابة للملفات.`,
        reqId,
      );
      return normalized;
    } catch {
      this.dependencies.log(role, 'dialog.file.failed', 'حوار الملفات الأصلي فشل؛ مفيش تعديل للملفات.', reqId);
      throw new Error('تعذر فتح حوار الملفات.');
    }
  }
}
