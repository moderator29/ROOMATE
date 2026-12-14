/**
 * What this running copy of the route has seen since it started, for the
 * admin panel's live counters (`GET /api/copilot?view=counters`).
 *
 * Counts and times only. Never a question, an answer, a player's context or
 * a key. Latency keeps the last few hundred samples, so memory stays flat.
 */

import type { CopilotFallbackReason } from '@roomate/shared';
import type { CopilotMetric } from './route.js';

const LATENCY_SAMPLES = 200;

export class InstanceCounters {
  readonly startedAt: number;
  questions = 0;
  modelAnswered = 0;
  readonly fallbacks: Partial<Record<CopilotFallbackReason, number>> = {};
  inputTokens = 0;
  outputTokens = 0;
  refusedTools = 0;
  addressRefusals = 0;
  private readonly latency: number[] = [];

  constructor(now: number) {
    this.startedAt = now;
  }

  /** One answered question, from the same metric the logs get. */
  record(metric: CopilotMetric): void {
    this.questions += 1;
    if (metric.source === 'model') this.modelAnswered += 1;
    if (metric.fallback !== null) {
      this.fallbacks[metric.fallback] = (this.fallbacks[metric.fallback] ?? 0) + 1;
    }
    this.inputTokens += metric.inputTokens;
    this.outputTokens += metric.outputTokens;
    this.refusedTools += metric.refusedTools;
    this.latency.push(metric.ms);
    if (this.latency.length > LATENCY_SAMPLES) this.latency.shift();
  }

  /** The 50th and 90th percentile of recent answers, in milliseconds. */
  latencyMs(): { readonly p50: number; readonly p90: number; readonly samples: number } {
    const sorted = [...this.latency].sort((a, b) => a - b);
    const at = (q: number): number =>
      Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0);
    return { p50: at(0.5), p90: at(0.9), samples: sorted.length };
  }
}
