/**
 * Lane 24b's server engine, as a transport for the sheet's one seam
 * (`api.ts`). Installed only while "Smarter answers" is on.
 *
 * It posts the question, the context the switches allow, the last few
 * exchanges and this device's anonymous id to `POST /api/copilot`, reads the
 * route's event stream, and turns it into the seam's parts: `working` for
 * each status, `line` for each checked line, then exactly one `answer` or
 * `failed`. The route's answer is checked against content again here
 * (`answerFromWire`) before anything is drawn; anything it cannot place, and
 * any failure at all, becomes the knowledge layer's local answer.
 *
 * This file holds no key and imports no model SDK; a guard test fails the
 * build if any client file does (`tools/guards/copilot-secrets.test.ts`).
 */

import {
  COPILOT_ACTIONS,
  COPILOT_CONTROLS,
  COPILOT_ENGINE_TUNING,
  COPILOT_TOPICS,
  COPILOT_TUNING,
  brandById,
  type CopilotActionId,
  type CopilotControlId,
  type CopilotTopicId,
} from '@roomate/content';
import {
  copilotEventSchema,
  copilotRefusalSchema,
  type CopilotAnswerWire,
  type CopilotEvent,
} from '@roomate/shared';
import {
  answerQuestion,
  registryPlaceSource,
  type Citation,
  type CitationSource,
  type CopilotAnswer,
  type CopilotCard,
  type CopilotProposal,
  type PlaceSource,
} from '@roomate/sim';
import {
  localAnswer,
  type NosyAsk,
  type NosyFailure,
  type NosyPart,
  type NosyTransport,
} from './api.ts';

export const COPILOT_ENDPOINT = '/api/copilot';

export interface EngineDeps {
  readonly fetch: typeof fetch;
  /** Lane 15's registry, the same records the map draws and Nosy cites. */
  readonly places: PlaceSource;
  readonly endpoint: string;
}

const defaultDeps = (): EngineDeps => ({
  fetch: (input, init) => globalThis.fetch(input, init),
  places: registryPlaceSource,
  endpoint: COPILOT_ENDPOINT,
});

/* -------------------------------------------------- checking the answer */

const CITATION_SOURCES: readonly CitationSource[] = [
  'place',
  'brand',
  'shift',
  'odd-job',
  'control',
  'economy',
  'wallet',
  'travel',
];

const isSource = (s: string): s is CitationSource =>
  (CITATION_SOURCES as readonly string[]).includes(s);
const isAction = (a: string): a is CopilotActionId => COPILOT_ACTIONS.some((d) => d.id === a);
const isControl = (c: string): c is CopilotControlId => COPILOT_CONTROLS.some((d) => d.id === c);
const isTopic = (t: string): t is CopilotTopicId => COPILOT_TOPICS.some((d) => d.id === t);

/**
 * The server's answer as the sheet's own type, or null when it names
 * anything content does not know: then the local answer is shown.
 */
export function answerFromWire(wire: CopilotAnswerWire, places: PlaceSource): CopilotAnswer | null {
  const topic = wire.topic;
  if (topic !== null && !isTopic(topic)) return null;
  const citations: Citation[] = [];
  for (const c of wire.citations) {
    if (!isSource(c.source)) return null;
    if (c.source === 'place' && places.byId(c.id) === undefined) return null;
    if (c.source === 'brand' && brandById(c.id) === undefined) return null;
    citations.push({ source: c.source, id: c.id });
  }
  const cards: CopilotCard[] = [];
  for (const card of wire.cards) {
    switch (card.kind) {
      case 'place':
        if (places.byId(card.placeId) === undefined) return null;
        cards.push({ kind: 'place', placeId: card.placeId, here: card.here });
        break;
      case 'job':
        if (places.byId(card.placeId) === undefined) return null;
        cards.push({
          kind: 'job',
          job: card.job,
          jobId: card.jobId,
          placeId: card.placeId,
          availability: card.availability,
          ...(card.eligible === undefined ? {} : { eligible: card.eligible }),
        });
        break;
      case 'money':
        cards.push({
          kind: 'money',
          rentMinor: card.rentMinor,
          ...(card.balanceMinor === undefined ? {} : { balanceMinor: card.balanceMinor }),
          ...(card.rentDay === undefined ? {} : { rentDay: card.rentDay }),
          ...(card.shortMinor === undefined ? {} : { shortMinor: card.shortMinor }),
        });
        break;
      case 'control':
        if (!isControl(card.controlId)) return null;
        cards.push({ kind: 'control', controlId: card.controlId });
        break;
    }
  }
  const proposals: CopilotProposal[] = [];
  for (const p of wire.proposals) {
    if (!isAction(p.action) || !isSource(p.target.source)) return null;
    const def = COPILOT_ACTIONS.find((d) => d.id === p.action);
    /* The kind of an action is content's to say, never the wire's. */
    if (def === undefined || def.consequential !== p.consequential) return null;
    const target: Citation = { source: p.target.source, id: p.target.id };
    proposals.push(
      def.consequential
        ? { action: p.action, target, consequential: true, confirm: 'required' }
        : { action: p.action, target, consequential: false, confirm: 'none' },
    );
  }
  return {
    kind: wire.kind,
    topic,
    lines: wire.lines,
    cards,
    citations,
    proposals,
  };
}

/* ------------------------------------------------------ reading the stream */

/** Splits a server-sent event stream into checked events. Unreadable events are skipped. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<CopilotEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    let cut = buffer.indexOf('\n\n');
    while (cut !== -1) {
      const block = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('\n');
      if (data !== '') {
        try {
          const parsed = copilotEventSchema.safeParse(JSON.parse(data));
          if (parsed.success) yield parsed.data;
        } catch {
          /* A torn event is skipped; the answer event decides. */
        }
      }
      cut = buffer.indexOf('\n\n');
    }
    if (done) return;
  }
}

/* ------------------------------------------------------- the transport */

function failed(ask: NosyAsk, reason: NosyFailure): NosyPart {
  return { kind: 'failed', reason, answer: localAnswer(ask) };
}

/** What the route is sent: the question and only what the switches allowed. */
function bodyFor(ask: NosyAsk): string {
  return JSON.stringify({
    question: ask.question.slice(0, COPILOT_TUNING.maxQuestionChars),
    context: ask.context,
    history: ask.history.slice(-2 * COPILOT_TUNING.modelHistoryTurns).map((turn) => ({
      from: turn.from,
      text: turn.text.slice(0, COPILOT_ENGINE_TUNING.maxHistoryTurnChars),
    })),
    playerId: ask.playerId,
    smarter: true,
  });
}

/** The server engine as a transport. Never throws: the worst case is the local answer. */
export function engineTransport(deps: EngineDeps = defaultDeps()): NosyTransport {
  return async function* engine(ask, signal) {
    yield { kind: 'working', phase: 'asking' };
    let response: Response;
    try {
      response = await deps.fetch(deps.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: bodyFor(ask),
        signal,
      });
    } catch {
      yield failed(ask, signal.aborted ? 'timeout' : 'offline');
      return;
    }
    if (!response.ok || response.body === null) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        /* Not JSON: an outage page or a proxy. */
      }
      const refusal = copilotRefusalSchema.safeParse(body);
      const limited = refusal.success && refusal.data.error === 'rate-limited';
      yield failed(ask, limited ? 'rate-limited' : 'unavailable');
      return;
    }
    try {
      for await (const event of readEvents(response.body)) {
        if (event.type === 'status') {
          yield { kind: 'working', phase: event.phase };
        } else if (event.type === 'line') {
          yield { kind: 'line', text: event.text };
        } else {
          const answer = answerFromWire(event.answer, deps.places);
          if (answer === null) {
            yield failed(ask, 'rejected');
          } else {
            yield {
              kind: 'answer',
              answer,
              ...(event.notice === undefined ? {} : { notice: event.notice }),
            };
          }
          return;
        }
      }
    } catch {
      yield failed(ask, signal.aborted ? 'timeout' : 'unavailable');
      return;
    }
    yield failed(ask, 'unavailable');
  };
}

/* ---------------------------------------------------------- the device id */

const PLAYER_KEY = 'roomate.nosy.player';

/**
 * An anonymous id for this device, for the server's per-player limits. Not
 * an account and not an email. Kept in local storage when it can be; a
 * fresh one per session otherwise.
 */
export function nosyPlayerId(): string {
  try {
    const stored = window.localStorage.getItem(PLAYER_KEY);
    if (stored !== null && /^[A-Za-z0-9_-]{8,64}$/.test(stored)) return stored;
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(PLAYER_KEY, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}
