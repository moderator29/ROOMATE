/**
 * Move one candidate along the pipeline.
 *
 *   pnpm assets:status <id> <status> --by <who> --why "<reason>"
 *                      [--lane <lane>] [--licence-by <who>]
 *
 *   pnpm assets:status oak-bench shortlisted --by lane-33 --why "Clean topology, CC0, right scale"
 *   pnpm assets:status oak-bench approved --by main-coordinator --licence-by main-coordinator \
 *        --why "Looked at four angles; CC0 read on the page; fits the park"
 *   pnpm assets:status oak-bench assigned --by main-coordinator --lane lane-28 --why "Park benches"
 *
 * A conditional approval (wanted, but not yet cleared for the game) is the
 * main coordinator shortlisting with conditions. The intake still refuses it:
 *
 *   pnpm assets:status <id> shortlisted --by main-coordinator --lane lane-30 \
 *        --why "<the decision>" --conditions "<what must happen first>"
 *
 * A remark that is not a decision (a likely verdict, a thing to check) leaves
 * the status where it is:
 *
 *   pnpm assets:status <id> note --by main-coordinator --why "<the remark>"
 *
 * Statuses: discovered, awaiting-inspection, under-review, shortlisted,
 * approved, assigned, integrated, verified, rejected, needs-improvement.
 * The rules are in `pipeline.ts`: only `main-coordinator` approves or assigns.
 */

import {
  ASSET_STATUSES,
  STATUS_LABELS,
  parseStatus,
} from '../../packages/shared/src/assetRegister.ts';
import { PipelineError, applyStatus } from './pipeline.ts';
import { readRegister, today, writeRegister } from './register-file.ts';

function flag(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function usage(message: string): never {
  console.error(message);
  console.error(
    'Usage: pnpm assets:status <id> <status> --by <who> --why "<reason>" [--lane <lane>] [--licence-by <who>] [--conditions "<text>"]',
  );
  console.error(`Statuses: ${ASSET_STATUSES.join(', ')}`);
  process.exit(2);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const [id, wanted] = args;
  if (id === undefined || wanted === undefined || id.startsWith('--')) {
    usage('Give the asset id and the new status.');
  }
  const register = readRegister();
  const entry = register.assets.find((asset) => asset.id === id);
  if (entry === undefined) usage(`No candidate with the id "${id}" in the register.`);

  if (wanted === 'note') {
    const by = flag(args, '--by') ?? '';
    const text = flag(args, '--why') ?? '';
    if (by.trim() === '' || text.trim() === '') usage('A note needs --by and --why.');
    const noted = { ...entry, notes: [...entry.notes, { by, on: today(), text }] };
    await writeRegister(register.assets.map((asset) => (asset.id === id ? noted : asset)));
    console.log(`${id}: note by ${by} recorded; status stays ${STATUS_LABELS[entry.status]}.`);
    return;
  }
  const status = parseStatus(wanted);
  if (status === undefined) usage(`"${wanted}" is not a status.`);

  try {
    const next = applyStatus(entry, {
      status,
      by: flag(args, '--by') ?? '',
      why: flag(args, '--why') ?? '',
      on: today(),
      lane: flag(args, '--lane'),
      licenceVerifiedBy: flag(args, '--licence-by'),
      conditions: flag(args, '--conditions'),
    });
    await writeRegister(register.assets.map((asset) => (asset.id === id ? next : asset)));
    console.log(
      `${id}: ${STATUS_LABELS[entry.status]} -> ${STATUS_LABELS[next.status]} (by ${String(next.decision.by)})`,
    );
  } catch (error) {
    if (error instanceof PipelineError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

await main();
