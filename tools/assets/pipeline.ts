/**
 * Moving a candidate along the status pipeline, with the approval rule.
 *
 * Pure: it takes an entry and a request and returns the new entry, or throws
 * with the reason. `status.ts` is the command line around it.
 *
 * The rule, from docs/LANES.md: only the main coordinator moves an asset to
 * Approved, after looking at it from several angles and reading the licence.
 * A lane can present, shortlist, reject or send back; it cannot approve,
 * assign, or quietly unwind an approval.
 */

import {
  LANE_STATUSES,
  MAIN_COORDINATOR,
  STATUS_LABELS,
  checkEntry,
  isApprovedStatus,
  type AssetEntry,
  type AssetStatus,
} from '../../packages/shared/src/assetRegister.ts';

export interface StatusRequest {
  readonly status: AssetStatus;
  readonly by: string;
  readonly why: string;
  readonly on: string;
  /** The implementation lane, when assigning. */
  readonly lane?: string | undefined;
  /** Who read the licence on the page, when it is being recorded. */
  readonly licenceVerifiedBy?: string | undefined;
  /**
   * With status `shortlisted`, by the main coordinator: a conditional
   * approval. What must happen before it becomes an approval.
   */
  readonly conditions?: string | undefined;
}

export class PipelineError extends Error {}

function refuse(message: string): never {
  throw new PipelineError(message);
}

export function applyStatus(entry: AssetEntry, request: StatusRequest): AssetEntry {
  const { status, by, why, on } = request;
  const from = entry.status;
  const byCoordinator = by === MAIN_COORDINATOR;
  if (by.trim() === '') refuse('Say who is deciding with --by.');
  if (why.trim() === '') refuse('Say why with --why. Every decision is recorded with its reason.');
  const conditional = request.conditions !== undefined;
  if (conditional && (status !== 'shortlisted' || !byCoordinator)) {
    refuse(
      'A conditional approval is the main coordinator setting "shortlisted" with --conditions.',
    );
  }
  if (status === from && !conditional) {
    refuse(`${entry.id} is already "${STATUS_LABELS[from]}".`);
  }

  const decision = {
    ...entry.decision,
    by,
    on,
    why,
    licenceVerifiedBy: request.licenceVerifiedBy ?? entry.decision.licenceVerifiedBy,
    // A verdict belongs to the decision it was given with; any new decision replaces it.
    verdict: null as AssetEntry['decision']['verdict'],
    conditions: null as string | null,
  };

  switch (status) {
    case 'approved': {
      if (!byCoordinator) {
        refuse(
          `Only the main coordinator approves (--by ${MAIN_COORDINATOR}). A lane may set: ${LANE_STATUSES.join(', ')}.`,
        );
      }
      if (isApprovedStatus(from)) refuse(`${entry.id} is already past approval.`);
      if (entry.previews.length === 0 && entry.candidateFile === null) {
        refuse(
          'Nothing to look at: an approval needs previews or the candidate file in the repository.',
        );
      }
      if (decision.licenceVerifiedBy === null) {
        refuse('Record who read the licence on the page with --licence-by.');
      }
      decision.approvedBy = MAIN_COORDINATOR;
      decision.approvedOn = on;
      break;
    }
    case 'assigned': {
      if (!byCoordinator) refuse('Only the main coordinator assigns an approved asset to a lane.');
      if (from !== 'approved' && from !== 'assigned') {
        refuse(`Assign after approval; ${entry.id} is "${STATUS_LABELS[from]}".`);
      }
      const lane = request.lane ?? entry.decision.assignedLane;
      if (lane === null || lane === undefined) refuse('Name the implementation lane with --lane.');
      decision.assignedLane = lane;
      decision.integrationStatus = 'in-progress';
      break;
    }
    case 'integrated': {
      if (from !== 'assigned') {
        refuse(
          `Only an assigned asset can be integrated; ${entry.id} is "${STATUS_LABELS[from]}".`,
        );
      }
      decision.integrationStatus = 'integrated';
      break;
    }
    case 'verified': {
      if (from !== 'integrated') {
        refuse(`Verify after integration; ${entry.id} is "${STATUS_LABELS[from]}".`);
      }
      decision.integrationStatus = 'verified';
      break;
    }
    case 'rejected':
    case 'needs-improvement':
    case 'discovered':
    case 'awaiting-inspection':
    case 'under-review':
    case 'shortlisted': {
      const sendingBack = status === 'needs-improvement';
      if (isApprovedStatus(from) && !byCoordinator && !sendingBack) {
        refuse(
          `${entry.id} was approved by the main coordinator. A lane can send it back with "needs-improvement"; only the coordinator can set "${status}".`,
        );
      }
      decision.approvedBy = null;
      decision.approvedOn = null;
      decision.assignedLane = null;
      decision.integrationStatus = 'not-started';
      if (conditional) {
        decision.verdict = 'conditional-approve';
        decision.conditions = request.conditions ?? null;
        // The lane it is meant for, so that lane can prepare; it is not assigned yet.
        decision.assignedLane = request.lane ?? null;
      }
      break;
    }
  }

  const next: AssetEntry = {
    ...entry,
    status,
    decision,
    history: [...entry.history, { status, by, on, why }],
  };
  const problems = checkEntry(next);
  if (problems.length > 0) refuse(problems.join('\n'));
  return next;
}
