/**
 * The one seam between Nosy's sheet and whatever answers it.
 *
 * The sheet calls `askNosy` and reads a stream of parts. Today the only
 * transport is the knowledge layer on this device (`localTransport`), which
 * answers at once. Lane 24b's server engine plugs in a second transport that
 * streams model prose; the sheet does not change.
 *
 * The contract every transport keeps:
 *
 * 1. **Cards and proposals only ever come from the knowledge layer.** A part
 *    of kind `answer` carries a `CopilotAnswer`, whose every card and
 *    proposal cites a real record (`packages/sim/src/copilot`). Model prose
 *    arrives as `text` parts and is words only: it can never carry an action.
 * 2. **Exactly one `answer` or one `failed` part ends every stream.** A
 *    failure always brings the local answer with it, so the player is never
 *    left with nothing (`docs/design/COPILOT.md` §7).
 * 3. **Nothing consequential happens here.** A transport answers; the
 *    confirm card and the game's own intents act (`dispatch.ts`).
 */

import { COPILOT_TUNING } from '@roomate/content';
import {
  answerQuestion,
  registryPlaceSource,
  type CopilotAnswer,
  type CopilotContext,
} from '@roomate/sim';

/** One earlier exchange, as the sheet holds it. Text only. */
export interface NosyHistoryTurn {
  readonly question: string;
  /** Nosy's lines as shown, joined. Never cards: those are re-derived. */
  readonly said: string;
}

export interface NosyAsk {
  readonly question: string;
  /** Only what the player's privacy switches allow (`context.ts`). */
  readonly context: CopilotContext;
  /** At most `COPILOT_TUNING.modelHistoryTurns`, oldest first. */
  readonly history: readonly NosyHistoryTurn[];
}

export type NosyFailure = 'offline' | 'rate-limited' | 'timeout' | 'unavailable';

export type NosyPart =
  /** Still working; the sheet shows its pencil strokes. */
  | { readonly kind: 'working' }
  /** A piece of model prose, to be appended to what came before. */
  | { readonly kind: 'text'; readonly delta: string }
  /** The grounded answer: lines, cards, citations, proposals. Ends the stream. */
  | { readonly kind: 'answer'; readonly answer: CopilotAnswer }
  /** It went wrong; here is the local answer instead. Ends the stream. */
  | { readonly kind: 'failed'; readonly reason: NosyFailure; readonly answer: CopilotAnswer };

export type NosyTransport = (ask: NosyAsk, signal: AbortSignal) => AsyncIterable<NosyPart>;

/** The knowledge layer's own answer, on this device. */
export function localAnswer(ask: NosyAsk): CopilotAnswer {
  return answerQuestion(
    ask.question.slice(0, COPILOT_TUNING.maxQuestionChars),
    ask.context,
    registryPlaceSource,
  );
}

/** Answers from the knowledge layer at once. Never fails, never leaves the device. */
export const localTransport: NosyTransport = (ask) =>
  once({ kind: 'answer', answer: localAnswer(ask) });

/** A stream of one part, already settled. */
function once(part: NosyPart): AsyncIterable<NosyPart> {
  return {
    [Symbol.asyncIterator]: () => {
      let sent = false;
      return {
        next: (): Promise<IteratorResult<NosyPart, undefined>> => {
          if (sent) return Promise.resolve({ done: true, value: undefined });
          sent = true;
          return Promise.resolve({ done: false, value: part });
        },
      };
    },
  };
}

let transport: NosyTransport = localTransport;

/** Plugs in the transport the sheet will use. Lane 24b's engine calls this. */
export function setNosyTransport(next: NosyTransport): void {
  transport = next;
}

/**
 * Asks, and yields parts until the answer. Whatever the transport does, the
 * stream ends with an `answer` or a `failed` part carrying the local answer.
 */
export async function* askNosy(ask: NosyAsk, signal: AbortSignal): AsyncGenerator<NosyPart> {
  try {
    for await (const part of transport(ask, signal)) {
      yield part;
      if (part.kind === 'answer' || part.kind === 'failed') return;
    }
  } catch {
    yield {
      kind: 'failed',
      reason: signal.aborted ? 'timeout' : 'unavailable',
      answer: localAnswer(ask),
    };
    return;
  }
  /* A transport that stopped without an answer still owes the player one. */
  yield { kind: 'failed', reason: 'unavailable', answer: localAnswer(ask) };
}
