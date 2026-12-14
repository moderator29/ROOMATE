/**
 * The gate in front of the intake: is this candidate allowed into the game?
 *
 * Pure, so the rule is tested where everyone can read it. Returns the reason
 * for refusing, or null when the candidate may go through.
 */

import {
  MAIN_COORDINATOR,
  STATUS_LABELS,
  type AssetEntry,
} from '../../packages/shared/src/assetRegister.ts';

export function intakeRefusal(
  entry: AssetEntry,
  fileExists: (repoRelativePath: string) => boolean,
): string | null {
  if (entry.decision.verdict === 'conditional-approve') {
    return `${entry.id} is conditionally approved, which is not an approval. Conditions: ${String(entry.decision.conditions)}`;
  }
  if (entry.status !== 'approved' && entry.status !== 'assigned') {
    return `${entry.id} is "${STATUS_LABELS[entry.status]}". Only an asset approved by the main coordinator goes through the intake.`;
  }
  if (entry.decision.approvedBy !== MAIN_COORDINATOR) {
    return `${entry.id} carries no approval by the main coordinator.`;
  }
  if (!entry.licence.commercialUse || !entry.licence.redistribution) {
    return `${entry.id}: the licence does not allow commercial use and serving the file to a browser.`;
  }
  if (!entry.licence.modification) {
    return `${entry.id}: the licence does not allow modification, and the intake modifies the file.`;
  }
  if (entry.source.paid || entry.source.needsAccount) {
    return entry.candidateFile !== null && fileExists(entry.candidateFile)
      ? null
      : `${entry.id} is paid or needs an account, and no file has been supplied by the founder.`;
  }
  if (entry.candidateFile === null || !fileExists(entry.candidateFile)) {
    return entry.candidateFile === null
      ? `${entry.id} has no candidate file.`
      : `${entry.id}: the candidate file is not in the local cache. Run: pnpm assets:fetch ${entry.id}`;
  }
  return null;
}
