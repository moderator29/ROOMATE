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
const LANES = [17.4, 18, 18.6, 19, 19.4, 32.6, 33, 33.4, 34, 34.6] as const;
const END = 110;

const EVERY = 3;
const FRAME_S = EVERY / 60;
/** This much of him behind something is too much, and for no more of his way than this, in metres. */
const COVERED = 1 / 3;
const LONGEST_M = 1.8;
const LONGEST_S = LONGEST_M / MOVEMENT.runSpeed;
/** Round him, in degrees a second, and along with him or against him, in metres a second. */
const FASTEST_TURN = 90;
const FASTEST_SLIDE = 6.7;

interface Seen {
  /** The longest he is covered, in seconds, and where. */
  readonly longest: number;
  readonly at: string;
  readonly turn: number;
  readonly slide: number;
  readonly smallest: number;
  readonly biggest: number;
  readonly inside: number;
  readonly walled: number;
  /** The nearest the lens comes to a post, in metres. */
  readonly gap: number;
}

function judge(frames: readonly StreetFrame[]): Seen {
  let [run, longest, turn, slide, inside, walled] = [0, 0, 0, 0, 0, 0];
  let at = '';
  frames.forEach((frame, i) => {
    run = frame.covered > COVERED ? run + 1 : 0;
    if (run > longest) [longest, at] = [run, `${frame.x.toFixed(0)}, ${frame.z.toFixed(1)}`];
    if (frame.inside) inside += 1;
    if (frame.walled) walled += 1;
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
    walled,
    gap: Math.min(...frames.map((frame) => frame.gap)),
  };
}

type Way = readonly (readonly [number, number])[];

const film = (way: Way, aspect: number, aside = true): Seen =>
  judge(filmStreet(way, aspect, aside, EVERY));

const lane = (z: number, east: boolean): Way =>
  east
    ? [
        [-END, z],
        [END, z],
      ]
    : [
        [END, z],
        [-END, z],
      ];

/** Over the crossing, past the lights at its corner, and across the square to the fountain; and home again. */
const INTO_THE_SQUARE: Way = [
  [-56, 18],
  [-70, 18],
  [-78, 10],
  [-86, 2.6],
];
const HOME_AGAIN: Way = [...INTO_THE_SQUARE].reverse();

function holds(seen: Seen, way: string): void {
  const where = `${way}, worst at ${seen.at}`;
  expect(seen.longest, `covered, ${where}`).toBeLessThanOrEqual(LONGEST_S + 1e-6);
  expect(seen.turn, `turn, ${where}`).toBeLessThan(FASTEST_TURN);
  expect(seen.slide, `slide, ${where}`).toBeLessThan(FASTEST_SLIDE);
  expect(seen.smallest, `size, ${where}`).toBeGreaterThan(0.155);
  expect(seen.biggest, `size, ${where}`).toBeLessThan(0.24);
  /* A post it goes by is a flash of dark: a hand's breadth off every one. */
  expect(seen.gap, `past a post, ${where}`).toBeGreaterThan(0.22);
  /* The hem of an awning, for a fifth of a second; never a wall. */
  expect(seen.inside, `inside, ${where}`).toBeLessThanOrEqual(4);
  expect(seen.walled, `in a wall, ${where}`).toBe(0);
}

describe.each(SIZES)('running down Market Row at %s', (_, aspect) => {
  it.each(LANES)(
    'keeps him in sight and the lens calm, at z %d',
    (z) => {
      holds(film(lane(z, true), aspect), 'going east');
      holds(film(lane(z, false), aspect), 'going west');
    },
    60_000,
  );

  it('and into the square and home again', () => {
    holds(film(INTO_THE_SQUARE, aspect), 'going in');
    holds(film(HOME_AGAIN, aspect), 'going home');
  }, 60_000);
});

/** Out of the doors with a front of their own, and out of two without: where he is put down, looking west along the street. */
const DOORS = [
  ['the hospital', -36.2, -34],
  ['the hotel', 44, -70],
  ['Number 14', -21.3, 18],
  ['the market hall', 41, 18],
] as const;
const outOf = (
  x: number,
  z: number,
  east: boolean,
  aspect: number,
  aside = true,
): Seen & { stood: number } => {
  const frames = filmStreet(
    [
      [x, z],
      [x + (east ? 12 : -12), z],
    ],
    aspect,
    aside,
    EVERY,
    0,
    { facing: 270, waitS: 1.5 },
  );
  const standing = frames.filter((frame) => Math.abs(frame.x - x) < 0.02);
  return { ...judge(frames), stood: Math.max(...standing.map((frame) => frame.covered)) };
};

describe.each(DOORS)('out of %s', (_, x, z) => {
  it('he is seen while he stands and as he runs on, either way', () => {
    for (const [size, aspect] of SIZES) {
      for (const east of [true, false]) {
        const seen = outOf(x, z, east, aspect);
        const where = `${size}, ${east ? 'east' : 'west'}, worst at ${seen.at}`;
        expect(seen.stood, `standing, ${where}`).toBeLessThan(0.05);
        expect(seen.longest, `covered, ${where}`).toBeLessThanOrEqual(LONGEST_S + 1e-6);
        expect(seen.walled, `in a wall, ${where}`).toBe(0);
      }
    }
  });
});

describe('when he stops', () => {
  it('the lens stops too', () => {
    /* To a stand among the posts, and four seconds there. */
    const frames = filmStreet(
      [
        [-20, 19],
        [-34, 19],
      ],
      390 / 844,
      true,
      EVERY,
      4,
    );
    const still = frames.slice(-Math.round(2 / FRAME_S));
    const [first, last] = [still[0], still.at(-1)];
    if (first === undefined || last === undefined) throw new Error('nothing filmed');
    expect(first.eye.distanceTo(last.eye)).toBeLessThan(0.1);
    expect(last.covered).toBeLessThan(COVERED);
  });
});

describe('the lens before the rule', () => {
  it('lost him behind the posts, and jumped', () => {
    const old = [
      film(lane(33.4, true), 390 / 844, false),
      film(lane(18.1, false), 390 / 844, false),
    ];
    expect(Math.max(...old.map((seen) => seen.longest))).toBeGreaterThan(LONGEST_S * 1.5);
    expect(Math.max(...old.map((seen) => seen.slide))).toBeGreaterThan(MOVEMENT.runSpeed * 5);
  }, 60_000);
});
