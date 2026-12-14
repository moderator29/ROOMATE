/**
 * The Anthropic provider: Claude rephrases and chooses among what the game
 * found, through tools that only read real data (`tools.ts`), and every
 * word it returns is checked (`validate.ts`). On any doubt (a refusal, a cut
 * answer, an invented reference, too many turns) the knowledge layer's own
 * answer is used instead.
 *
 * The client is injected, so tests run with a fake and CI never calls the
 * API. The key is read by `vercel.ts` from the server environment and passed
 * straight to the SDK; this file never sees it.
 */

import Anthropic from '@anthropic-ai/sdk';
import { COPILOT_ENGINE_TUNING } from '@roomate/content';
import type { CopilotAnswer } from '@roomate/sim';
import { Grounding } from './grounding.js';
import { COPILOT_SYSTEM_PROMPT, firstMessage } from './prompt.js';
import type {
  CopilotProvider,
  ProviderProgress,
  ProviderReply,
  ProviderRequest,
  ProviderUsage,
} from './provider.js';
import { COPILOT_TOOLS, REPLY_TOOL, isCopilotTool, runCopilotTool } from './tools.js';
import { checkPlainText, checkReply } from './validate.js';

const T = COPILOT_ENGINE_TUNING;

/** One streamed model turn: its events, then the whole message. */
export interface ModelTurn extends AsyncIterable<Anthropic.MessageStreamEvent> {
  finalMessage(): Promise<Anthropic.Message>;
}

/** The part of the SDK client Nosy uses. A fake in tests, the SDK in production. */
export interface ModelClient {
  stream(params: Anthropic.MessageStreamParams, options: { signal: AbortSignal }): ModelTurn;
}

/** The real client. One retry at most: the player is waiting, and the knowledge answer is ready. */
export function anthropicModelClient(apiKey: string): ModelClient {
  const client = new Anthropic({
    apiKey,
    maxRetries: 1,
    timeout: T.timeoutSeconds * 1000,
  });
  return {
    stream: (params, options) => client.messages.stream(params, options),
  };
}

/** Thrown inside the loop when the answer must come from the knowledge layer. */
class Fallback extends Error {
  constructor(readonly reason: 'refused' | 'rejected') {
    super(reason);
  }
}

function addUsage(total: ProviderUsage, usage: Anthropic.Usage): ProviderUsage {
  return {
    inputTokens:
      total.inputTokens +
      usage.input_tokens +
      (usage.cache_creation_input_tokens ?? 0) +
      (usage.cache_read_input_tokens ?? 0),
    outputTokens: total.outputTokens + usage.output_tokens,
  };
}

export function createAnthropicProvider(client: ModelClient): CopilotProvider {
  return {
    id: 'anthropic',
    async answer(
      request: ProviderRequest,
      signal: AbortSignal,
      progress: ProviderProgress,
    ): Promise<ProviderReply> {
      const grounding = new Grounding();
      const world = {
        context: request.context,
        places: request.places,
        registry: request.registry,
        grounding,
      };
      const refusedTools: string[] = [];
      let usage: ProviderUsage = { inputTokens: 0, outputTokens: 0 };
      const messages: Anthropic.MessageParam[] = [
        { role: 'user', content: firstMessage(request, world) },
      ];

      const fallback = (reason: 'refused' | 'rejected'): ProviderReply => ({
        source: 'knowledge',
        answer: request.knowledge,
        fallback: reason,
        usage,
        refusedTools,
      });
      const model = (answer: CopilotAnswer): ProviderReply => ({
        source: 'model',
        answer,
        usage,
        refusedTools,
      });

      try {
        for (let turn = 0; turn < T.maxModelTurns; turn += 1) {
          const stream = client.stream(
            {
              model: T.model,
              max_tokens: T.maxOutputTokens,
              system: [
                { type: 'text', text: COPILOT_SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
              ],
              tools: [...COPILOT_TOOLS],
              tool_choice: { type: 'auto' },
              thinking: { type: 'adaptive' },
              output_config: { effort: T.effort },
              messages,
            },
            { signal },
          );
          for await (const event of stream) {
            if (
              event.type === 'content_block_start' &&
              event.content_block.type === 'tool_use' &&
              event.content_block.name !== REPLY_TOOL
            ) {
              progress.looking();
            }
          }
          const message = await stream.finalMessage();
          usage = addUsage(usage, message.usage);

          if (message.stop_reason === 'refusal') throw new Fallback('refused');
          /* A cut turn may hold a tool input that parsed but is incomplete. */
          if (message.stop_reason === 'max_tokens') throw new Fallback('rejected');

          const calls = message.content.filter(
            (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
          );
          const reply = calls.find((call) => call.name === REPLY_TOOL);
          if (reply !== undefined) {
            const checked = checkReply(reply.input, grounding, request.knowledge);
            return checked.ok ? model(checked.answer) : fallback('rejected');
          }
          if (calls.length === 0) {
            const text = message.content
              .filter((block): block is Anthropic.TextBlock => block.type === 'text')
              .map((block) => block.text)
              .join('\n');
            const checked = checkPlainText(text, grounding, request.knowledge);
            return checked.ok ? model(checked.answer) : fallback('rejected');
          }

          const results: Anthropic.ToolResultBlockParam[] = calls.map((call) => {
            if (!isCopilotTool(call.name)) {
              refusedTools.push(call.name);
              return {
                type: 'tool_result',
                tool_use_id: call.id,
                content: JSON.stringify({ error: 'no such tool' }),
                is_error: true,
              };
            }
            const outcome = runCopilotTool(call.name, call.input, world);
            return {
              type: 'tool_result',
              tool_use_id: call.id,
              content: outcome.content,
              ...(outcome.ok ? {} : { is_error: true }),
            };
          });
          messages.push({ role: 'assistant', content: message.content });
          messages.push({ role: 'user', content: results });
        }
        return fallback('rejected');
      } catch (error) {
        if (error instanceof Fallback) return fallback(error.reason);
        throw error;
      }
    },
  };
}
