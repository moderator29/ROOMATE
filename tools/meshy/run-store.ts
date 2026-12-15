/**
 * The run ledger.
 *
 * Two jobs, deliberately kept apart:
 *
 * 1. `characters` tracks which Meshy task belongs to which stage, so a rerun
 *    resumes instead of paying for the same work twice. `--force` clears this.
 * 2. `spendLog` is an append-only record of every credit this repo has ever
 *    committed to Meshy. Nothing clears it, so `--force` cannot hand itself a
 *    fresh budget. Entries are written *before* the POST that spends them and
 *    are never removed, not even when a task fails: Meshy may already have
 *    charged, so a budget guard must over-estimate rather than under-estimate.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

export type Stage =
  | 'sheet'
  | 'mesh'
  | 'rigCheck'
  | 'rig'
  | 'animation'
  | 'animationFull'
  | 'animationExtra'
  | 'rigLife'
  | 'animationLife';

export interface StageRecord {
  readonly taskId: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  readonly createdAt: string;
  readonly creditsSpent: number;
}

export interface CharacterRun {
  stages: Partial<Record<Stage, StageRecord>>;
  /** Set once the final GLB is written to the client's public folder. */
  outputFile?: string;
  triangles?: number;
  fileSizeBytes?: number;
}

/** One committed spend. Append-only; `taskId` is filled in once Meshy answers. */
export interface SpendEntry {
  readonly characterId: string;
  readonly stage: Stage;
  readonly credits: number;
  readonly committedAt: string;
  taskId?: string;
  /** Set when the POST never produced a task id, so the spend needs a human look. */
  orphaned?: true;
}

export interface RunLedger {
  version: 2;
  characters: Record<string, CharacterRun>;
  spendLog: SpendEntry[];
}

interface LedgerV1 {
  version: 1;
  characters: Record<string, CharacterRun>;
}

function migrate(raw: LedgerV1 | RunLedger): RunLedger {
  if (raw.version === 2) return raw;
  // v1 kept spend inside the stages. Replay it into the log so credits already
  // spent on this repo keep counting against the budget.
  const spendLog: SpendEntry[] = [];
  for (const [characterId, run] of Object.entries(raw.characters)) {
    for (const [stage, record] of Object.entries(run.stages)) {
      spendLog.push({
        characterId,
        stage: stage as Stage,
        credits: record.creditsSpent,
        committedAt: record.createdAt,
        taskId: record.taskId,
      });
    }
  }
  spendLog.sort((a, b) => a.committedAt.localeCompare(b.committedAt));
  return { version: 2, characters: raw.characters, spendLog };
}

export class RunStore {
  #ledger: RunLedger;

  constructor(readonly path: string) {
    this.#ledger = existsSync(path)
      ? migrate(JSON.parse(readFileSync(path, 'utf8')) as LedgerV1 | RunLedger)
      : { version: 2, characters: {}, spendLog: [] };
  }

  /**
   * Every credit ever committed from this repo, failed tasks included. Read
   * from the append-only log, so clearing a character's stages cannot lower it.
   */
  get totalCreditsSpent(): number {
    return this.#ledger.spendLog.reduce((total, entry) => total + entry.credits, 0);
  }

  /** Spends we committed but never got a task id for. A human should check these. */
  get orphanedSpends(): readonly SpendEntry[] {
    return this.#ledger.spendLog.filter((entry) => entry.orphaned === true);
  }

  character(id: string): CharacterRun {
    const existing = this.#ledger.characters[id];
    if (existing) return existing;
    const fresh: CharacterRun = { stages: {} };
    this.#ledger.characters[id] = fresh;
    return fresh;
  }

  /** Forget a character's stages so they are rebuilt. Spend history survives. */
  clearStages(id: string): void {
    this.character(id).stages = {};
    this.save();
  }

  /** A stage is reusable only if it finished and we recorded its id. */
  succeededTaskId(id: string, stage: Stage): string | null {
    const record = this.character(id).stages[stage];
    return record && record.status === 'SUCCEEDED' ? record.taskId : null;
  }

  /** A stage worth resuming: created, not yet finished, and not known to have failed. */
  pendingTaskId(id: string, stage: Stage): string | null {
    const record = this.character(id).stages[stage];
    return record && record.status === 'PENDING' ? record.taskId : null;
  }

  /**
   * Commit the spend before the POST goes out. Returns a handle used to attach
   * the task id afterwards, or to mark the spend orphaned if the POST never
   * yields one.
   */
  commitSpend(id: string, stage: Stage, credits: number): SpendEntry {
    const entry: SpendEntry = {
      characterId: id,
      stage,
      credits,
      committedAt: new Date().toISOString(),
    };
    this.#ledger.spendLog.push(entry);
    this.save();
    return entry;
  }

  attachTaskId(entry: SpendEntry, taskId: string): void {
    entry.taskId = taskId;
    this.save();
  }

  markOrphaned(entry: SpendEntry): void {
    entry.orphaned = true;
    this.save();
  }

  recordCreated(id: string, stage: Stage, taskId: string, creditsSpent: number): void {
    this.character(id).stages[stage] = {
      taskId,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      creditsSpent,
    };
    this.save();
  }

  recordStatus(id: string, stage: Stage, status: StageRecord['status']): void {
    const record = this.character(id).stages[stage];
    if (record) {
      record.status = status;
      this.save();
    }
  }

  recordOutput(id: string, outputFile: string, triangles: number, fileSizeBytes: number): void {
    const run = this.character(id);
    run.outputFile = outputFile;
    run.triangles = triangles;
    run.fileSizeBytes = fileSizeBytes;
    this.save();
  }

  save(): void {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, `${JSON.stringify(this.#ledger, null, 2)}\n`);
  }

  get ledger(): RunLedger {
    return this.#ledger;
  }
}
