import { describe, expect, it } from 'vitest';
import { askNosy, localTransport, setNosyTransport, type NosyAsk, type NosyPart } from './api.ts';

const ASK: NosyAsk = {
  question: 'Where can I eat?',
  context: { clock: { day: 3, minuteOfDay: 540 } },
  history: [],
  playerId: 'device_test_0001',
};

async function collect(signal = new AbortController().signal): Promise<NosyPart[]> {
  const parts: NosyPart[] = [];
  for await (const part of askNosy(ASK, signal)) parts.push(part);
  return parts;
}

describe('the seam the sheet asks through', () => {
  it('answers from the knowledge layer by default, in one part', async () => {
    setNosyTransport(localTransport);
    const parts = await collect();
    expect(parts).toHaveLength(1);
    expect(parts[0]?.kind).toBe('answer');
  });

  it('passes prose through and ends on the grounded answer', async () => {
    setNosyTransport(async function* engine(ask) {
      yield { kind: 'working', phase: 'asking' };
      yield { kind: 'line', text: 'Try the market.' };
      for await (const part of localTransport(ask, new AbortController().signal)) yield part;
    });
    const kinds = (await collect()).map((p) => p.kind);
    expect(kinds).toEqual(['working', 'line', 'answer']);
    setNosyTransport(localTransport);
  });

  it('falls back to the local answer when an engine throws or stops short', async () => {
    // eslint-disable-next-line require-yield -- an engine that fails before saying anything
    setNosyTransport(async function* broken() {
      await Promise.resolve();
      throw new Error('down');
    });
    const failed = await collect();
    expect(failed.at(-1)).toMatchObject({ kind: 'failed', reason: 'unavailable' });

    setNosyTransport(async function* silent() {
      await Promise.resolve();
      yield { kind: 'line', text: 'Hmm' };
    });
    const short = await collect();
    expect(short.at(-1)?.kind).toBe('failed');
    setNosyTransport(localTransport);
  });

  it('calls a cut-off engine a timeout', async () => {
    const controller = new AbortController();
    setNosyTransport(async function* slow(_ask, signal) {
      yield { kind: 'working', phase: 'asking' };
      controller.abort();
      await Promise.resolve();
      if (signal.aborted) throw new Error('aborted');
    });
    const parts = await collect(controller.signal);
    expect(parts.at(-1)).toMatchObject({ kind: 'failed', reason: 'timeout' });
    setNosyTransport(localTransport);
  });
});
