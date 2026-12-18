import type { BaseTemplate, ModalChoice } from '../src/shared/ipc.types';

export class ModalSession {
  public selectedChoice: ModalChoice = 'Cancel';
  public resolved = false;

  public constructor(public readonly windowId: number, public readonly parentId: number) {}

  public select(choice: ModalChoice): boolean {
    if (this.resolved) return false;
    this.selectedChoice = choice;
    return true;
  }

  public resolve(): ModalChoice | undefined {
    if (this.resolved) return undefined;
    this.resolved = true;
    return this.selectedChoice;
  }
}

export class WinFormsHandlers {
  private readonly modalSessions = new Map<number, ModalSession>();
  private baseTemplate: BaseTemplate = 'classic';

  public openModal(windowId: number, parentId: number): void {
    this.modalSessions.set(windowId, new ModalSession(windowId, parentId));
  }

  public selectModalChoice(windowId: number, choice: ModalChoice): boolean {
    return this.modalSessions.get(windowId)?.select(choice) ?? false;
  }

  public closeModal(windowId: number): ModalChoice | undefined {
    const session = this.modalSessions.get(windowId);
    if (!session) return undefined;
    this.modalSessions.delete(windowId);
    return session.resolve();
  }

  public toggleBaseTemplate(): BaseTemplate {
    this.baseTemplate = this.baseTemplate === 'classic' ? 'modern-base' : 'classic';
    return this.baseTemplate;
  }

  public getBaseTemplate(): BaseTemplate {
    return this.baseTemplate;
  }
}
