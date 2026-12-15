import { describe, expect, it, vi } from 'vitest';
import { comedyStageSchema } from '@roomate/shared';

vi.stubGlobal('window', globalThis);
vi.mock('./stings.ts', () => ({ playSting: vi.fn() }));

const { presented, toStage } = await import('./feed.ts');

/** A part as it arrives: checked by the same schema the wire uses. */
function message(directions: readonly Record<string, unknown>[]) {
  return comedyStageSchema.parse({
    runId: 'd2-1320-missing-milk',
    bitId: 'missing-milk',
    part: 'setup',
    directions,
  });
}

function one(direction: Record<string, unknown>) {
  const [first] = message([direction]).directions;
  if (first === undefined) throw new Error('the schema dropped the direction');
  return presented(first);
}

describe('the comedy feed', () => {
  it('keeps the beats the screens present', () => {
    expect(
      one({ atMs: 0, ms: 900, beat: 'say', who: 'boss', line: 'Milk?', tone: 'loud' }),
    ).toEqual({ atMs: 0, ms: 900, beat: 'say', who: 'boss', line: 'Milk?', tone: 'loud' });
    expect(one({ atMs: 5, ms: 1100, beat: 'catchCam', on: 'local' })).toMatchObject({
      beat: 'catchCam',
      on: 'local',
    });
    expect(one({ atMs: 5, ms: 400, beat: 'sting', sting: 'catch' })).toMatchObject({
      beat: 'sting',
      sting: 'catch',
    });
    expect(one({ atMs: 9, ms: 0, beat: 'choice', chooserId: 'local' })).toMatchObject({
      beat: 'choice',
      chooserId: 'local',
    });
    expect(
      one({
        atMs: 9,
        ms: 0,
        beat: 'chip',
        who: 'local',
        chip: { kind: 'nickname', name: 'Milk Monster' },
      }),
    ).toMatchObject({ beat: 'chip', chip: { kind: 'nickname', name: 'Milk Monster' } });
  });

  it('reads an unknown tone as calm rather than dropping the line', () => {
    expect(
      one({ atMs: 0, ms: 900, beat: 'say', who: 'boss', line: 'Hm.', tone: 'mumble' }),
    ).toMatchObject({
      tone: 'calm',
    });
  });

  it('skips a direction that does not hold together', () => {
    expect(one({ atMs: 0, ms: 900, beat: 'say', who: 'boss' })).toBeNull();
    expect(one({ atMs: 0, ms: 900, beat: 'sting', sting: 'kazoo' })).toBeNull();
    expect(
      one({ atMs: 0, ms: 0, beat: 'chip', who: 'local', chip: { kind: 'bond', up: true } }),
    ).toBeNull();
    expect(
      one({ atMs: 0, ms: 0, beat: 'chip', who: 'local', chip: { kind: 'need', need: 'hunger' } }),
    ).toBeNull();
  });

  it('leaves bodies and props to World', () => {
    expect(one({ atMs: 0, ms: 900, beat: 'move', who: 'local', to: { kind: 'door' } })).toBeNull();
  });

  it('keeps the part as long as its latest beat', () => {
    const stage = toStage(
      message([
        { atMs: 0, ms: 4000, beat: 'move', who: 'local', to: { kind: 'door' } },
        { atMs: 500, ms: 900, beat: 'say', who: 'boss', line: 'Milk?', tone: 'loud' },
      ]),
    );
    expect(stage.directions.map((d) => d.beat)).toEqual(['say', 'wait']);
    expect(stage.directions.at(-1)).toEqual({ atMs: 4000, ms: 0, beat: 'wait' });
    expect(stage).toMatchObject({
      runId: 'd2-1320-missing-milk',
      bitId: 'missing-milk',
      part: 'setup',
    });
  });
});
