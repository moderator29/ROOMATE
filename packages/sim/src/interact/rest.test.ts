import { describe, expect, it } from 'vitest';
import { FLAT_3B, REST, type ObjectDef } from '@roomate/content';
import {
  freeSeat,
  isRestAnim,
  restAnchorsFor,
  restCapacity,
  restFrameFor,
  seatSpread,
} from './rest.js';

const objectOf = (id: string): ObjectDef => {
  const found = FLAT_3B.objects.find((o) => o.id === id);
  if (!found) throw new Error(`no object ${id}`);
  return found;
};

const sofa = objectOf('sofa');
const bed = objectOf('bed-a');
const stool = objectOf('stool-balcony');

/** The footprint, as the collision grid rounds it: axis-aligned in metres. */
function footprint(object: ObjectDef): {
  x: readonly [number, number];
  z: readonly [number, number];
} {
  const turned = Math.round(object.rotation / 90) % 2 === 1;
  const w = turned ? object.depth : object.width;
  const d = turned ? object.width : object.depth;
  return {
    x: [object.x - w / 2, object.x + w / 2],
    z: [object.z - d / 2, object.z + d / 2],
  };
}

describe('sitting down', () => {
  it('puts the raccoon on the cushion and not on the floor in front of it', () => {
    const frame = restFrameFor(sofa, 'sit', 0);
    expect(frame).toBeDefined();
    if (!frame) return;
    // On the furniture: inside the sofa's own footprint, both axes.
    expect(frame.origin.x).toBeGreaterThan(sofa.x - sofa.width / 2);
    expect(frame.origin.x).toBeLessThan(sofa.x + sofa.width / 2);
    expect(frame.origin.z).toBeGreaterThan(sofa.z - sofa.depth / 2);
    expect(frame.origin.z).toBeLessThan(sofa.z + sofa.depth / 2);
    // And not at the standing point the bug used, which is 0.8 m in front.
    const standing = sofa.interactAt;
    expect(standing).toBeDefined();
    if (standing) {
      expect(Math.hypot(frame.origin.x - standing.x, frame.origin.z - standing.z)).toBeGreaterThan(
        0.5,
      );
    }
  });

  it('seats them at seat height, clear of the floor', () => {
    const frame = restFrameFor(sofa, 'sit', 0);
    expect(frame?.origin.y).toBeCloseTo(
      (restAnchorsFor(sofa, 'sit')[0]?.surfaceY ?? 0) - REST.sitSink,
      5,
    );
    expect(frame?.origin.y).toBeGreaterThan(0);
  });

  it('faces them out of the sofa, towards the television', () => {
    const frame = restFrameFor(sofa, 'sit', 0);
    expect(frame).toBeDefined();
    if (!frame) return;
    const ahead = { x: Math.sin(frame.facing), z: Math.cos(frame.facing) };
    const tv = objectOf('tv');
    const toTv = { x: tv.x - frame.origin.x, z: tv.z - frame.origin.z };
    const length = Math.hypot(toTv.x, toTv.z);
    // Within about thirty degrees of the thing the sofa is pointed at.
    expect((ahead.x * toTv.x + ahead.z * toTv.z) / length).toBeGreaterThan(0.86);
  });

  it('seats two roommates side by side rather than inside each other', () => {
    expect(restCapacity(sofa, 'sit')).toBe(2);
    const first = restFrameFor(sofa, 'sit', 0);
    const second = restFrameFor(sofa, 'sit', 1);
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (!first || !second) return;
    const apart = Math.hypot(first.origin.x - second.origin.x, first.origin.z - second.origin.z);
    expect(apart).toBeGreaterThanOrEqual(REST.seatGap);
    expect(seatSpread(sofa)).toBeGreaterThanOrEqual(REST.seatGap);
  });

  it('hands out each seat once, then says the sofa is full', () => {
    expect(freeSeat(sofa, 'sit', [])).toBe(0);
    expect(freeSeat(sofa, 'sit', [0])).toBe(1);
    expect(freeSeat(sofa, 'sit', [1])).toBe(0);
    expect(freeSeat(sofa, 'sit', [0, 1])).toBeUndefined();
  });

  it('derives one seat for a stool nobody authored anchors for', () => {
    expect(stool.restAt).toBeUndefined();
    expect(restCapacity(stool, 'sit')).toBe(1);
    const frame = restFrameFor(stool, 'sit', 0);
    expect(frame?.origin.x).toBeCloseTo(stool.x, 5);
    expect(frame?.origin.z).toBeCloseTo(stool.z, 5);
    expect(frame?.pose).toBe('sit');
  });

  /*
   * The founder photographed a raccoon hovering over a dining chair on 8
   * December. The chair offered a seat at 0.78 of its own height — and a
   * chair is 0.9 m tall because it has a back, while the slab you sit on is
   * at 0.445. These two hold the seats to the furniture as it is drawn.
   */
  it('seats a chair on its slab and not on the top of its back', () => {
    const chair = objectOf('chair-1');
    expect(chair.restAt).toBeUndefined();
    const anchor = restAnchorsFor(chair, 'sit')[0];
    expect(anchor?.surfaceY).toBeCloseTo(REST.seat.chairSurfaceY, 5);
    expect(anchor?.surfaceY).toBeLessThan(chair.height * 0.6);
    expect(restFrameFor(chair, 'sit', 0)?.origin.y).toBeCloseTo(
      REST.seat.chairSurfaceY - REST.sitSink,
      5,
    );
  });

  it('seats a stool on its own top, which is all a stool is', () => {
    const anchor = restAnchorsFor(stool, 'sit')[0];
    expect(anchor?.surfaceY).toBeCloseTo(stool.height * REST.seat.stoolFraction, 5);
  });

  /*
   * `REST.sitSink` is how far the `sit` clip holds his hips above his own
   * origin, measured off the rig in a browser. Drop him by less and he
   * perches with his feet level with the seat; by more and he is buried in
   * it. Both have been shipped, so the relationship is held here.
   */
  it('drops him by the depth of a seated raccoon, not by a token sliver', () => {
    expect(REST.sitSink).toBeGreaterThan(0.15);
    expect(REST.sitSink).toBeLessThan(0.3);
  });

  it('offers nowhere to sit on a fridge, so the standing point still wins', () => {
    expect(restAnchorsFor(objectOf('fridge'), 'sit')).toHaveLength(0);
    expect(restFrameFor(objectOf('fridge'), 'sit', 0)).toBeUndefined();
  });
});

describe('lying down', () => {
  it('lays one along the length of the bed, head on the pillow', () => {
    const frame = restFrameFor(bed, 'lie', 0);
    expect(frame).toBeDefined();
    if (!frame) return;
    // The bed runs along Z — two metres deep, 1.2 wide — so the body does.
    const along = Math.hypot(frame.origin.x - frame.head.x, frame.origin.z - frame.head.z);
    expect(along).toBeCloseTo(REST.lieLength, 5);
    expect(Math.abs(frame.origin.x - frame.head.x)).toBeLessThan(0.01);
    expect(Math.abs(frame.origin.z - frame.head.z)).toBeCloseTo(REST.lieLength, 5);
    // Head in the pillow half of the mattress, feet in the other.
    expect(frame.head.z).toBeLessThan(bed.z);
    expect(frame.origin.z).toBeGreaterThan(bed.z);
    // Both ends on the bed, not hanging off it.
    const span = footprint(bed);
    expect(frame.head.z).toBeGreaterThan(span.z[0]);
    expect(frame.origin.z).toBeLessThan(span.z[1]);
  });

  it('floats the body on the mattress rather than through it', () => {
    const frame = restFrameFor(bed, 'lie', 0);
    expect(frame?.origin.y).toBeCloseTo(0.56 + REST.lieLift, 5);
  });

  it('gives the whole sofa to one sleeper', () => {
    expect(restCapacity(sofa, 'lie')).toBe(1);
    const frame = restFrameFor(sofa, 'lie', 0);
    expect(frame).toBeDefined();
    if (!frame) return;
    // Lying across the sofa means along its width: the head and the feet
    // differ in x, not in z.
    expect(Math.abs(frame.head.x - frame.origin.x)).toBeCloseTo(REST.lieLength, 5);
    expect(Math.abs(frame.head.z - frame.origin.z)).toBeLessThan(0.01);
  });

  it('knows which clips are a rest and which keep the raccoon on its feet', () => {
    expect(isRestAnim('sit')).toBe(true);
    expect(isRestAnim('lie')).toBe(true);
    expect(isRestAnim('stand-use')).toBe(false);
    expect(isRestAnim('scrub')).toBe(false);
    expect(restCapacity(sofa, 'stand-use')).toBe(1);
  });
});

describe('bedding', () => {
  it('is on a bed and not on a sofa: nobody is drawn under a cover on a sofa', () => {
    expect(restFrameFor(bed, 'lie', 0)?.covered).toBe(true);
    const onSofa = restFrameFor(sofa, 'lie', 0);
    expect(onSofa).toBeDefined();
    expect(onSofa?.covered).toBe(false);
  });
});
