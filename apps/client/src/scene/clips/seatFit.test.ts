/**
 * Every raccoon sits IN a seat, not on top of it.
 *
 * The coordinator's still of the plane (16 December): the passenger in
 * scrubs perched on her seat a hand's width over the cushion, and the Boss
 * spilled through the armrests. The seated clips dropped every body by the
 * reference body's amount, so a long-legged raccoon sat high; and the seats
 * were cut for a person. This reads each shipped model, poses it in the
 * seated clips the way the game does (`posedBody.testkit.ts`) and checks:
 *
 * - his hip bone is at the seat height and place the clip means, whatever
 *   his build, and his soles are on the floor (`fitSeat`);
 * - the per-body table the seats read (`SEAT_BODY`) matches his model;
 * - on the plane, every passenger's hips are on the cushion, his back on
 *   the backrest, his body between the armrests and his knees clear of the
 *   seat in front.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import {
  AIRLINER_CABIN as C,
  CHARACTERS,
  SEATED_HIP_AHEAD_M,
  SEAT_BODY,
  SEAT_CUSHION_M,
  SEAT_HIP_M,
  SEAT_SIDE,
  SEAT_SPINE,
  SPINE_HEIGHTS_M,
  cabinSitForward,
  type CharacterId,
} from '@roomate/content';
import { loadBody, type LoadedBody, type PosedBody } from './posedBody.testkit.ts';
import { backDepth, backReach, lapOutline } from './seatMeasure.testkit.ts';

/** How far a measurement may stray, metres. */
const SNUG_M = 0.015;
/** The seats are cut for longer legs than the shortest have since 23 December: how far those may hang. */
const HANG_M = 0.042;
/** How far a knee joint may stand past a cushion's front edge: the edge rolls under it. */
const KNEE_OVER_EDGE_M = 0.03;
/** Fur gives: how far it may press into an armrest or a backrest. */
const FUR_M = 0.03;

/** Clips sat in, and moments through them: the belt done up and the sip, not only their first frame. */
const SEATED_MOMENTS: readonly (readonly [string, number])[] = [
  ['seated', 0],
  ['seated-doze', 0],
  ...[0, 0.6, 1.2, 1.85, 2.4].map((t) => ['seat-belt', t] as const),
  ...[0, 1.9, 2.7].map((t) => ['seated-sip', t] as const),
];

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

const bodies = new Map<CharacterId, LoadedBody>();
const seated = new Map<CharacterId, PosedBody>();

beforeAll(async () => {
  for (const { id, model } of CAST) {
    const body = await loadBody(model);
    bodies.set(id, body);
    seated.set(id, body.pose('seated', 0));
  }
}, 120_000);

/** Half the width of his head, at its widest either side. */
function headHalf(body: PosedBody): number {
  const neck = body.joint('mixamorigHead')?.elements[13] ?? 0;
  return Math.max(...body.points.filter((v) => v.y > neck + 0.05).map((v) => Math.abs(v.x)));
}

function sat(id: CharacterId): PosedBody {
  const body = seated.get(id);
  if (body === undefined) throw new Error(`${id} was not loaded`);
  return body;
}

describe.each(CAST)('$id in a seat', ({ id }) => {
  it('has his hips at the seat height and place, whatever his build', () => {
    for (const [clip, at] of SEATED_MOMENTS) {
      const hip = bodies.get(id)?.pose(clip, at).hip;
      expect(hip?.y, `${clip}@${at} hip height`).toBeCloseTo(SEAT_HIP_M, 1);
      expect(Math.abs((hip?.y ?? 0) - SEAT_HIP_M), `${clip} hip height`).toBeLessThan(SNUG_M);
      expect(Math.abs(hip?.x ?? 1), `${clip} hip across`).toBeLessThan(SNUG_M);
      expect(Math.abs((hip?.z ?? 1) - SEATED_HIP_AHEAD_M), `${clip} hip ahead`).toBeLessThan(
        SNUG_M,
      );
    }
  });

  it('has both soles on the floor he stands on, or short legs a finger or two over it', () => {
    const standing = bodies.get(id)?.pose('idle', 0).toes ?? [];
    const floor = Math.min(...standing.map((t) => t.y));
    for (const toe of sat(id).toes) {
      expect(toe.y - floor, 'toe over the floor').toBeLessThan(HANG_M);
      expect(toe.y - floor, 'toe in the floor').toBeGreaterThan(-SNUG_M);
    }
  });

  it("matches the seats' table of his body", () => {
    const table = SEAT_BODY[id];
    expect(table, 'a SEAT_BODY entry').toBeDefined();
    expect(Math.abs((table?.back ?? 0) - backDepth(sat(id))), 'back').toBeLessThan(0.012);
    expect(Math.abs((table?.head ?? 0) - headHalf(sat(id))), 'head').toBeLessThan(0.012);
    lapOutline(sat(id)).forEach((r, i) => {
      expect(Math.abs((table?.lap[i] ?? 0) - r), `lap outline at ${i * 15} degrees`).toBeLessThan(
        0.012,
      );
    });
  });

  it('matches the line of his back that a sofa meets, and how wide he sits on it', () => {
    const loaded = bodies.get(id);
    if (loaded === undefined) throw new Error(`${id} was not loaded`);
    const body = sat(id);
    SPINE_HEIGHTS_M.forEach((height, i) => {
      const reach = Math.max(0, backReach(loaded, body, body.hip.y + height, -1) + body.hip.z);
      expect(Math.abs((SEAT_SPINE[id]?.[i] ?? 0) - reach), `back at ${height}`).toBeLessThan(0.012);
    });
    expect(SEAT_SIDE[id], 'a SEAT_SIDE entry').toBeDefined();
  });
});

/** Everyone who sits in the cabin: the passengers aboard and the flatmates who fly. */
const FLYERS: readonly CharacterId[] = [
  ...new Set<CharacterId>([
    ...C.passengers.map(([, , who]) => who),
    'boss',
    'billpayer',
    'freeloader',
  ]),
];

describe.each(FLYERS.map((id) => ({ id })))('$id in a plane seat', ({ id }) => {
  /* His body in the seat's frame: x across from its middle, z ahead of its back, y up from the floor. */
  const inSeat = (): { x: number; y: number; z: number }[] => {
    const ahead = cabinSitForward(id);
    return sat(id).points.map((v) => ({ x: v.x, y: v.y, z: v.z + ahead }));
  };
  const cushionTop = SEAT_CUSHION_M + 0.005;

  it('has his hips on the cushion', () => {
    const hip = sat(id).hip;
    const over = hip.y - cushionTop;
    expect(over, 'hip bone over the cushion').toBeGreaterThan(0.02);
    expect(over, 'hip bone over the cushion').toBeLessThan(0.08);
    const hipZ = hip.z + cabinSitForward(id);
    expect(hipZ, 'hips over the cushion, not off its front').toBeLessThan(C.cushionFrontAhead);
    expect(hipZ).toBeGreaterThan(C.cushionBackAhead);
  });

  it('has his thighs on the cushion as far as his knees, not hanging off its edge', () => {
    const ahead = cabinSitForward(id);
    for (const bone of ['mixamorigLeftLeg', 'mixamorigRightLeg']) {
      const knee = sat(id).joint(bone);
      if (knee === undefined) throw new Error(`no ${bone}`);
      const kneeZ = knee.elements[14] + ahead;
      expect(kneeZ, `${bone} over the cushion's front edge`).toBeLessThan(
        C.cushionFrontAhead + KNEE_OVER_EDGE_M,
      );
    }
  });

  it('has his back on the backrest, not through it', () => {
    const face = (y: number): number => C.backFaceAhead - (y - SEAT_HIP_M) * 0.12;
    let through = 0;
    for (const v of inSeat()) {
      if (Math.abs(v.x) > 0.2 || v.y < SEAT_HIP_M + 0.12 || v.y > SEAT_HIP_M + 0.7) continue;
      through = Math.max(through, face(v.y) - v.z);
    }
    expect(through, 'deepest fur behind the backrest face').toBeLessThan(FUR_M);
    expect(through, 'deepest fur behind the backrest face').toBeGreaterThan(-FUR_M);
  });

  it('fits between the armrests', () => {
    const armTop = SEAT_CUSHION_M + C.armrestAbove;
    const inner = C.seatWidth / 2 - 0.025;
    let widest = 0;
    for (const v of inSeat()) {
      if (v.y < cushionTop || v.y > armTop || v.z < 0.01 || v.z > 0.43) continue;
      widest = Math.max(widest, Math.abs(v.x));
    }
    expect(widest, 'furthest fur from the seat middle at armrest height').toBeLessThan(
      inner + FUR_M,
    );
  });

  it('keeps his knees clear of the seat in front', () => {
    const shellBack = C.pitch - 0.095;
    let furthest = 0;
    for (const v of inSeat()) {
      if (v.y < cushionTop || v.y > C.backTopY) continue;
      furthest = Math.max(furthest, v.z);
    }
    expect(furthest, 'furthest fur ahead of his own seat back').toBeLessThan(shellBack + FUR_M);
  });
});
