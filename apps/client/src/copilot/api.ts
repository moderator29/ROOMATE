/**
 * How Nosy's sheet asks a question: the one seam between the interface and
 * the server engine (`packages/copilot`, `POST /api/copilot`).
 *
 * - "Smarter answers" off: the knowledge layer answers on the device and no
 *   question leaves it (`docs/design/COPILOT.md` §8).
 * - On: the question, the context the switches allow and the last few turns
 *   go to the route. Its stream is read as it comes (`onEvent`: asking,
 *   looking, each checked line), and its one answer is checked again here
 *   against content before anything is drawn.
 * - Any failure (offline, slow, refused, an answer naming something content
 *   does not know) and the local knowledge answer is shown instead.
 *
 * This file holds no key and imports no model SDK; a guard test fails the
 * build if any client file does (`tools/guards/copilot-secrets.test.ts`).
 */

import {
  COPILOT_ACTIONS,
  COPILOT_CONTROLS,
  COPILOT_ENGINE_TUNING,
  COPILOT_ENGINE_VOICE,
  COPILOT_TOPICS,
  COPILOT_TUNING,
  type CopilotActionId,
  type CopilotControlId,
  type CopilotTopicId,
} from '@roomate/content';
import {
  copilotEventSchema,
  copilotRefusalSchema,
  type CopilotAnswerWire,
  type CopilotEvent,
  type CopilotFallbackReason,
} from '@roomate/shared';
import {
  answerQuestion,
  registryPlaceSource,
  type Citation,
  type CitationSource,
  type CopilotAnswer,
  type CopilotCard,
  type CopilotContext,
  type CopilotProposal,
  type PlaceSource,
} from '@roomate/sim';

export const COPILOT_ENDPOINT = '/api/copilot';

export interface NosyHistoryTurn {
  readonly from: 'player' | 'nosy';
  readonly text: string;
}

/** What the sheet hears while it waits. Lines arrive already checked by the server. */
export type NosyProgress =
  | { readonly type: 'asking' }
  | { readonly type: 'looking' }
  | { readonly type: 'line'; readonly text: string };

export interface AskNosy {
  readonly question: string;
  readonly context: CopilotContext;
  readonly history: readonly NosyHistoryTurn[];
  /** The "Smarter answers" switch. */
  readonly smarter: boolean;
  readonly playerId: string;
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: NosyProgress) => void;
}

export interface NosyReply {
  readonly answer: CopilotAnswer;
  readonly source: 'model' | 'knowledge';
  /** A line from content to show above the answer (rate limited, slow), when one applies. */
  readonly notice?: string;
  readonly fallback?: CopilotFallbackReason;
}

export interface NosyApiDeps {
  readonly fetch: typeof fetch;
  readonly places: PlaceSource;
  readonly endpoint: string;
}

const defaultDeps = (): NosyApiDeps => ({
  fetch: (input, init) => globalThis.fetch(input, init),
  /* Lane 15's registry, the same records the map draws and Nosy cites. */
  places: registryPlaceSource,
  endpoint: COPILOT_ENDPOINT,
});

/* -------------------------------------------------- checking the answer */

const CITATION_SOURCES: readonly CitationSource[] = [
  'place',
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

/* ------------------------------------------------------------- asking */

function local(
  ask: AskNosy,
  places: PlaceSource,
  fallback: CopilotFallbackReason,
  notice?: string,
): NosyReply {
  return {
    answer: answerQuestion(ask.question, ask.context, places),
    source: 'knowledge',
    fallback,
    ...(notice === undefined ? {} : { notice }),
  };
}

/** Asks Nosy one question. Never throws: the worst case is the local answer. */
export async function askNosy(ask: AskNosy, deps: NosyApiDeps = defaultDeps()): Promise<NosyReply> {
  if (!ask.smarter) return local(ask, deps.places, 'not-asked');

  const timeout = new AbortController();
  /* The server gives up at its own timeout; a little more here covers the trip. */
  const timer = setTimeout(
    () => timeout.abort(),
    (COPILOT_ENGINE_TUNING.timeoutSeconds + 2) * 1000,
  );
  const onAbort = (): void => timeout.abort();
  ask.signal?.addEventListener('abort', onAbort);
  try {
    const response = await deps.fetch(deps.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        question: ask.question.slice(0, COPILOT_TUNING.maxQuestionChars),
        context: ask.context,
        history: ask.history.slice(-COPILOT_TUNING.modelHistoryTurns).map((turn) => ({
          from: turn.from,
          text: turn.text.slice(0, COPILOT_ENGINE_TUNING.maxHistoryTurnChars),
        })),
        playerId: ask.playerId,
        smarter: true,
      }),
      signal: timeout.signal,
    });
    if (!response.ok || response.body === null) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        /* Not JSON: an outage page or a proxy. Treated as a provider error. */
      }
      const refusal = copilotRefusalSchema.safeParse(body);
      const limited = refusal.success && refusal.data.error === 'rate-limited';
      return local(
        ask,
        deps.places,
        limited ? 'rate-limited' : 'provider-error',
        limited ? COPILOT_ENGINE_VOICE.rateLimited : undefined,
      );
    }
    for await (const event of readEvents(response.body)) {
      if (event.type === 'status') ask.onProgress?.({ type: event.phase });
      else if (event.type === 'line') ask.onProgress?.({ type: 'line', text: event.text });
      else {
        const answer = answerFromWire(event.answer, deps.places);
        if (answer === null) return local(ask, deps.places, 'rejected');
        return {
          answer,
          source: event.source,
          ...(event.fallback === undefined ? {} : { fallback: event.fallback }),
          ...(event.notice === undefined ? {} : { notice: event.notice }),
        };
      }
    }
    return local(ask, deps.places, 'provider-error');
  } catch {
    const slow = timeout.signal.aborted && ask.signal?.aborted !== true;
    return slow
      ? local(ask, deps.places, 'timeout', COPILOT_ENGINE_VOICE.slow)
      : local(ask, deps.places, 'provider-error');
  } finally {
    clearTimeout(timer);
    ask.signal?.removeEventListener('abort', onAbort);
  }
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
