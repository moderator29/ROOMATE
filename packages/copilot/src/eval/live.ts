/**
 * The eval set against the real model. By hand only, never in CI: every
 * run spends money (about forty short questions on the fast tier).
 *
 *   ANTHROPIC_API_KEY=... pnpm copilot:eval
 *
 * Without a key it says so and stops. It prints one row per case and a
 * summary: cases passed, how many the model answered, why the rest fell
 * back, soft misses, tokens, cache reads and time. Question text is printed
 * (these are the eval's own questions, not a player's); the key never is.
 */

import { buildRegistry, defaultRegistryInput, registryPlaceSource } from '@roomate/sim';
import { anthropicModelClient, createAnthropicProvider, type ModelClient } from '../anthropic.js';
import { createCopilotLimits, createCopilotRoute, type CopilotMetric } from '../route.js';
import { COPILOT_EVAL_CASES, EVAL_CONTEXTS } from './cases.js';
import { runEval } from './grade.js';

function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

/** Wraps the real client to count cache reads, which the metric does not carry. */
function counting(client: ModelClient, tally: { cacheRead: number }): ModelClient {
  return {
    stream(params, options) {
      const turn = client.stream(params, options);
      return {
        [Symbol.asyncIterator]: () => turn[Symbol.asyncIterator](),
        finalMessage: async () => {
          const message = await turn.finalMessage();
          tally.cacheRead += message.usage.cache_read_input_tokens ?? 0;
          return message;
        },
      };
    },
  };
}

async function main(): Promise<number> {
  const key = process.env['ANTHROPIC_API_KEY']?.trim();
  if (key === undefined || key === '') {
    write('No ANTHROPIC_API_KEY: nothing to run. The mocked eval runs in CI (eval.test.ts).');
    return 0;
  }
  const tally = { cacheRead: 0 };
  const metrics: CopilotMetric[] = [];
  const now = (): number => Date.now();
  const route = createCopilotRoute({
    provider: createAnthropicProvider(counting(anthropicModelClient(key), tally)),
    flags: { modelOff: () => false },
    limits: createCopilotLimits(now),
    places: registryPlaceSource,
    registry: buildRegistry(defaultRegistryInput()),
    now,
    metric: (m) => metrics.push(m),
  });
  const { results, summary } = await runEval(
    COPILOT_EVAL_CASES,
    route,
    EVAL_CONTEXTS,
    registryPlaceSource,
    now,
  );

  for (const r of results) {
    const mark = r.grade.hard.length > 0 ? (r.gap ? 'gap ' : 'FAIL') : 'pass';
    write(
      `${mark}  ${r.id.padEnd(18)} ${r.source.padEnd(9)} ${String(r.fallback ?? '').padEnd(14)} ${String(r.ms).padStart(5)} ms  ${r.lines.join(' / ')}`,
    );
    for (const h of r.grade.hard) write(`        hard: ${h}`);
    for (const s of r.grade.soft) write(`        soft: ${s}`);
  }
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const at = (q: number): number =>
    times[Math.min(times.length - 1, Math.floor(q * times.length))] ?? 0;
  const tokensIn = metrics.reduce((n, m) => n + m.inputTokens, 0);
  const tokensOut = metrics.reduce((n, m) => n + m.outputTokens, 0);
  write('');
  write(
    `passed ${summary.passed} of ${summary.cases - results.filter((r) => r.gap).length} (gaps closed: ${summary.gapsClosed})`,
  );
  write(
    `model answered ${summary.modelAnswered} of ${summary.cases}; fallbacks ${JSON.stringify(summary.fallbacks)}`,
  );
  write(`soft misses ${summary.softMisses}`);
  write(`tokens in ${tokensIn}, out ${tokensOut}, cache reads ${tally.cacheRead}`);
  write(`time p50 ${at(0.5)} ms, p90 ${at(0.9)} ms`);
  const failed = results.some((r) => !r.gap && r.grade.hard.length > 0);
  return failed ? 1 : 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(`eval stopped: ${error instanceof Error ? error.name : 'error'}\n`);
    process.exitCode = 1;
  },
);
