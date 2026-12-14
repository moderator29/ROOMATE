/**
 * Everything at Gull Point that carries words or a pictogram, drawn on
 * canvases in the game's own type (Baloo 2, loaded before the place mounts).
 *
 * Our own words only: the halt's name, its code, our line and our stops
 * (`COAST_COPY`). Pictograms for everything a traveller anywhere can read:
 * the tram, the crossing arrow, "do not cross the track", the ticket.
 */

import { CanvasTexture, LinearFilter, SRGBColorSpace, type Texture } from 'three';
import { COAST_COPY, COAST_LINE } from '@roomate/content';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';
const PLUM = COAST_LINE.colour;
const CREAM = '#f4ecd8';
const INK = '#22202a';
const GOLD = '#e9b23a';

function board(w: number, h: number): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  return g === null ? null : { c, g };
}

function texture(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.anisotropy = 8;
  return t;
}

function rounded(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** The tram pictogram: a rounded car on rails with a pantograph, in one colour. */
function tramGlyph(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  colour: string,
): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = colour;
  g.strokeStyle = colour;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-30, -62);
  g.lineTo(0, -80);
  g.lineTo(30, -62);
  g.stroke();
  rounded(g, -46, -60, 92, 92, 20);
  g.fill();
  g.globalCompositeOperation = 'destination-out';
  rounded(g, -34, -48, 68, 34, 8);
  g.fill();
  g.beginPath();
  g.arc(-22, 12, 7, 0, 7);
  g.arc(22, 12, 7, 0, 7);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  g.fillRect(-52, 44, 104, 7);
  g.restore();
}

/**
 * The halt's name on a tall pillar board, read top to bottom as the
 * reference's pillar signs are, but in our own letters: the code in a
 * roundel, the name rotated up the board, the line name at the foot.
 */
export function pillarSignTexture(): Texture | null {
  const made = board(256, 1024);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#2a2230';
  g.fillRect(0, 0, 256, 1024);
  g.fillStyle = PLUM;
  rounded(g, 18, 18, 220, 988, 18);
  g.fill();
  /* The roundel with the halt's code. */
  g.fillStyle = CREAM;
  g.beginPath();
  g.arc(128, 130, 86, 0, 7);
  g.fill();
  g.strokeStyle = GOLD;
  g.lineWidth = 10;
  g.stroke();
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 92px ${TYPE}`;
  g.fillText(COAST_COPY.haltCode, 128, 138);
  /* The name, up the board. */
  g.save();
  g.translate(128, 600);
  g.rotate(Math.PI / 2);
  g.fillStyle = CREAM;
  g.font = `700 128px ${TYPE}`;
  g.fillText(COAST_COPY.haltName, 0, 6);
  g.restore();
  g.fillStyle = 'rgba(244,236,216,0.75)';
  g.font = `600 34px ${TYPE}`;
  g.fillText(COAST_COPY.lineName, 128, 975);
  return texture(c);
}

/** The line map board: our stops as dots on the line, this halt in gold, a tram pictogram. */
export function lineMapTexture(): Texture | null {
  const made = board(1536, 768);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = CREAM;
  g.fillRect(0, 0, 1536, 768);
  g.fillStyle = PLUM;
  g.fillRect(0, 0, 1536, 150);
  tramGlyph(g, 90, 92, 0.85, CREAM);
  g.fillStyle = CREAM;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = `700 88px ${TYPE}`;
  g.fillText(COAST_COPY.lineName, 170, 82);
  const stops = COAST_COPY.mapStops;
  const left = 140;
  const right = 1400;
  const y = 430;
  g.strokeStyle = PLUM;
  g.lineWidth = 22;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(left, y);
  g.lineTo(right, y);
  g.stroke();
  stops.forEach((name, i) => {
    const x = left + ((right - left) * i) / (stops.length - 1);
    const here = name === COAST_COPY.haltName;
    g.fillStyle = here ? GOLD : CREAM;
    g.strokeStyle = here ? INK : PLUM;
    g.lineWidth = here ? 12 : 10;
    g.beginPath();
    g.arc(x, y, here ? 38 : 28, 0, 7);
    g.fill();
    g.stroke();
    g.save();
    g.translate(x, y - 64);
    g.rotate(-Math.PI / 5);
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.font = `${here ? 700 : 600} ${here ? 58 : 48}px ${TYPE}`;
    g.fillText(name, 0, 0);
    g.restore();
    g.fillStyle = here ? INK : '#6b6474';
    g.textAlign = 'center';
    g.font = `600 40px ${TYPE}`;
    g.fillText(`S${i + 1}`, x, y + 80);
  });
  /* You are here: a gold pin under the halt. */
  const hereIndex = stops.findIndex((s) => s === COAST_COPY.haltName);
  const hx = left + ((right - left) * hereIndex) / (stops.length - 1);
  g.fillStyle = GOLD;
  g.beginPath();
  g.moveTo(hx, y + 120);
  g.lineTo(hx - 34, y + 180);
  g.lineTo(hx + 34, y + 180);
  g.closePath();
  g.fill();
  g.strokeStyle = PLUM;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 1516, 748);
  return texture(c);
}

/** The crossing's direction indicator: an amber arrow on black. Mirror the UVs for the other way. */
export function arrowTexture(lit: boolean): Texture | null {
  const made = board(256, 128);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#141416';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = lit ? '#ffb23a' : '#3a2d1c';
  g.beginPath();
  g.moveTo(40, 52);
  g.lineTo(160, 52);
  g.lineTo(160, 26);
  g.lineTo(220, 64);
  g.lineTo(160, 102);
  g.lineTo(160, 76);
  g.lineTo(40, 76);
  g.closePath();
  g.fill();
  /* LED dots over the arrow, as the real indicators read up close. */
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 256; x += 8) g.fillRect(x, y, 2, 2);
  return texture(c);
}

/** "Do not cross the track": a raccoon figure stepping onto rails, in a red ring with a bar. */
export function noCrossingTexture(): Texture | null {
  const made = board(256, 384);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#f4f2ee';
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#c8302c';
  g.lineWidth = 22;
  g.beginPath();
  g.arc(128, 150, 96, 0, 7);
  g.stroke();
  g.fillStyle = INK;
  /* Figure: head with ears, body, a stride. */
  g.beginPath();
  g.arc(128, 98, 18, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(113, 86);
  g.lineTo(108, 70);
  g.lineTo(120, 80);
  g.moveTo(143, 86);
  g.lineTo(148, 70);
  g.lineTo(136, 80);
  g.fill();
  g.lineWidth = 14;
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.beginPath();
  g.moveTo(128, 120);
  g.lineTo(128, 160);
  g.lineTo(108, 196);
  g.moveTo(128, 160);
  g.lineTo(150, 194);
  g.moveTo(104, 140);
  g.lineTo(152, 132);
  g.stroke();
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(70, 210);
  g.lineTo(186, 210);
  g.stroke();
  g.strokeStyle = '#c8302c';
  g.lineWidth = 22;
  g.beginPath();
  g.moveTo(60, 82);
  g.lineTo(196, 218);
  g.stroke();
  /* Tram pictogram underneath: this is a line with trams on it. */
  tramGlyph(g, 128, 320, 0.55, INK);
  return texture(c);
}

/** The tram's destination blind, cream letters on black. */
export function blindTexture(text: string): Texture | null {
  const made = board(512, 96);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#0f0f12';
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#f7ecc9';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 60px ${TYPE}`;
  g.fillText(text, 256, 52, 480);
  return texture(c);
}

/** The fleet number on the cab front, gold on plum. */
export function fleetNumberTexture(): Texture | null {
  const made = board(256, 128);
  if (made === null) return null;
  const { c, g } = made;
  g.clearRect(0, 0, 256, 128);
  g.fillStyle = GOLD;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 96px ${TYPE}`;
  g.fillText(COAST_COPY.fleetNumber, 128, 70);
  return texture(c);
}

/** The ticket machine's screen: a tram pictogram, a ticket and a tap symbol. */
export function ticketScreenTexture(): Texture | null {
  const made = board(256, 320);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#18202c';
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = PLUM;
  g.fillRect(0, 0, 256, 64);
  tramGlyph(g, 128, 50, 0.35, CREAM);
  g.fillStyle = CREAM;
  rounded(g, 40, 100, 176, 96, 14);
  g.fill();
  g.fillStyle = PLUM;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 44px ${TYPE}`;
  g.fillText(COAST_COPY.lineName, 128, 150, 160);
  g.strokeStyle = GOLD;
  g.lineWidth = 8;
  for (const r of [18, 34, 50]) {
    g.beginPath();
    g.arc(128, 262, r, -Math.PI * 0.8, -Math.PI * 0.2);
    g.stroke();
  }
  return texture(c);
}

/** The platform number and the tram pictogram on the hanging sign. */
export function hangingSignTexture(): Texture | null {
  const made = board(512, 128);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#2a2230';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = CREAM;
  g.beginPath();
  g.arc(64, 64, 44, 0, 7);
  g.fill();
  g.fillStyle = PLUM;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 64px ${TYPE}`;
  g.fillText('1', 64, 70);
  tramGlyph(g, 168, 82, 0.5, CREAM);
  g.fillStyle = CREAM;
  g.textAlign = 'left';
  g.font = `700 56px ${TYPE}`;
  g.fillText(COAST_COPY.haltName, 230, 70, 270);
  return texture(c);
}
