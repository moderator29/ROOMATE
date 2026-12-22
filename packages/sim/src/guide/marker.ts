/**
 * The marker over a door: how big, and how much of it.
 *
 * It is a thing on the screen as much as in the street, so its size is ruled
 * by the screen. It never stands taller than `mostShare` of the view however
 * near the lens comes, it goes as the raccoon arrives, and it goes when it
 * would stand between the lens and him.
 */

import { GUIDE_MARKER } from '@roomate/content';

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MarkerLook {
  /** Metres tall in the world. */
  readonly heightM: number;
  /** 0 to 1. */
  readonly opacity: number;
}

const ease = (t: number): number => {
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
};

const apart = (a: Point3, b: Point3): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

/** The share of the view's height something this tall covers at this distance. */
export function shareOfView(heightM: number, metres: number, fovRadians: number): number {
  return heightM / (2 * Math.max(metres, 1e-3) * Math.tan(fovRadians / 2));
}

/** How close a point comes to the sight line from the lens to him, or null when it is beyond him. */
function offSightLine(lens: Point3, him: Point3, at: Point3): number | null {
  const reach = apart(lens, him);
  if (reach < 1e-3) return null;
  const along =
    ((at.x - lens.x) * (him.x - lens.x) +
      (at.y - lens.y) * (him.y - lens.y) +
      (at.z - lens.z) * (him.z - lens.z)) /
    (reach * reach);
  if (along <= 0 || along >= 1) return null;
  return apart(at, {
    x: lens.x + (him.x - lens.x) * along,
    y: lens.y + (him.y - lens.y) * along,
    z: lens.z + (him.z - lens.z) * along,
  });
}

/** `him` is the middle of the raccoon, `at` the middle of the marker. */
export function markerLook(lens: Point3, him: Point3, at: Point3, fovRadians: number): MarkerLook {
  const m = GUIDE_MARKER;
  const metres = apart(lens, at);
  const perShare = 1 / shareOfView(1, metres, fovRadians);
  const heightM = Math.min(m.mostShare * perShare, Math.max(m.leastShare * perShare, m.heightM));
  const flat = Math.sqrt((him.x - at.x) ** 2 + (him.z - at.z) ** 2);
  const arriving = ease((flat - m.goneWithinM) / (m.wholeFromM - m.goneWithinM));
  const off = offSightLine(lens, him, at);
  const clear = off === null ? 1 : ease((off - m.sightGoneM) / (m.sightClearM - m.sightGoneM));
  return { heightM, opacity: Math.min(arriving, clear) };
}

/**
 * Whether his own body stands between the lens and a point on the ground.
 * `him` is his middle; he is `GUIDE_MARKER.body` tall and wide.
 */
export function hiddenByHim(lens: Point3, him: Point3, at: Point3): boolean {
  const { halfWideM, tallM } = GUIDE_MARKER.body;
  const dx = at.x - lens.x;
  const dz = at.z - lens.z;
  const flat = dx * dx + dz * dz;
  if (flat < 1e-6) return false;
  const along = ((him.x - lens.x) * dx + (him.z - lens.z) * dz) / flat;
  if (along <= 0 || along >= 1) return false;
  const aside = Math.sqrt((lens.x + dx * along - him.x) ** 2 + (lens.z + dz * along - him.z) ** 2);
  const over = lens.y + (at.y - lens.y) * along - (him.y - tallM / 2);
  return aside < halfWideM && over < tallM;
}

/** A place on the screen: -1 to 1 across and up. `held` when it was out of the picture. */
export interface MarkerSpot {
  readonly x: number;
  readonly y: number;
  readonly held: boolean;
}

/**
 * Where the marker stands on the screen. `right`, `up` and `ahead` are metres
 * from the lens along its own axes; `aspect` is the view's width over height.
 */
export function markerSpot(
  { right, up, ahead }: { readonly right: number; readonly up: number; readonly ahead: number },
  fovRadians: number,
  aspect: number,
): MarkerSpot {
  const { side, top, bottom } = GUIDE_MARKER.edge;
  const tall = Math.tan(fovRadians / 2);
  /* Behind the lens there is no picture of it: only the side it is on is true. */
  if (ahead <= 0.1) return { x: right < 0 ? -side : side, y: top, held: true };
  const x = right / (ahead * tall * aspect);
  const y = up / (ahead * tall);
  const held = Math.abs(x) > side || y > top || y < bottom;
  return {
    x: Math.min(side, Math.max(-side, x)),
    y: held ? Math.min(top, Math.max(bottom, y)) : y,
    held,
  };
}
