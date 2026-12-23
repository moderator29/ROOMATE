/**
 * Winter, carrying on by itself: smoke off the chimneys, and raccoons on the
 * river's ice. One of them is better at it than the others. One is not.
 */

import { RIVER_LINE, WIND } from '@roomate/content';
import { fade, mix, type MapPalette } from './colours.ts';
import { screenX, screenY, type MapFrame, type Projector } from './projection.ts';
import type { CityDrawing, CityPoint, DrawnSolid } from './types.ts';

type Ink = CanvasRenderingContext2D;

export interface WinterView {
  readonly p: Projector;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  readonly seconds: number;
}

/** One chimney in this many smokes: a street of them, not a mill town. */
const CHIMNEY_EVERY = 23;
const PUFFS = 4;
const PUFF_SECONDS = 5.2;

let smoking: readonly DrawnSolid[] | null = null;

/** The pitched roofs with a fire lit under them. Shut districts are cold. */
export function chimneys(drawing: CityDrawing): readonly DrawnSolid[] {
  smoking ??= drawing.solids
    .filter((solid) => solid.shape === 'gable' && solid.state !== 'planned')
    .filter((_, k) => k % CHIMNEY_EVERY === 0);
  return smoking;
}

function paintSmoke(ctx: Ink, view: WinterView, drawing: CityDrawing): void {
  const { p, frame, palette, seconds } = view;
  const drift = -Math.sin((WIND.prevailingBearingDeg * Math.PI) / 180);
  const colour = palette.light.night > 0.5 ? '#aebbe6' : mix('#8f9db8', '#ffffff', 0.25);
  const size = Math.max(1, Math.min(2.6, p.view.scale * 2.2));
  chimneys(drawing).forEach((roof, k) => {
    const x = screenX(p, roof.x, roof.z);
    const y = screenY(p, roof.x, roof.z, roof.height * 1.5);
    if (x < -20 || x > frame.width + 20 || y < -20 || y > frame.height + 30) return;
    for (let n = 0; n < PUFFS; n += 1) {
      const age = (seconds / PUFF_SECONDS + n / PUFFS + k * 0.37) % 1;
      ctx.fillStyle = fade(colour, 0.62 * Math.min(1, age * 6) * (1 - age));
      ctx.beginPath();
      ctx.arc(
        x + drift * age * age * 15 * size + Math.sin(age * 7 + k) * size,
        y - age * 17 * size,
        (1.1 + age * 2.6) * size,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  });
}

interface Skater {
  /** Which stretch of the river, and which bank. */
  readonly along: number;
  readonly bank: 1 | -1;
  /** Metres each way, and seconds there and back. */
  readonly run: number;
  readonly takes: number;
  readonly scarf: string;
  /** The one who sits down halfway, every time. */
  readonly falls?: boolean;
}

const SKATERS: readonly Skater[] = [
  { along: 0.24, bank: 1, run: 46, takes: 11, scarf: '#e0442f' },
  { along: 0.27, bank: -1, run: 30, takes: 8, scarf: '#ffc23c' },
  { along: 0.33, bank: 1, run: 22, takes: 14, scarf: '#5fb0ea', falls: true },
  { along: 0.18, bank: -1, run: 20, takes: 10, scarf: '#4f9a45' },
  { along: 0.21, bank: 1, run: 18, takes: 7, scarf: '#e76fbf' },
];

/** Where a skater is and whether they are, for the moment, sitting on the ice. */
export function skaterAt(
  skater: Skater,
  seconds: number,
): { readonly at: CityPoint; readonly down: boolean } {
  const k = Math.round(skater.along * (RIVER_LINE.length - 2));
  const here = RIVER_LINE[k] ?? { x: 0, z: 0, width: 0 };
  const next = RIVER_LINE[k + 1] ?? here;
  const span = Math.max(0.01, Math.hypot(next.x - here.x, next.z - here.z));
  const ux = (next.x - here.x) / span;
  const uz = (next.z - here.z) / span;
  const lap = (seconds / skater.takes) % 1;
  const down = skater.falls === true && lap > 0.2 && lap < 0.52;
  const swing = Math.sin((down ? 0.2 : lap) * Math.PI * 2);
  /* The ice lies along the bank: they keep to its edge and lean out at the turns. */
  const out = (here.width / 2 - 4) * skater.bank;
  return {
    at: {
      x: here.x + ux * swing * skater.run - uz * out,
      z: here.z + uz * swing * skater.run + ux * out,
    },
    down,
  };
}

function paintSkaters(ctx: Ink, view: WinterView): void {
  const { p, palette, seconds } = view;
  const r = Math.max(1.7, Math.min(5, p.view.scale * 2.4));
  for (const skater of SKATERS) {
    const { at, down } = skaterAt(skater, seconds);
    const x = screenX(p, at.x, at.z);
    const y = screenY(p, at.x, at.z);
    ctx.fillStyle = palette.light.night > 0.5 ? '#0b1430' : '#2f3a52';
    ctx.beginPath();
    if (down) ctx.ellipse(x, y, r * 1.5, r * 0.8, 0, 0, Math.PI * 2);
    else ctx.ellipse(x, y - r, r * 0.85, r * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skater.scarf;
    ctx.fillRect(x - r, y - (down ? r * 0.5 : r * 1.7), r * 2, r * 0.75);
  }
}

export { SKATERS };

/** Everything winter does by itself, on the canvas that moves. */
export function paintWinterLife(ctx: Ink, view: WinterView, drawing: CityDrawing): void {
  if (!view.palette.snowy) return;
  paintSkaters(ctx, view);
  paintSmoke(ctx, view, drawing);
}
