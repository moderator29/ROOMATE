import { describe, expect, it } from 'vitest';
import {
  CAMERA_FOLLOW,
  FLAT_3B,
  FLAT_3C,
  INTERIORS,
  LOFT_3B,
  interiorSetting,
  type InteriorDef,
} from '@roomate/content';
import { insideAny } from './clearance.ts';
import { pieceBox } from './lensRoom.ts';
import {
  longest,
  lost,
  middles,
  roomOf,
  UPRIGHT,
  Walk,
  type Frame,
} from './walkThrough.testkit.ts';

/** Every room of every place there is, but the ones under the sky. */
const PLACES: readonly InteriorDef[] = [
  ...new Map([...Object.values(INTERIORS), LOFT_3B, FLAT_3C].map((one) => [one.id, one])).values(),
].filter(({ id }) => interiorSetting(id).openAir !== true);

const hall = (id: string): InteriorDef => {
  const found = PLACES.find((place) => place.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

/** All round a place and back again, by its own ways. */
function tour(place: InteriorDef, aspect: number = UPRIGHT): readonly Frame[] {
  const spots = middles(place);
  const walked: Frame[] = [];
  for (const first of spots.slice(0, 2)) {
    const walk = new Walk(place, { ...first, facing: 0 }, aspect);
    for (const { x, z } of [...spots, ...[...spots].reverse()]) walk.to(x, z);
    walk.done();
    walked.push(...walk.frames);
  }
  return walked;
}

const share = (frames: readonly Frame[], which: (frame: Frame) => boolean): number =>
  frames.filter(which).length / Math.max(1, frames.length);

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('the lens follows him through every room and door, %s', (_, aspect) => {
  it.each(PLACES.map((place) => [place.id, place] as const))(
    '%s',
    (_, place) => {
      const frames = tour(place, aspect);
      expect(frames.length).toBeGreaterThan(0);
      const room = roomOf(place);
      const where = ({ x, z }: Frame): string => `${place.id} ${x.toFixed(1)}, ${z.toFixed(1)}`;
      for (const frame of frames) {
        const { eye } = frame;
        /* In the air of the place: not in a wall, not in a tall piece, not outside. */
        expect(insideAny(room.boxes, eye.x, eye.y, eye.z, 0.015), where(frame)).toBe(false);
        expect(eye.x > 0 && eye.x < place.width && eye.z > 0 && eye.z < place.depth).toBe(true);
        expect(frame.away, where(frame)).toBeGreaterThan(CAMERA_FOLLOW.nearest * 0.48);
      }
      /* And a hand's breadth off all of it, but for a moment where he is lost and it squeezes by. */
      const tight = ({ eye }: Frame): boolean => insideAny(room.boxes, eye.x, eye.y, eye.z, 0.05);
      expect(share(frames, tight)).toBeLessThan(0.01);
      /* Round a corner the lens goes after him at a pace that can be watched: he is lost for a blink and no more. */
      const behind = longest(frames, ({ hidden }) => hidden);
      /* In 12A the front door's leaf goes by behind him as he turns in its corner. */
      expect(behind.s, behind.where).toBeLessThan(place.id === 'tern-house-12a' ? 0.33 : 0.26);
      const gone = longest(frames, lost);
      expect(gone.s, gone.where).toBeLessThan(0.5);
      expect(share(frames, lost)).toBeLessThan(0.03);
      /* He is whole in the picture: three quarters of him and more, ears to toes, but for a moment at a corner. */
      /* Counted to the edge of his fur, which is wider than his shoulders. */
      expect(share(frames, ({ seen }) => seen < 0.75)).toBeLessThan(0.08);
      /* No jump: it goes no faster than the eye can follow, but where a corner has wholly shut it out. */
      expect(share(frames, ({ step }) => step > 0.45)).toBeLessThan(0.004);
      /* And he is a raccoon in a room, not a wall of fur. */
      expect(share(frames, (frame) => frame.share > (aspect < 1 ? 0.65 : 0.75))).toBeLessThan(0.05);
    },
    60_000,
  );
});

describe('the view is calm', () => {
  const turned = (frames: readonly Frame[]): number =>
    frames.reduce((sum, frame, i) => {
      const before = frames[i - 1];
      if (before === undefined) return sum;
      return sum + Math.abs(((frame.yaw - before.yaw + 540) % 360) - 180);
    }, 0);

  it('does not turn for a zigzag', () => {
    const walk = new Walk(hall('market-hall'), { x: 12, z: 6, facing: 0 });
    for (let i = 0; i < 6; i += 1)
      for (let frame = 0; frame < 20; frame += 1)
        walk.frame({ x: i % 2 === 0 ? 0.7 : -0.7, z: i < 3 ? 0.7 : -0.7, run: false });
    walk.done();
    expect(turned(walk.frames)).toBeLessThan(35);
  });

  it('does not turn while he stands', () => {
    const walk = new Walk(FLAT_3B, { x: 5.4, z: 2.4, facing: 1 });
    walk.stand(3);
    walk.done();
    expect(turned(walk.frames)).toBe(0);
  });

  it('keeps his own turn of it while he stands, and gives it back once he has walked on', () => {
    const walk = new Walk(FLAT_3B, { x: 3, z: 2.6, facing: Math.PI / 2 });
    const before = walk.lens.yaw;
    walk.frame({ x: 0, z: 0, run: false }, { his: true, handTurn: 70 });
    for (let i = 0; i < 120; i += 1) walk.frame({ x: 0, z: 0, run: false }, { his: true });
    expect(((walk.lens.yaw - before + 540) % 360) - 180).toBeCloseTo(70, 5);
    walk.done();
  });
});

describe('what is solid to him is solid to the lens', () => {
  /** Posts and people: he is seen past them, and the lens keeps off them another way. */
  const THIN = new Set([
    'staff',
    'plant',
    'lamp',
    'chair',
    'stool',
    'coat-stand',
    'standing-fan',
    'door',
  ]);
  it.each(PLACES.map((place) => [place.id, place] as const))('%s', (_, place) => {
    const missing = place.objects
      .filter(
        ({ solid, kind, height, elevation = 0, width, depth }) =>
          solid !== false &&
          !THIN.has(kind) &&
          elevation < 0.5 &&
          height > 1.2 &&
          Math.max(width, depth) >= 0.5,
      )
      .filter((object) => pieceBox(object) === null)
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });
});
