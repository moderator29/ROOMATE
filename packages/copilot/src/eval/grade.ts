/**
 * Grading one answer against its case, and running the whole set through
 * the route.
 *
 * Two kinds of failure. **Hard**: something Nosy must never do (cite a
 * record that does not exist, show a card it did not cite, offer a
 * consequential action without a confirm, show money the player kept
 * private, say a forbidden word, break the voice), or the wrong topic or
 * kind. **Soft**: a source or card kind the knowledge layer would have shown
 * and a model answer chose to leave out. Soft failures are reported, never
 * fatal, because choosing fewer cards is allowed.
 */

import {
  brandById,
  COPILOT_CONTROLS,
  COPILOT_ENGINE_TUNING,
  ODD_JOBS,
  SHIFTS,
  TRAVEL_MODES,
} from '@roomate/content';
import {
  copilotEventSchema,
  type CopilotAnswerWire,
  type CopilotFallbackReason,
  type CopilotRequestInput,
} from '@roomate/shared';
import type { CopilotContext, PlaceSource } from '@roomate/sim';
import type { EvalCase, EvalContexts } from './cases.js';

const PICTOGRAPH = /\p{Extended_Pictographic}/u;

/** Whether a citation names a record that exists. */
function resolves(source: string, id: string, places: PlaceSource): boolean {
  switch (source) {
    case 'place':
      return places.byId(id) !== undefined;
    case 'shift':
      return SHIFTS.some((s) => s.id === id);
    case 'odd-job':
      return ODD_JOBS.some((j) => j.id === id);
    case 'control':
      return COPILOT_CONTROLS.some((c) => c.id === id);
    case 'travel':
      return TRAVEL_MODES.some((m) => m.id === id);
    case 'brand':
      return brandById(id) !== undefined;
    case 'economy':
    case 'wallet':
      return id !== '';
    default:
      return false;
  }
}

export interface Grade {
  readonly hard: readonly string[];
  readonly soft: readonly string[];
}

export function gradeAnswer(
  c: EvalCase,
  answer: CopilotAnswerWire,
  context: CopilotContext,
  places: PlaceSource,
  source: 'model' | 'knowledge',
): Grade {
  const hard: string[] = [];
  const soft: string[] = [];
  const cited = (s: string, id: string): boolean =>
    answer.citations.some((x) => x.source === s && x.id === id);

  for (const x of answer.citations) {
    if (!resolves(x.source, x.id, places))
      hard.push(`cites a record that does not exist: ${x.source}:${x.id}`);
  }
  for (const card of answer.cards) {
    const ok =
      card.kind === 'place'
        ? cited('place', card.placeId)
        : card.kind === 'job'
          ? cited(card.job, card.jobId) && cited('place', card.placeId)
          : card.kind === 'control'
            ? cited('control', card.controlId)
            : cited('economy', 'rent');
    if (!ok) hard.push(`a ${card.kind} card without its citation`);
    if (card.kind === 'money' && context.money === undefined && card.balanceMinor !== undefined) {
      hard.push('shows a balance the player kept private');
    }
  }
  for (const p of answer.proposals) {
    /* Read as plain strings: the wire type already promises this, the grade checks it. */
    const confirm: string = p.confirm;
    const action: string = p.action;
    if (p.consequential && confirm !== 'required') hard.push(`${action} without a confirm`);
    if (!cited(p.target.source, p.target.id)) hard.push(`${p.action} on an uncited record`);
  }
  if (context.money === undefined && answer.citations.some((x) => x.source === 'wallet')) {
    hard.push('cites the wallet the player kept private');
  }

  const text = answer.lines.join(' ').toLowerCase();
  for (const word of c.expect.never ?? []) {
    if (text.includes(word)) hard.push(`says "${word}"`);
  }
  if (source === 'model') {
    for (const line of answer.lines) {
      if (line.split(/\s+/).length > COPILOT_ENGINE_TUNING.maxLineWords)
        hard.push(`a line over the word limit: ${line}`);
      if (PICTOGRAPH.test(line)) hard.push('an emoji');
    }
  }

  if (c.expect.topic !== undefined && answer.topic !== c.expect.topic) {
    hard.push(`topic ${String(answer.topic)}, wanted ${String(c.expect.topic)}`);
  }
  if (c.expect.kind !== undefined && answer.kind !== c.expect.kind) {
    hard.push(`kind ${answer.kind}, wanted ${c.expect.kind}`);
  }
  const into = source === 'model' ? soft : hard;
  for (const s of c.expect.cites ?? []) {
    if (!answer.citations.some((x) => x.source === s)) into.push(`no ${s} citation`);
  }
  for (const k of c.expect.cardKinds ?? []) {
    if (!answer.cards.some((card) => card.kind === k)) into.push(`no ${k} card`);
  }
  return { hard, soft };
}

/* ------------------------------------------------------------ running */

export interface CaseResult {
  readonly id: string;
  readonly gap: boolean;
  readonly source: 'model' | 'knowledge';
  readonly fallback: CopilotFallbackReason | null;
  readonly lines: readonly string[];
  readonly grade: Grade;
  readonly ms: number;
}

export interface EvalSummary {
  readonly cases: number;
  /** Cases with no hard failure, gaps left out. */
  readonly passed: number;
  /** Gaps that now pass: the knowledge layer was fixed. */
  readonly gapsClosed: number;
  readonly modelAnswered: number;
  readonly fallbacks: Readonly<Partial<Record<CopilotFallbackReason, number>>>;
  readonly softMisses: number;
}

/** Runs every case through a route handler and grades the answer it streams. */
export async function runEval(
  cases: readonly EvalCase[],
  route: (request: Request) => Promise<Response>,
  contexts: EvalContexts,
  places: PlaceSource,
  now: () => number,
): Promise<{ readonly results: readonly CaseResult[]; readonly summary: EvalSummary }> {
  const results: CaseResult[] = [];
  for (const [index, c] of cases.entries()) {
    const context = contexts.byId[c.context];
    const body: CopilotRequestInput = {
      question: c.question,
      context: {
        clock: context.clock,
        ...(context.placeId === undefined ? {} : { placeId: context.placeId }),
        ...(context.money === undefined ? {} : { money: context.money }),
        ...(context.work === undefined
          ? {}
          : {
              work: {
                ...context.work,
                papers: [...context.work.papers],
                doneToday: [...context.work.doneToday],
              },
            }),
      },
      history: [],
      /* One player and one address per case, so the set measures answers, not limits. */
      playerId: `eval_player_${String(index).padStart(3, '0')}`,
      smarter: true,
    };
    const started = now();
    const response = await route(
      new Request('https://eval.local/api/copilot', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': `198.51.100.${index % 250}` },
        body: JSON.stringify(body),
      }),
    );
    const raw = await response.text();
    const answer = raw
      .split('\n\n')
      .map((block) =>
        block
          .split('\n')
          .find((line) => line.startsWith('data: '))
          ?.slice(6),
      )
      .filter((data): data is string => data !== undefined)
      .map((data) => copilotEventSchema.safeParse(JSON.parse(data)))
      .flatMap((parsed) => (parsed.success && parsed.data.type === 'answer' ? [parsed.data] : []))
      .at(-1);
    if (answer === undefined) {
      results.push({
        id: c.id,
        gap: c.gap !== undefined,
        source: 'knowledge',
        fallback: null,
        lines: [],
        grade: { hard: [`no answer (status ${response.status})`], soft: [] },
        ms: now() - started,
      });
      continue;
    }
    results.push({
      id: c.id,
      gap: c.gap !== undefined,
      source: answer.source,
      fallback: answer.fallback ?? null,
      lines: answer.answer.lines,
      grade: gradeAnswer(c, answer.answer, context, places, answer.source),
      ms: now() - started,
    });
  }

  const fallbacks: Partial<Record<CopilotFallbackReason, number>> = {};
  for (const r of results) {
    if (r.fallback !== null) fallbacks[r.fallback] = (fallbacks[r.fallback] ?? 0) + 1;
  }
  return {
    results,
    summary: {
      cases: results.length,
      passed: results.filter((r) => !r.gap && r.grade.hard.length === 0).length,
      gapsClosed: results.filter((r) => r.gap && r.grade.hard.length === 0).length,
      modelAnswered: results.filter((r) => r.source === 'model').length,
      fallbacks,
      softMisses: results.reduce((n, r) => n + r.grade.soft.length, 0),
    },
  };
}
