/**
 * Paints the towers' ground shadows a few at a time, so that no frame waits
 * for the picture: a set of shadows a frame onto a sheet nobody sees, and
 * when it is whole, softened onto the one that is handed over.
 *
 * Until 22 December the lot was drawn in one path whenever the sun moved on,
 * and the street stood still for it about twice a minute. Closing each shape
 * was most of that: it costs more for every shape already in the path. A fill
 * closes them by itself, to the same picture.
 */

import { TOWER_SHADOW } from '@roomate/content';
import { towerShadows, type TowerBox } from '@roomate/world';

type Sun = readonly [number, number, number];

/** The part of a canvas this uses, so a test can stand in for it. */
export interface Sheet {
  readonly canvas: CanvasImageSource;
  readonly context: Pick<
    CanvasRenderingContext2D,
    'clearRect' | 'beginPath' | 'moveTo' | 'lineTo' | 'fill' | 'drawImage' | 'fillStyle' | 'filter'
  >;
}

export interface ShadowPainter {
  /** Start on the shadows of a sun over there, once whatever is being painted is done. */
  aim(toSun: Sun): void;
  /** One frame's share of it. Returns true when `out` now holds a new whole picture. */
  step(out: Sheet): boolean;
  /** All of it at once: only for the first picture, behind the loading card. */
  finish(out: Sheet): void;
}

export function createShadowPainter(boxes: readonly TowerBox[], draft: Sheet): ShadowPainter {
  const casters = boxes.filter(({ kind }) => kind === 'facade' || kind === 'frame');
  const { texels, span, reach, perFrame } = TOWER_SHADOW;
  const scale = texels / span;
  const half = span / 2;
  let next: Sun | null = null;
  let sun: Sun | null = null;
  let done = 0;

  const some = (toSun: Sun, from: number, to: number): void => {
    const { context } = draft;
    context.fillStyle = '#ffffff';
    context.beginPath();
    for (const shadow of towerShadows(casters.slice(from, to), toSun, reach))
      shadow.forEach(([x, z], i) => {
        const px = (x + half) * scale;
        const py = (z + half) * scale;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      });
    /* Solid white over solid white: where two overlap they are as dark as one. */
    context.fill('nonzero');
  };

  const step = (out: Sheet): boolean => {
    if (sun === null) {
      if (next === null) return false;
      [sun, next, done] = [next, null, 0];
      draft.context.clearRect(0, 0, texels, texels);
    }
    if (done < casters.length) {
      some(sun, done, done + perFrame);
      done += perFrame;
      return false;
    }
    sun = null;
    out.context.clearRect(0, 0, texels, texels);
    /* A texel and a half of blur: the shadow of a tower is soft at this distance. */
    out.context.filter = 'blur(1.5px)';
    out.context.drawImage(draft.canvas, 0, 0);
    return true;
  };

  return {
    aim(toSun) {
      next = toSun;
    },
    step,
    finish(out) {
      while (sun !== null || next !== null) step(out);
    },
  };
}
