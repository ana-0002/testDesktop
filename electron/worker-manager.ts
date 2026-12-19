import { randomUUID } from 'node:crypto';
import type { UtilityProcess } from 'electron';
import { taskEventSchema } from '../src/shared/ipc.schemas';
import type { TaskEvent } from '../src/shared/ipc.types';

export interface WorkerManagerDependencies {
  fork: (path: string, options: { serviceName: string }) => UtilityProcess;
  getTaskPath: () => string;
  publish: (event: TaskEvent) => void;
  log: (type: string, text: string) => void;
}

interface WorkerSession {
  jobId: string;
  process: UtilityProcess;
  lastDone: number;
  pendingSum?: number;
  settled: boolean;
  lastEvent?: TaskEvent;
  onMessage: (message: unknown) => void;
  onExit: (code: number) => void;
}

export type WorkerStartResult =
  | { status: 'started'; jobId: string }
  | { status: 'rejected' | 'failed'; detail: string; jobId?: string };

export class WorkerManager {
  private session: WorkerSession | undefined;
  private lastEvent: TaskEvent | undefined;

  public constructor(private readonly dependencies: WorkerManagerDependencies) {}

  public start(): WorkerStartResult {
    if (this.session && !this.session.settled) return { status: 'rejected', detail: 'فيه مهمة شغالة بالفعل.' };
    const jobId = randomUUID();
    let child: UtilityProcess;
    try {
      child = this.dependencies.fork(this.dependencies.getTaskPath(), { serviceName: `lab-task-${jobId}` });
    } catch {
      const event = taskEventSchema.parse({ kind: 'error', jobId, done: 0, total: 40, pct: 0, reason: 'فشل تشغيل العامل الخلفي.' });
      this.lastEvent = event;
      this.dependencies.publish(event);
      this.dependencies.log('worker.failed', event.reason ?? 'فشل تشغيل العامل الخلفي.');
      return { status: 'failed', jobId, detail: event.reason ?? 'فشل تشغيل العامل الخلفي.' };
    }

    const session: WorkerSession = {
      jobId,
      process: child,
      lastDone: 0,
      settled: false,
      onMessage: () => undefined,
      onExit: () => undefined,
    };
    session.onMessage = (message) => this.receiveMessage(session, message);
    session.onExit = (code) => this.receiveExit(session, code);
    this.session = session;
    child.on('message', session.onMessage);
    child.on('exit', session.onExit);
    session.lastEvent = taskEventSchema.parse({ kind: 'progress', jobId, done: 0, total: 40, pct: 0 });
    this.lastEvent = session.lastEvent;
    this.dependencies.publish(session.lastEvent);
    this.dependencies.log('worker.started', `المهمة ${jobId} بدأت في utilityProcess.`);
    return { status: 'started', jobId };
  }

  public getLastEvent(): TaskEvent | undefined {
    return this.lastEvent ? { ...this.lastEvent } : undefined;
  }

  public dispose(): void {
    const session = this.session;
    if (!session || session.settled) return;
    session.settled = true;
    session.process.removeListener('message', session.onMessage);
    session.process.removeListener('exit', session.onExit);
    session.process.kill();
    this.session = undefined;
  }

  private receiveMessage(session: WorkerSession, value: unknown): void {
    if (this.session !== session || session.settled || !value || typeof value !== 'object') return;
    const message = value as Record<string, unknown>;
    if (message.kind === 'progress') {
      const done = message.done;
      if (message.total !== 40 || typeof done !== 'number' || !Number.isInteger(done) || done <= session.lastDone || done < 1 || done > 40) return;
      session.lastDone = done;
      session.lastEvent = taskEventSchema.parse({
        kind: 'progress', jobId: session.jobId, done, total: 40, pct: Math.floor((100 * done) / 40),
      });
      this.dependencies.publish(session.lastEvent);
      this.lastEvent = session.lastEvent;
      return;
    }
    if (message.kind === 'done' && typeof message.sum === 'number' && Number.isFinite(message.sum)) {
      session.pendingSum = message.sum;
    }
  }

  private receiveExit(session: WorkerSession, code: number): void {
    if (this.session !== session || session.settled) return;
    session.settled = true;
    session.process.removeListener('message', session.onMessage);
    session.process.removeListener('exit', session.onExit);
    if (code === 0 && session.pendingSum !== undefined && session.lastDone === 40) {
      const event = taskEventSchema.parse({
        kind: 'done', jobId: session.jobId, done: 40, total: 40, pct: 100, sum: session.pendingSum,
      });
      session.lastEvent = event;
      this.lastEvent = event;
      this.dependencies.publish(event);
      this.dependencies.log('worker.done', `المهمة ${session.jobId} اكتملت؛ الناتج ${session.pendingSum}.`);
      return;
    }
    const reason = code === 0 ? 'العامل خرج من غير رسالة اكتمال موثوقة.' : `العامل خرج بكود ${code}.`;
    const event = taskEventSchema.parse({
      kind: 'error', jobId: session.jobId, done: session.lastDone, total: 40,
      pct: Math.floor((100 * session.lastDone) / 40), reason,
    });
    session.lastEvent = event;
    this.lastEvent = event;
    this.dependencies.publish(event);
    this.dependencies.log('worker.failed', reason);
  }
}
