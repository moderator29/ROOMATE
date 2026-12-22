/**
 * Nothing in the flat may put two visible faces at the same depth.
 *
 * The founder's first message of the day said *the wall frame blinking*, and
 * it stayed open all day because nobody could point at the thing that was
 * doing it. Blinking is z-fighting: two surfaces in exactly the same plane,
 * with the depth buffer picking a winner by rounding. It is stable while
 * nothing moves and flips the moment the camera does, which is why it reads
 * as a blink rather than as a mistake.
 *
 * Looking for it in a screenshot does not work — a still frame shows one of
 * the two answers and looks fine. So it is found in the geometry instead.
 * Every prop in the flat is built from axis-aligned boxes in world space, so
 * this builds them all and looks for pairs of faces that
 *
 *   - lie in the same plane, to within four tenths of a millimetre,
 *   - overlap by more than a square centimetre,
 *   - are painted different colours, and
 *   - **face the same way**.
 *
 * That last one is what makes the answer short enough to act on. A worktop
 * resting on a cupboard shares a plane too, but one face points up and the
 * other down, so only ever one of them is drawn and the buffer is never
 * asked. And because the camera is fixed to the south-east and above, the
 * only faces a player can see are the ones pointing at +X, +Y and +Z: a
 * fight on a bottom face is a fight against the floor nobody will ever see.
 *
 * It found thirteen, in five props: the cream hem sewn flush onto the sage
 * curtain band either side of both windows — the window frame, which is
 * what he was looking at — the rim of all four laundry baskets, the
 * television's plinth on its stand, the shower's tiled panels on their own
 * tray, and the seam between the fridge's two doors.
 *
 * Parts that are rotated off the axes, and the round, cone, ball and decal
 * shapes, are skipped: their faces are not planes this can reason about.
 * Boxes are what the flat is overwhelmingly made of and they are where
 * every one of the twelve was.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef } from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import type { Part } from './shapes.tsx';

const DEG = Math.PI / 180;
/** Two faces this close together are one plane as far as a phone is concerned. */
const SAME_PLANE = 0.0004;
/** Smaller than this and no player would ever catch it flickering. */
const MIN_AREA = 0.0001;
/** The faces the fixed south-east camera can see: +X, +Y, +Z. */
const AXES = [0, 1, 2] as const;

/** One part's extent in world metres, when it is a box square to the world. */
interface Slab {
  readonly object: string;
  readonly colour: string;
  readonly lo: readonly [number, number, number];
  readonly hi: readonly [number, number, number];
}

const QUARTER = Math.PI / 2;

function slabFor(object: InteriorObjectDef, part: Part): Slab | null {
  if (part.shape.form !== 'box' && part.shape.form !== 'round') return null;
  const [tiltX, spin = 0, tiltZ] = part.turn ?? [0, 0, 0];
  if (Math.abs(tiltX) > 1e-6 || Math.abs(tiltZ) > 1e-6) return null;
  const quarters = spin / QUARTER;
  if (Math.abs(quarters - Math.round(quarters)) > 1e-6) return null;

  const turns = Math.round((object.rotation * DEG + spin) / QUARTER) & 3;
  const cos = [1, 0, -1, 0][turns] ?? 1;
  const sin = [0, 1, 0, -1][turns] ?? 0;
  const [sx, sy, sz] = part.shape.size;
  const [kx, ky, kz] = part.scale ?? [1, 1, 1];
  const swapped = turns === 1 || turns === 3;
  const width = (swapped ? sz * kz : sx * kx) / 2;
  const depth = (swapped ? sx * kx : sz * kz) / 2;
  const tall = (sy * ky) / 2;

  const [ax, ay, az] = part.at;
  const x = object.x + ax * cos + az * sin;
  const z = object.z - ax * sin + az * cos;
  const y = (object.elevation ?? 0) + ay;
  return {
    object: object.id,
    colour: part.colour,
    lo: [x - width, y - tall, z - depth],
    hi: [x + width, y + tall, z + depth],
  };
}

function slabsOfFlat(): readonly Slab[] {
  const slabs: Slab[] = [];
  for (const object of FLAT_3B.objects) {
    const build = BUILDERS[object.kind];
    for (const part of build(object)) {
      const slab = slabFor(object, part);
      if (slab !== null) slabs.push(slab);
    }
  }
  return slabs;
}

/** Every pair of same-facing coplanar faces a player could watch flicker. */
function fights(slabs: readonly Slab[]): readonly string[] {
  const found: string[] = [];
  for (let i = 0; i < slabs.length; i += 1) {
    for (let j = i + 1; j < slabs.length; j += 1) {
      const a = slabs[i];
      const b = slabs[j];
      if (a === undefined || b === undefined || a.colour === b.colour) continue;
      for (const axis of AXES) {
        if (Math.abs(a.hi[axis] - b.hi[axis]) >= SAME_PLANE) continue;
        const first = (axis + 1) % 3;
        const second = (axis + 2) % 3;
        const across =
          Math.min(a.hi[first] ?? 0, b.hi[first] ?? 0) -
          Math.max(a.lo[first] ?? 0, b.lo[first] ?? 0);
        const along =
          Math.min(a.hi[second] ?? 0, b.hi[second] ?? 0) -
          Math.max(a.lo[second] ?? 0, b.lo[second] ?? 0);
        if (across <= 0 || along <= 0 || across * along < MIN_AREA) continue;
        found.push(
          `${a.object} (${a.colour}) and ${b.object} (${b.colour}) share a face on axis ${String(
            axis,
          )} at ${a.hi[axis].toFixed(4)}, ${(across * along).toFixed(4)} m² of it`,
        );
      }
    }
  }
  return found;
}

describe('the flat, looked at by the depth buffer', () => {
  it('has something to look at', () => {
    expect(slabsOfFlat().length).toBeGreaterThan(300);
  });

  it('never puts two visible faces in the same plane', () => {
    expect(fights(slabsOfFlat())).toEqual([]);
  });
});
