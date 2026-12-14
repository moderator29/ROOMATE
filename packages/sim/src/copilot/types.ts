/**
 * The shapes Nosy's knowledge layer reads and writes.
 *
 * An answer is lines, cards, citations and proposals. Every card and every
 * proposal points at a record by id, and that record is in `citations`, so
 * the interface can draw nothing Nosy did not find (`docs/design/COPILOT.md`
 * §4).
 */

import type {
  CopilotActionId,
  CopilotControlId,
  CopilotTopicId,
  HeldDocument,
  JobAvailabilityLabel,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';

/** Where a fact came from. */
export type CitationSource =
  | 'place'
  | 'shift'
  | 'odd-job'
  | 'control'
  | 'economy'
  | 'wallet'
  | 'travel';

export interface Citation {
  readonly source: CitationSource;
  /** The record's id in that source. `economy` and `wallet` use fixed ids. */
  readonly id: string;
}

/**
 * What Nosy may read about the player. Each part is absent when the player
 * turned its privacy switch off (`COPILOT.md` §8), and Nosy then answers in
 * general terms.
 */
export interface CopilotContext {
  readonly clock: SimClock;
  /** The place the player stands in. Absent: "Use where I am" is off. */
  readonly placeId?: string;
  /** Absent: "Use my money" is off. */
  readonly money?: {
    readonly balanceMinor: number;
    /** The last day rent is settled for. 0 means never. */
    readonly rentPaidThroughDay: number;
  };
  /** Absent: "Use my work" is off. */
  readonly work?: {
    readonly papers: readonly HeldDocument[];
    readonly level: number;
    readonly doneToday: readonly string[];
    readonly shiftsToday: number;
    readonly oddToday: number;
  };
}

export type JobAvailability = JobAvailabilityLabel;

export type CopilotCard =
  | { readonly kind: 'place'; readonly placeId: string; readonly here: boolean }
  | {
      readonly kind: 'job';
      readonly job: 'shift' | 'odd-job';
      readonly jobId: string;
      readonly placeId: string;
      readonly availability: JobAvailability;
      /** Whether this player may take it, when work context is shared. */
      readonly eligible?: boolean;
    }
  | {
      readonly kind: 'money';
      /** Absent when money context is not shared. */
      readonly balanceMinor?: number;
      readonly rentMinor: number;
      readonly rentDay?: number;
      readonly shortMinor?: number;
    }
  | { readonly kind: 'control'; readonly controlId: CopilotControlId };

/**
 * An action Nosy offers. It is never performed by Nosy. A consequential one
 * can only be built with `confirm: 'required'`; the interface shows the
 * confirm card and the game's own intent does the work.
 */
export type CopilotProposal =
  | {
      readonly action: CopilotActionId;
      readonly target: Citation;
      readonly consequential: true;
      readonly confirm: 'required';
    }
  | {
      readonly action: CopilotActionId;
      readonly target: Citation;
      readonly consequential: false;
      readonly confirm: 'none';
    };

/** How the answer came about, for the interface and for tests. */
export type AnswerKind = 'answer' | 'not-found' | 'dunno';

export interface CopilotAnswer {
  readonly kind: AnswerKind;
  readonly topic: CopilotTopicId | null;
  readonly lines: readonly string[];
  readonly cards: readonly CopilotCard[];
  readonly citations: readonly Citation[];
  readonly proposals: readonly CopilotProposal[];
}
