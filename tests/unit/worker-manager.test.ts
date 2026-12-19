import { EventEmitter } from 'node:events';
import type { UtilityProcess } from 'electron';
import { describe, expect, it, vi } from 'vitest';
import { WorkerManager } from '../../electron/worker-manager';

class FakeUtilityProcess extends EventEmitter {
  public pid = 123;
  public stdout = null;
  public stderr = null;
  public killed = false;
  public postMessage = vi.fn();
  public kill = vi.fn(() => { this.killed = true; return true; });
}

const makeManager = (processes: FakeUtilityProcess[], publish = vi.fn(), log = vi.fn()) => {
  const fork = vi.fn(() => processes.shift() as unknown as UtilityProcess);
  const manager = new WorkerManager({ fork, getTaskPath: () => '/app/worker/task.cjs', publish, log });
  return { manager, fork, publish, log };
};

describe('مدير العامل الخلفي', () => {
  it('بيرفض التكرار وبيحسب 60% عند 24 من 40 وميعلنش النجاح قبل الخروج', () => {
    const child = new FakeUtilityProcess();
    const { manager, fork, publish } = makeManager([child]);
    const started = manager.start();
    expect(started.status).toBe('started');
    expect(fork).toHaveBeenCalledWith('/app/worker/task.cjs', { serviceName: expect.stringMatching(/^lab-task-/) });
    expect(manager.start().status).toBe('rejected');

    child.emit('message', { kind: 'progress', done: 24, total: 40 });
    expect(manager.getLastEvent()).toMatchObject({ kind: 'progress', done: 24, pct: 60 });
    child.emit('message', { kind: 'done', sum: 456 });
    expect(manager.getLastEvent()).toMatchObject({ kind: 'progress', pct: 60 });

    for (let done = 25; done <= 40; done += 1) child.emit('message', { kind: 'progress', done, total: 40 });
    child.emit('exit', 0);
    expect(manager.getLastEvent()).toMatchObject({ kind: 'done', done: 40, pct: 100, sum: 456 });
    const finalCount = publish.mock.calls.length;
    child.emit('message', { kind: 'progress', done: 40, total: 40 });
    expect(publish).toHaveBeenCalledTimes(finalCount);
  });

  it('بيرجع سبب فشل الخروج المبكر وبيسمح بمهمة جديدة', () => {
    const first = new FakeUtilityProcess();
    const second = new FakeUtilityProcess();
    const { manager, publish } = makeManager([first, second]);
    manager.start();
    first.emit('message', { kind: 'progress', done: 8, total: 40 });
    first.emit('exit', 2);
    expect(manager.getLastEvent()).toMatchObject({ kind: 'error', done: 8, pct: 20, reason: expect.stringContaining('كود 2') });
    expect(manager.start().status).toBe('started');
    expect(second.listenerCount('message')).toBe(1);
  });

  it('بيسجل فشل fork بدل ما يعلن نجاح أو يسيب المهمة شغالة', () => {
    const publish = vi.fn();
    const manager = new WorkerManager({
      fork: () => { throw new Error('تعذر التشغيل'); },
      getTaskPath: () => '/app/worker/task.cjs',
      publish,
      log: vi.fn(),
    });
    expect(manager.start().status).toBe('failed');
    expect(manager.getLastEvent()).toMatchObject({ kind: 'error', pct: 0 });
    expect(publish).toHaveBeenCalledOnce();
  });
});
