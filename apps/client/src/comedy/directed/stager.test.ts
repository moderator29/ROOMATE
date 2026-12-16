import { describe, expect, it } from 'vitest';
import { FLAT_3B, KITCHEN_3AM, type Blocking, type PlanPoint } from '@roomate/content';
import {
  CHEAT_SHARE,
  alongPath,
  cheatOut,
  doorAt,
  facingTowards,
  glide,
  linesAt,
  positionAt,
  speakingAt,
  stateAt,
  turnBetween,
  walkProgress,
} from './stager.ts';

const BLOCKING: readonly Blocking[] = [
  { from: 0, to: 2, at: [0, 0], facing: 0, action: 'stand-use' },
  {
    from: 2,
    to: 6,
    path: [
      [0, 0],
      [4, 0],
    ],
    carry: ['cushion-pair'],
    clip: 'carry',
  },
  { from: 6, to: 10, at: [4, 0], facing: 180, clip: 'wave', expression: 'happy', sauce: 1 },
  { from: 10, to: 12, at: [4, 0], look: 'gymbro', gesture: 'notice' },
];

const nobody = (): PlanPoint | undefined => undefined;
const gymbroSouth = (): PlanPoint => [4, 5];

describe('a directed raccoon', () => {
  it('stands where its first beat says, doing what it says', () => {
    const state = stateAt(BLOCKING, 1, nobody);
    expect([state.x, state.z, state.speed]).toEqual([0, 0, 0]);
    expect(state.action).toBe('stand-use');
  });

  it('walks a path, facing the way it goes, at full pace in the middle', () => {
    const state = stateAt(BLOCKING, 4, nobody);
    expect(state.x).toBeCloseTo(2);
    expect(state.speed).toBeGreaterThan(1);
    expect(state.carry).toEqual(['cushion-pair']);
    expect(state.facing).toBeCloseTo(Math.PI / 2);
  });

  it('gets going and pulls up rather than starting and stopping dead', () => {
    expect(stateAt(BLOCKING, 2.05, nobody).speed).toBeLessThan(0.5);
    expect(stateAt(BLOCKING, 5.95, nobody).speed).toBeLessThan(0.5);
    expect(stateAt(BLOCKING, 6, nobody).x).toBeCloseTo(4);
  });

  it('turns into a new facing over a moment rather than snapping', () => {
    const start = stateAt(BLOCKING, 6, nobody);
    const later = stateAt(BLOCKING, 7, nobody);
    expect(start.facing).toBeCloseTo(Math.PI / 2);
    expect(Math.cos(later.facing)).toBeCloseTo(-1);
    expect(later.expression).toBe('happy');
    expect(later.sauce).toBe(1);
  });

  it('looks at another raccoon wherever he is', () => {
    const state = stateAt(BLOCKING, 11.5, gymbroSouth);
    expect(state.facing).toBeCloseTo(0);
    expect(state.gesture).toEqual({ kind: 'notice', from: 10 });
  });

  it('is the same at a time however it is reached', () => {
    expect(stateAt(BLOCKING, 3.3, nobody)).toEqual(stateAt(BLOCKING, 3.3, nobody));
  });

  it('holds still after the last beat ends', () => {
    expect(stateAt(BLOCKING, 99, nobody).speed).toBe(0);
    expect(positionAt(BLOCKING, 99)).toEqual([4, 0]);
  });
});

describe('the walk', () => {
  it('covers the whole path in the time given', () => {
    expect(walkProgress(5, 4, 4).fraction).toBeCloseTo(1);
    expect(walkProgress(5, 4, 0).fraction).toBe(0);
  });
  it('moves on steadily, never back', () => {
    let last = 0;
    for (let t = 0; t <= 4; t += 0.1) {
      const { fraction } = walkProgress(5, 4, t);
      expect(fraction).toBeGreaterThanOrEqual(last - 1e-9);
      last = fraction;
    }
  });
});

describe('lines and doors', () => {
  const line = { who: 'gymbro', from: 2, to: 4, text: 'At 3am?', tone: 'say' } as const;
  it('pops a line in, holds it, and lets it go', () => {
    expect(linesAt([line], 1.9)).toEqual([]);
    expect(linesAt([line], 3)[0]?.shown).toBe(1);
    expect(linesAt([line], 2.05)[0]?.shown).toBeLessThan(1);
    expect(linesAt([line], 5)).toEqual([]);
  });
  it('opens a door, holds it, and shuts it', () => {
    const cue = { objectId: 'fridge', opens: 1, shuts: 5 };
    expect(doorAt(cue, 0.5, 0.6, 0.8)).toBe(0);
    expect(doorAt(cue, 3, 0.6, 0.8)).toBe(1);
    expect(doorAt(cue, 6, 0.6, 0.8)).toBe(0);
  });
});

describe('cheating out to the camera', () => {
  const lines = [
    { who: 'gymbro', from: 10, to: 12, text: 'Your screen is off.', tone: 'shout' },
  ] as const;

  it('comes in before the line, holds through it, and goes after', () => {
    expect(speakingAt(lines, 'gymbro', 9)).toBe(0);
    expect(speakingAt(lines, 'gymbro', 10)).toBe(1);
    expect(speakingAt(lines, 'gymbro', 11)).toBe(1);
    expect(speakingAt(lines, 'gymbro', 12.2)).toBeGreaterThan(0);
    expect(speakingAt(lines, 'gymbro', 13)).toBe(0);
    expect(speakingAt(lines, 'freeloader', 11)).toBe(0);
  });

  it('turns a standing speaker part of the way to the camera, the short way', () => {
    const side = Math.PI / 2;
    expect(cheatOut(side, 0, 1, 0)).toBeCloseTo(side * (1 - CHEAT_SHARE));
    expect(cheatOut(side, 0, 0, 0)).toBe(side);
    expect(cheatOut(-3, 3, 1, 0)).toBeLessThan(-3);
  });

  it('leaves a walking raccoon facing the way he walks', () => {
    expect(cheatOut(1, 0, 1, 1.5)).toBe(1);
  });
});

describe('the helpers', () => {
  it('finds points along a path', () => {
    const at = alongPath(
      [
        [0, 0],
        [0, 2],
        [2, 2],
      ],
      0.75,
    );
    expect([at.x, at.z]).toEqual([1, 2]);
  });

  it('turns the short way round', () => {
    expect(turnBetween(0.1, -0.1, 1)).toBeCloseTo(-0.1);
    expect(turnBetween(3, -3, 1)).toBeCloseTo(3 + (2 * Math.PI - 6));
  });

  it('faces one point from another', () => {
    expect(facingTowards([0, 0], [1, 0])).toBeCloseTo(90);
    expect(facingTowards([0, 0], [0, -1])).toBeCloseTo(180);
  });
});

describe('the camera glide', () => {
  const keys = [
    { t: 0, values: [0, 10] },
    { t: 1, values: [1, 20] },
    { t: 2, values: [2, 30] },
  ];
  it('passes through every key', () => {
    expect(glide(keys, 1)).toEqual([1, 20]);
  });
  it('holds outside the keys', () => {
    expect(glide(keys, -1)).toEqual([0, 10]);
    expect(glide(keys, 5)).toEqual([2, 30]);
  });
  it('moves smoothly between them', () => {
    const [x] = glide(keys, 0.5);
    expect(x).toBeGreaterThan(0.4);
    expect(x).toBeLessThan(0.6);
  });
});

describe('the 3am gate scene', () => {
  it('runs between 45 and 60 seconds, as the pitch asks', () => {
    expect(KITCHEN_3AM.seconds).toBeGreaterThanOrEqual(45);
    expect(KITCHEN_3AM.seconds).toBeLessThanOrEqual(60);
  });

  it('gives every raccoon blocking in order, with no gaps, to the end', () => {
    for (const member of KITCHEN_3AM.cast) {
      let end = 0;
      for (const beat of member.blocking) {
        expect(beat.from, member.id).toBeCloseTo(end);
        expect(beat.to).toBeGreaterThan(beat.from);
        end = beat.to;
      }
      expect(end, member.id).toBeGreaterThanOrEqual(KITCHEN_3AM.seconds);
    }
  });

  it('keeps every line short and on a raccoon who is in it', () => {
    const cast = new Set(KITCHEN_3AM.cast.map((member) => member.id));
    for (const line of KITCHEN_3AM.lines) {
      expect(cast.has(line.who), line.text).toBe(true);
      expect(line.text.split(/\s+/).length, line.text).toBeLessThanOrEqual(12);
      expect(line.to - line.from, line.text).toBeGreaterThanOrEqual(1.3);
    }
  });

  it('never has one raccoon talk over himself', () => {
    const lines = [...KITCHEN_3AM.lines].sort((a, b) => a.from - b.from);
    for (let i = 1; i < lines.length; i += 1) {
      const a = lines[i - 1];
      const b = lines[i];
      if (a !== undefined && b !== undefined && a.who === b.who) {
        expect(b.from, b.text).toBeGreaterThanOrEqual(a.to);
      }
    }
  });

  it("keeps the founder's excuse word for word", () => {
    expect(KITCHEN_3AM.lines.map((line) => line.text)).toContain(
      "Food poisoning doesn't respect office hours.",
    );
  });

  it('strikes only objects the flat has, and leaves no bin bag on a mark', () => {
    const ids = new Set(FLAT_3B.objects.map((object) => object.id));
    for (const id of KITCHEN_3AM.struck) expect(ids.has(id), id).toBe(true);
    const marks = KITCHEN_3AM.cast.flatMap(({ blocking }) =>
      blocking.flatMap((beat) => (beat.at === undefined ? [] : [beat.at])),
    );
    const floor = [
      ...FLAT_3B.objects.filter((object) => !KITCHEN_3AM.struck.includes(object.id)),
      ...KITCHEN_3AM.dressing,
    ].filter((object) => (object.elevation ?? 0) === 0 && object.kind === 'bin-bag');
    for (const object of floor) {
      for (const [x, z] of marks) {
        expect(Math.hypot(object.x - x, object.z - z), object.id).toBeGreaterThan(1);
      }
    }
  });

  it('edges along a working path at an even pace, playing the clip, facing as told', () => {
    const sweep: readonly Blocking[] = [
      {
        from: 0,
        to: 4,
        path: [
          [0, 0],
          [2, 0],
        ],
        working: true,
        clip: 'sweep-floor',
        facing: 270,
      },
    ];
    const half = stateAt(sweep, 2, nobody);
    expect(half.x).toBeCloseTo(1);
    expect(half.speed).toBe(0);
    expect(half.clip).toBe('sweep-floor');
    expect((half.facing * 180) / Math.PI).toBeCloseTo(270);
    expect(stateAt(sweep, 1, nobody).x).toBeCloseTo(0.5);
  });
});
