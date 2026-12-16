/**
 * A hub's lit name, painted on a canvas: its badge (a ship, a train or a
 * plane on the hub's own ground), the lead word in the hub's accent, the
 * rest in white, and a halo at night, the way Riverside's places are lit
 * (`paintPlaceLetters`), so the city's front doors read as one family.
 */

import { SIGN_TYPE, type HubDef } from '@roomate/content';
import { drawPicto } from '../wayfinding/pictograms.ts';

const LETTERS = '#f7f5ef';

/** A ferry side-on in the square (x, y, size): hull, two decks, a funnel, the sea under it. */
function drawShip(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  ink: string,
): void {
  const u = size / 100;
  g.save();
  g.translate(x, y);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  /* The hull: a long deck line, a raked bow, a square stern. */
  g.beginPath();
  g.moveTo(6 * u, 56 * u);
  g.lineTo(96 * u, 56 * u);
  g.lineTo(84 * u, 74 * u);
  g.lineTo(14 * u, 74 * u);
  g.closePath();
  g.fill();
  /* Two decks stepping up, and the funnel. */
  g.fillRect(18 * u, 44 * u, 60 * u, 9 * u);
  g.fillRect(28 * u, 34 * u, 38 * u, 8 * u);
  g.beginPath();
  g.moveTo(40 * u, 31 * u);
  g.lineTo(44 * u, 16 * u);
  g.lineTo(55 * u, 16 * u);
  g.lineTo(55 * u, 31 * u);
  g.closePath();
  g.fill();
  /* The sea: one soft wave under the hull. */
  g.lineWidth = 6 * u;
  g.beginPath();
  g.moveTo(6 * u, 86 * u);
  g.bezierCurveTo(22 * u, 78 * u, 34 * u, 94 * u, 50 * u, 86 * u);
  g.bezierCurveTo(66 * u, 78 * u, 78 * u, 94 * u, 94 * u, 86 * u);
  g.stroke();
  g.restore();
}

export function paintHubName(canvas: HTMLCanvasElement, hub: HubDef, night: boolean): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.clearRect(0, 0, w, h);
  const cap = h * 0.56;
  g.font = `600 ${Math.round(cap / 0.72).toString()}px ${SIGN_TYPE.font}`;
  g.textBaseline = 'alphabetic';
  const leadW = g.measureText(hub.lead).width;
  const restW = g.measureText(hub.rest).width;
  const badge = h * 0.86;
  const gap = h * 0.22;
  const total = badge + gap + leadW + restW;
  const scale = Math.min(1, (w * 0.98) / total);
  g.save();
  g.translate((w - total * scale) / 2, 0);
  g.scale(scale, scale);
  if (night) {
    g.shadowColor = hub.colours.accent;
    g.shadowBlur = h * 0.08;
  }
  const top = (h - badge) / 2;
  g.fillStyle = hub.colours.badge;
  g.beginPath();
  g.roundRect(0, top, badge, badge, badge * 0.16);
  g.fill();
  g.shadowBlur = 0;
  if (hub.picto === 'ship') drawShip(g, badge * 0.12, top + badge * 0.12, badge * 0.76, LETTERS);
  else drawPicto(g, hub.picto, badge * 0.14, top + badge * 0.14, badge * 0.72, LETTERS);
  if (night) g.shadowBlur = h * 0.08;
  const base = h * 0.5 + cap / 2;
  g.fillStyle = hub.colours.accent;
  g.fillText(hub.lead, badge + gap, base);
  g.fillStyle = LETTERS;
  g.fillText(hub.rest, badge + gap + leadW, base);
  g.restore();
}

/** The kerb's job sign: what the hub is for, white on the hub's badge colour. */
export function paintHubJob(canvas: HTMLCanvasElement, hub: HubDef): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.fillStyle = hub.colours.badge;
  g.beginPath();
  g.roundRect(0, 0, w, h, h * 0.18);
  g.fill();
  g.fillStyle = LETTERS;
  g.font = `600 ${Math.round(h * 0.5).toString()}px ${SIGN_TYPE.font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(hub.job, w / 2, h * 0.53, w * 0.92);
}
