/**
 * The run ledger.
 *
 * Every Meshy task id is written here as soon as it is created, so a rerun
 * resumes from where it stopped instead of paying for the same work twice.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

export type Stage = 'mesh' | 'rigCheck' | 'rig' | 'animation';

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

export interface RunLedger {
  version: 1;
  characters: Record<string, CharacterRun>;
}

export class RunStore {
  #ledger: RunLedger;

  constructor(readonly path: string) {
    this.#ledger = existsSync(path)
      ? (JSON.parse(readFileSync(path, 'utf8')) as RunLedger)
      : { version: 1, characters: {} };
  }

  get totalCreditsSpent(): number {
    let total = 0;
    for (const run of Object.values(this.#ledger.characters)) {
      for (const stage of Object.values(run.stages)) {
        if (stage.status !== 'FAILED') total += stage.creditsSpent;
      }
    }
    return total;
  }

  character(id: string): CharacterRun {
    const existing = this.#ledger.characters[id];
    if (existing) return existing;
    const fresh: CharacterRun = { stages: {} };
    this.#ledger.characters[id] = fresh;
    return fresh;
  }

  /** A stage is reusable only if it finished and we recorded its id. */
  succeededTaskId(id: string, stage: Stage): string | null {
    const record = this.character(id).stages[stage];
    return record && record.status === 'SUCCEEDED' ? record.taskId : null;
  }

  pendingTaskId(id: string, stage: Stage): string | null {
    const record = this.character(id).stages[stage];
    return record && record.status === 'PENDING' ? record.taskId : null;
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
