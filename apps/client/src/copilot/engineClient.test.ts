import { COPILOT_ENGINE_VOICE } from '@roomate/content';
import type { CopilotAnswerWire, CopilotEvent } from '@roomate/shared';
import { answerQuestion, registryPlaceSource, type CopilotContext } from '@roomate/sim';
import { describe, expect, it, vi } from 'vitest';
import {
  answerFromWire,
  askNosy,
  type AskNosy,
  type NosyApiDeps,
  type NosyProgress,
} from './engineClient.ts';

const CONTEXT: CopilotContext = { clock: { day: 3, minuteOfDay: 600 } };
const LOCAL = answerQuestion('Where can I eat?', CONTEXT, registryPlaceSource);

function ask(over: Partial<AskNosy> = {}): AskNosy {
  return {
    question: 'Where can I eat?',
    context: CONTEXT,
    history: [],
    smarter: true,
    playerId: 'device_test_0001',
    ...over,
  };
}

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

describe('askNosy', () => {
  it('with "Smarter answers" off, nothing leaves the device', async () => {
    const fetch = vi.fn<NosyApiDeps['fetch']>();
    const reply = await askNosy(ask({ smarter: false }), deps(fetch));
    expect(fetch).not.toHaveBeenCalled();
    expect(reply).toMatchObject({ source: 'knowledge', fallback: 'not-asked' });
    expect(reply.answer).toEqual(LOCAL);
  });

  it('reads the stream: progress, checked lines, then the answer', async () => {
    const seen: NosyProgress[] = [];
    const fetch = vi.fn<NosyApiDeps['fetch']>(() =>
      Promise.resolve(
        stream([
          { type: 'status', phase: 'asking' },
          { type: 'status', phase: 'looking' },
          { type: 'line', text: 'Two good spots.' },
          { type: 'answer', source: 'model', answer: wire() },
        ]),
      ),
    );
    const reply = await askNosy(ask({ onProgress: (p) => seen.push(p) }), deps(fetch));
    expect(reply.source).toBe('model');
    expect(reply.answer.lines).toEqual(['Two good spots.']);
    expect(seen).toEqual([
      { type: 'asking' },
      { type: 'looking' },
      { type: 'line', text: 'Two good spots.' },
    ]);
    const sentBody = fetch.mock.calls[0]?.[1]?.body;
    const sent: unknown = JSON.parse(typeof sentBody === 'string' ? sentBody : 'null');
    expect(sent).toMatchObject({
      question: 'Where can I eat?',
      smarter: true,
      playerId: 'device_test_0001',
    });
  });

  it('an answer naming a place content does not know is never drawn', async () => {
    const bad = wire({ cards: [{ kind: 'place', placeId: 'mainland/nowhere', here: false }] });
    const fetch = vi.fn<NosyApiDeps['fetch']>(() =>
      Promise.resolve(stream([{ type: 'answer', source: 'model', answer: bad }])),
    );
    const reply = await askNosy(ask(), deps(fetch));
    expect(reply).toMatchObject({ source: 'knowledge', fallback: 'rejected' });
    expect(reply.answer).toEqual(LOCAL);
  });

  it('an action marked looking that content says is consequential is never drawn', async () => {
    const go = LOCAL.proposals.find((p) => p.consequential);
    if (go === undefined) throw new Error('a journey on an open place');
    const sneaky = wire({
      proposals: [
        { action: go.action, target: { ...go.target }, consequential: false, confirm: 'none' },
      ],
    });
    const fetch = vi.fn<NosyApiDeps['fetch']>(() =>
      Promise.resolve(stream([{ type: 'answer', source: 'model', answer: sneaky }])),
    );
    expect((await askNosy(ask(), deps(fetch))).fallback).toBe('rejected');
  });

  it('rate limited: the local answer and the friendly line', async () => {
    const fetch = vi.fn<NosyApiDeps['fetch']>(() =>
      Promise.resolve(
        Response.json(
          { error: 'rate-limited', message: COPILOT_ENGINE_VOICE.rateLimited, retryAfter: 30 },
          { status: 429 },
        ),
      ),
    );
    const reply = await askNosy(ask(), deps(fetch));
    expect(reply).toMatchObject({ source: 'knowledge', notice: COPILOT_ENGINE_VOICE.rateLimited });
  });

  it('offline or broken: the local answer, silently', async () => {
    for (const fetch of [
      vi.fn<NosyApiDeps['fetch']>(() => Promise.reject(new TypeError('offline'))),
      vi.fn<NosyApiDeps['fetch']>(() =>
        Promise.resolve(new Response('<html>oops</html>', { status: 502 })),
      ),
      vi.fn<NosyApiDeps['fetch']>(() => Promise.resolve(stream([]))),
    ]) {
      const reply = await askNosy(ask(), deps(fetch));
      expect(reply.source).toBe('knowledge');
      expect(reply.notice).toBeUndefined();
      expect(reply.answer).toEqual(LOCAL);
    }
  });

  it('the server’s knowledge answer keeps its notice', async () => {
    const fetch = vi.fn<NosyApiDeps['fetch']>(() =>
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
    expect(await askNosy(ask(), deps(fetch))).toMatchObject({
      fallback: 'timeout',
      notice: COPILOT_ENGINE_VOICE.slow,
    });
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
