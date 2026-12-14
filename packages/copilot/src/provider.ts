/**
 * The seam between Nosy's route and whatever answers (`COPILOT.md` §9).
 *
 * Two providers. The knowledge-only one is the default and needs nothing:
 * it returns the knowledge layer's answer as it is. The Anthropic one
 * (`anthropic.ts`) may only rephrase and choose among the same results, and
 * falls back to them on any doubt. Neither performs anything.
 */

import type { CopilotFallbackReason } from '@roomate/shared';
import type { CopilotAnswer, CopilotContext, PlaceSource, Registry } from '@roomate/sim';

export interface ProviderRequest {
  readonly question: string;
  readonly context: CopilotContext;
  /** Earlier turns, oldest first, as the client chose to send them. */
  readonly history: readonly { readonly from: 'player' | 'nosy'; readonly text: string }[];
  /** The knowledge layer's answer to this question: the grounding and the fallback. */
  readonly knowledge: CopilotAnswer;
  readonly places: PlaceSource;
  readonly registry: Registry;
}

export interface ProviderUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export const NO_USAGE: ProviderUsage = { inputTokens: 0, outputTokens: 0 };

export type ProviderReply =
  | {
      readonly source: 'model';
      readonly answer: CopilotAnswer;
      readonly usage: ProviderUsage;
      /** Tool names the model asked for that are not Nosy's, never run. */
      readonly refusedTools: readonly string[];
    }
  | {
      readonly source: 'knowledge';
      readonly answer: CopilotAnswer;
      readonly fallback: CopilotFallbackReason;
      readonly usage: ProviderUsage;
      readonly refusedTools: readonly string[];
    };

/** What a provider may tell the route while it works. */
export interface ProviderProgress {
  readonly looking: () => void;
}

export interface CopilotProvider {
  readonly id: 'knowledge' | 'anthropic';
  answer(
    request: ProviderRequest,
    signal: AbortSignal,
    progress: ProviderProgress,
  ): Promise<ProviderReply>;
}

/** The default: the knowledge layer's answer, word for word. */
export const knowledgeOnlyProvider: CopilotProvider = {
  id: 'knowledge',
  answer: (request) =>
    Promise.resolve({
      source: 'knowledge',
      answer: request.knowledge,
      fallback: 'no-key',
      usage: NO_USAGE,
      refusedTools: [],
    }),
};
