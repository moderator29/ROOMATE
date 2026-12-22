/**
 * The mist over a district that is not open yet.
 *
 * Its landmark stands out of it, so a player sees that something is there and
 * roughly what. On the day it opens the mist parts, once, as the map opens.
 */

import { fade, mix, type MapPalette } from './colours.ts';
import { screenX, screenY, type Projector } from './projection.ts';
import { rollFrom } from './shapes.ts';
import type { DrawnDistrict } from './types.ts';

type Ink = CanvasRenderingContext2D;

interface Puff {
  /** From the district's middle, in half widths and half depths. */
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

const COUNT = 13;
const known = new Map<string, readonly Puff[]>();

function puffsOf(id: string): readonly Puff[] {
  const held = known.get(id);
  if (held !== undefined) return held;
  const roll = rollFrom(`veil:${id}`);
  const made = Array.from({ length: COUNT }, (_, k): Puff => {
    const turn = k * 2.4;
    const out = Math.sqrt((k + 0.4) / COUNT) * 0.74;
    return { x: Math.cos(turn) * out, z: Math.sin(turn) * out, r: 0.24 + roll() * 0.22 };
  });
  known.set(id, made);
  return made;
}

/**
 * Lays the mist. `gone` runs from 0, all of it there, to 1: each puff drifts
 * outwards and up, thinning as it goes.
 */
export function paintVeil(
  ctx: Ink,
  p: Projector,
  district: DrawnDistrict,
  palette: MapPalette,
  gone = 0,
): void {
  if (gone >= 1) return;
  const { centre, size } = district;
  const { scale } = p.view;
  const squash = Math.max(0.5, Math.cos(p.view.tilt) * 0.86);
  const reach = Math.min(size.width, size.depth) * scale;
  const lay = (colour: string, alpha: number, up: number, shrink: number): void => {
    ctx.beginPath();
    for (const puff of puffsOf(district.id)) {
      const away = 1 + gone * 1.1;
      const x = centre.x + (puff.x * away * size.width) / 2;
      const z = centre.z + (puff.z * away * size.depth) / 2;
      const r = puff.r * reach * shrink * (1 - gone * 0.35);
      const px = screenX(p, x, z);
      const py = screenY(p, x, z) - up - gone * 34;
      ctx.moveTo(px + r, py);
      ctx.ellipse(px, py, r, r * squash, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = fade(colour, alpha * (1 - gone));
    ctx.fill();
  };
  const { night } = palette.light;
  lay(mix('#b6c4e2', '#5468a6', night), 0.62 - night * 0.12, 0, 1);
  lay(mix('#f4f7fd', '#7286c6', night), 0.66 - night * 0.24, 5, 0.86);
}
