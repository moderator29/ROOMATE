/**
 * He runs the length of Market Row and nothing gets between him and the lens.
 *
 * Both pavements, both ways, from against the shop fronts to out by the kerb,
 * on every size it is played at. On 23 December a speed sign, a lamp, a
 * traffic light and a stop's post each hid him whole, and at the café's
 * corner the lens jumped onto his back.
 */

import { describe, expect, it } from 'vitest';
import { MOVEMENT } from '@roomate/content';
import { filmStreet, type StreetFrame } from './streetWalk.testkit.ts';

const SIZES = [
  ['390x844', 390 / 844],
  ['360x740', 360 / 740],
  ['844x390', 844 / 390],
  ['1440x900', 1440 / 900],
] as const;
/** The north pavement and the south one: by the wall, down the middle, along the posts, by the kerb. */
const LANES = [17.4, 18.1, 18.8, 19.4, 32.5, 33.1, 33.8, 34.5] as const;
const END = 110;

const EVERY = 3;
const FRAME_S = EVERY / 60;
/** This much of him behind something is too much, and for no longer than this, in seconds. */
const COVERED = 1 / 3;
const LONGEST_S = 0.5;
/** Round him, in degrees a second, and along with him or against him, in metres a second. */
const FASTEST_TURN = 90;
const FASTEST_SLIDE = 5;

interface Seen {
  /** The longest he is covered, in seconds, and where. */
  readonly longest: number;
  readonly at: string;
  readonly turn: number;
  readonly slide: number;
  readonly smallest: number;
  readonly biggest: number;
  readonly inside: number;
}

function judge(frames: readonly StreetFrame[]): Seen {
  let [run, longest, turn, slide, inside] = [0, 0, 0, 0, 0];
  let at = '';
  frames.forEach((frame, i) => {
    run = frame.covered > COVERED ? run + 1 : 0;
    if (run > longest) [longest, at] = [run, `${frame.x.toFixed(0)}, ${frame.z.toFixed(1)}`];
    if (frame.inside) inside += 1;
    const last = frames[i - 1];
    if (last === undefined) return;
    const round = ((((frame.yaw - last.yaw + 180) % 360) + 360) % 360) - 180;
    turn = Math.max(turn, Math.abs(round) / FRAME_S);
    const his = Math.hypot(frame.x - last.x, frame.z - last.z);
    slide = Math.max(slide, Math.abs(frame.eye.distanceTo(last.eye) - his) / FRAME_S);
  });
  const talls = frames.map((frame) => frame.tall);
  return {
    longest: longest * FRAME_S,
    at,
    turn,
    slide,
    smallest: Math.min(...talls),
    biggest: Math.max(...talls),
    inside,
  };
}

const run = (z: number, east: boolean, aspect: number, aside: boolean): Seen =>
  judge(
    filmStreet(
      east
        ? [
            [-END, z],
            [END, z],
          ]
        : [
            [END, z],
            [-END, z],
          ],
      aspect,
      aside,
      EVERY,
    ),
  );

describe.each(SIZES)('running down Market Row at %s', (_, aspect) => {
  it.each(LANES)(
    'keeps him in sight and the lens calm, at z %d',
    (z) => {
      for (const east of [true, false]) {
        const seen = run(z, east, aspect, true);
        const where = `going ${east ? 'east' : 'west'}, worst at ${seen.at}`;
        expect(seen.longest, `covered, ${where}`).toBeLessThanOrEqual(LONGEST_S + 1e-6);
        expect(seen.turn, `turn, ${where}`).toBeLessThan(FASTEST_TURN);
        expect(seen.slide, `slide, ${where}`).toBeLessThan(FASTEST_SLIDE);
        expect(seen.smallest, `size, ${where}`).toBeGreaterThan(0.16);
        expect(seen.biggest, `size, ${where}`).toBeLessThan(0.24);
        /* A post at the very edge of the glass for a frame or two; never a wall. */
        expect(seen.inside, `inside, ${where}`).toBeLessThanOrEqual(1);
      }
    },
    60_000,
  );
});

describe('when he stops', () => {
  it('the lens stops too', () => {
    /* To a stand among the posts, and four seconds there. */
    const frames = filmStreet(
      [
        [-20, 18.8],
        [-34, 18.8],
      ],
      390 / 844,
      true,
      EVERY,
      4,
    );
    const still = frames.slice(-Math.round(2.5 / FRAME_S));
    const [first, last] = [still[0], still.at(-1)];
    if (first === undefined || last === undefined) throw new Error('nothing filmed');
    expect(first.eye.distanceTo(last.eye)).toBeLessThan(0.05);
    expect(last.covered).toBeLessThan(COVERED);
  });
});

describe('the lens before the rule', () => {
  it('lost him behind the posts, and jumped', () => {
    const old = [run(33.1, true, 390 / 844, false), run(18.1, false, 390 / 844, false)];
    expect(Math.max(...old.map((seen) => seen.longest))).toBeGreaterThan(LONGEST_S * 2);
    expect(Math.max(...old.map((seen) => seen.slide))).toBeGreaterThan(MOVEMENT.runSpeed * 5);
  }, 60_000);
});
