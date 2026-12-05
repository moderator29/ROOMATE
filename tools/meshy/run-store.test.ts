import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RunStore } from './run-store.ts';

let dir: string;
let path: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'roomate-ledger-'));
  path = join(dir, 'runs.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('spend accounting', () => {
  it('counts every committed credit, in a fresh ledger starting at zero', () => {
    const store = new RunStore(path);
    expect(store.totalCreditsSpent).toBe(0);

    store.commitSpend('boss', 'mesh', 15);
    store.commitSpend('boss', 'rigCheck', 1);
    expect(store.totalCreditsSpent).toBe(16);
  });

  it('keeps counting a spend whose task failed, because Meshy may have charged', () => {
    const store = new RunStore(path);
    const spend = store.commitSpend('boss', 'mesh', 15);
    store.attachTaskId(spend, 'task-1');
    store.recordCreated('boss', 'mesh', 'task-1', 15);
    store.recordStatus('boss', 'mesh', 'FAILED');

    expect(store.totalCreditsSpent).toBe(15);
  });

  it('survives clearStages, so a --force rerun gets no fresh budget', () => {
    const store = new RunStore(path);
    for (const [stage, credits] of [
      ['mesh', 15],
      ['rigCheck', 1],
      ['rig', 5],
      ['animation', 9],
    ] as const) {
      const spend = store.commitSpend('boss', stage, credits);
      store.attachTaskId(spend, `task-${stage}`);
      store.recordCreated('boss', stage, `task-${stage}`, credits);
      store.recordStatus('boss', stage, 'SUCCEEDED');
    }
    expect(store.totalCreditsSpent).toBe(30);

    store.clearStages('boss');

    expect(store.totalCreditsSpent).toBe(30);
    expect(store.succeededTaskId('boss', 'mesh')).toBeNull();
  });

  it('reloads the spend total from disk', () => {
    const first = new RunStore(path);
    first.commitSpend('boss', 'mesh', 15);

    expect(new RunStore(path).totalCreditsSpent).toBe(15);
  });

  it('counts a spend committed before a create that never returned an id', () => {
    const store = new RunStore(path);
    const spend = store.commitSpend('boss', 'mesh', 15);
    store.markOrphaned(spend);

    expect(store.totalCreditsSpent).toBe(15);
    expect(store.orphanedSpends).toHaveLength(1);
    expect(store.orphanedSpends[0]?.stage).toBe('mesh');
  });

  it('writes the spend to disk before a task id exists, so a crash cannot hide it', () => {
    const store = new RunStore(path);
    store.commitSpend('boss', 'mesh', 15);

    const onDisk = JSON.parse(readFileSync(path, 'utf8')) as {
      spendLog: { credits: number; taskId?: string }[];
    };
    expect(onDisk.spendLog).toHaveLength(1);
    expect(onDisk.spendLog[0]?.credits).toBe(15);
    expect(onDisk.spendLog[0]?.taskId).toBeUndefined();
  });
});

describe('reading an older ledger', () => {
  it('replays v1 stage costs into the spend log so past credits still count', () => {
    writeFileSync(
      path,
      JSON.stringify({
        version: 1,
        characters: {
          boss: {
            stages: {
              mesh: {
                taskId: 'task-a',
                status: 'SUCCEEDED',
                createdAt: '2026-12-05T14:38:17.000Z',
                creditsSpent: 15,
              },
              rigCheck: {
                taskId: 'task-b',
                status: 'SUCCEEDED',
                createdAt: '2026-12-05T14:39:34.000Z',
                creditsSpent: 1,
              },
            },
          },
        },
      }),
    );

    const store = new RunStore(path);
    expect(store.totalCreditsSpent).toBe(16);
    expect(store.ledger.version).toBe(2);
    // The migrated history must outlive a --force too.
    store.clearStages('boss');
    expect(store.totalCreditsSpent).toBe(16);
  });
});

describe('stage reuse', () => {
  it('offers a succeeded task for reuse and a pending one for resume, never both', () => {
    const store = new RunStore(path);
    store.recordCreated('boss', 'mesh', 'task-1', 15);

    expect(store.pendingTaskId('boss', 'mesh')).toBe('task-1');
    expect(store.succeededTaskId('boss', 'mesh')).toBeNull();

    store.recordStatus('boss', 'mesh', 'SUCCEEDED');

    expect(store.pendingTaskId('boss', 'mesh')).toBeNull();
    expect(store.succeededTaskId('boss', 'mesh')).toBe('task-1');
  });

  it('stops resuming a failed task, so a dead task cannot wedge every rerun', () => {
    const store = new RunStore(path);
    store.recordCreated('boss', 'rig', 'task-dead', 5);
    store.recordStatus('boss', 'rig', 'FAILED');

    expect(store.pendingTaskId('boss', 'rig')).toBeNull();
    expect(store.succeededTaskId('boss', 'rig')).toBeNull();
  });
});
