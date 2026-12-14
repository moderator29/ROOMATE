import { COPILOT_ENGINE_VOICE } from '@roomate/content';
import type { CopilotAnswerWire, CopilotEvent } from '@roomate/shared';
import { answerQuestion, registryPlaceSource, type CopilotContext } from '@roomate/sim';
import { describe, expect, it, vi } from 'vitest';
import { askNosy, localTransport, setNosyTransport, type NosyAsk, type NosyPart } from './api.ts';
import { answerFromWire, engineTransport, type EngineDeps } from './engineClient.ts';

const CONTEXT: CopilotContext = { clock: { day: 3, minuteOfDay: 600 } };
const LOCAL = answerQuestion('Where can I eat?', CONTEXT, registryPlaceSource);

const ASK: NosyAsk = {
  question: 'Where can I eat?',
  context: CONTEXT,
  history: [
    { from: 'player', text: 'Hello' },
    { from: 'nosy', text: 'Lost, broke or curious?' },
  ],
  playerId: 'device_test_0001',
};

function stream(events: readonly CopilotEvent[]): Response {
  const text = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
  const bytes = new TextEncoder().encode(text);
  /* Split mid-event, as a network would. */
  const cut = Math.floor(bytes.length / 2);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, cut));
      controller.enqueue(bytes.slice(cut));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

function deps(fetch: NosyApiDeps['fetch']): NosyApiDeps {
  return { fetch, places: registryPlaceSource, endpoint: '/api/copilot' };
}

const wire = (over: Partial<CopilotAnswerWire> = {}): CopilotAnswerWire => ({
  kind: LOCAL.kind,
  topic: LOCAL.topic,
  lines: ['Two good spots.'],
  cards: LOCAL.cards.map((c) => ({ ...c })),
  citations: LOCAL.citations.map((c) => ({ ...c })),
  proposals: LOCAL.proposals.map((p) => ({ ...p, target: { ...p.target } })),
  ...over,
});

/** Asks through the seam with the engine installed, and collects every part. */
async function through(fetch: EngineDeps['fetch']): Promise<NosyPart[]> {
  setNosyTransport(
    engineTransport({ fetch, places: registryPlaceSource, endpoint: '/api/copilot' }),
  );
  const parts: NosyPart[] = [];
  try {
    for await (const part of askNosy(ASK, new AbortController().signal)) parts.push(part);
  } finally {
    setNosyTransport(localTransport);
  }
  return parts;
}

describe('the engine transport', () => {
  it('turns the stream into parts: steps, checked lines, then the answer', async () => {
    const fetch = vi.fn<EngineDeps['fetch']>(() =>
      Promise.resolve(
        stream([
          { type: 'status', phase: 'asking' },
          { type: 'status', phase: 'looking' },
          { type: 'line', text: 'Two good spots.' },
          { type: 'answer', source: 'model', answer: wire() },
        ]),
      ),
    );
    const parts = await through(fetch);
    expect(parts.map((p) => p.kind)).toEqual(['working', 'working', 'working', 'line', 'answer']);
    expect(parts[2]).toEqual({ kind: 'working', phase: 'looking' });
    const last = parts.at(-1);
    expect(last?.kind === 'answer' ? last.answer.lines : null).toEqual(['Two good spots.']);
    const sentBody = fetch.mock.calls[0]?.[1]?.body;
    const sent: unknown = JSON.parse(typeof sentBody === 'string' ? sentBody : 'null');
    expect(sent).toMatchObject({
      question: 'Where can I eat?',
      smarter: true,
      playerId: 'device_test_0001',
      history: ASK.history,
    });
  });

  it('never draws an answer naming a place content does not know', async () => {
    const bad = wire({ cards: [{ kind: 'place', placeId: 'mainland/nowhere', here: false }] });
    const parts = await through(() =>
      Promise.resolve(stream([{ type: 'answer', source: 'model', answer: bad }])),
    );
    expect(parts.at(-1)).toEqual({ kind: 'failed', reason: 'rejected', answer: LOCAL });
  });

  it('never draws a consequential action dressed as a looking one', async () => {
    const go = LOCAL.proposals.find((p) => p.consequential);
    if (go === undefined) throw new Error('a journey on an open place');
    const sneaky = wire({
      proposals: [
        { action: go.action, target: { ...go.target }, consequential: false, confirm: 'none' },
      ],
    });
    const parts = await through(() =>
      Promise.resolve(stream([{ type: 'answer', source: 'model', answer: sneaky }])),
    );
    expect(parts.at(-1)).toMatchObject({ kind: 'failed', reason: 'rejected' });
  });

  it('rate limited: the local answer, marked so the sheet can say so', async () => {
    const parts = await through(() =>
      Promise.resolve(
        Response.json(
          { error: 'rate-limited', message: COPILOT_ENGINE_VOICE.rateLimited, retryAfter: 30 },
          { status: 429 },
        ),
      ),
    );
    expect(parts.at(-1)).toEqual({ kind: 'failed', reason: 'rate-limited', answer: LOCAL });
  });

  it('offline, broken or silent: the local answer', async () => {
    for (const fetch of [
      vi.fn<EngineDeps['fetch']>(() => Promise.reject(new TypeError('offline'))),
      vi.fn<EngineDeps['fetch']>(() =>
        Promise.resolve(new Response('<html>oops</html>', { status: 502 })),
      ),
      vi.fn<EngineDeps['fetch']>(() => Promise.resolve(stream([]))),
    ]) {
      const last = (await through(fetch)).at(-1);
      expect(last?.kind).toBe('failed');
      expect(last?.kind === 'failed' ? last.answer : null).toEqual(LOCAL);
    }
  });

  it('keeps the notice the server put on its own knowledge answer', async () => {
    const parts = await through(() =>
      Promise.resolve(
        stream([
          {
            type: 'answer',
            source: 'knowledge',
            answer: wire(),
            fallback: 'timeout',
            notice: COPILOT_ENGINE_VOICE.slow,
          },
        ]),
      ),
    );
    expect(parts.at(-1)).toMatchObject({ kind: 'answer', notice: COPILOT_ENGINE_VOICE.slow });
  });

  it('with the switch off, nothing leaves the device', async () => {
    const fetch = vi.fn<EngineDeps['fetch']>();
    setNosyTransport(localTransport);
    const parts: NosyPart[] = [];
    for await (const part of askNosy(ASK, new AbortController().signal)) parts.push(part);
    expect(fetch).not.toHaveBeenCalled();
    expect(parts).toEqual([{ kind: 'answer', answer: LOCAL }]);
  });
});

describe('answerFromWire', () => {
  it('rebuilds the knowledge answer exactly', () => {
    expect(answerFromWire(wire({ lines: [...LOCAL.lines] }), registryPlaceSource)).toEqual(LOCAL);
  });

  it('refuses an unknown topic, control or action', () => {
    expect(answerFromWire(wire({ topic: 'crypto-tips' }), registryPlaceSource)).toBeNull();
    expect(
      answerFromWire(wire({ cards: [{ kind: 'control', controlId: 'fly' }] }), registryPlaceSource),
    ).toBeNull();
    expect(
      answerFromWire(
        wire({
          proposals: [
            {
              action: 'pay-now',
              target: { source: 'wallet', id: 'balance' },
              consequential: true,
              confirm: 'required',
            },
          ],
        }),
        registryPlaceSource,
      ),
    ).toBeNull();
  });
});
