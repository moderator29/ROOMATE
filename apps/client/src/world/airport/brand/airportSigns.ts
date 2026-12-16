/**
 * The airport's lit identity, painted on canvases: the terminal's name in
 * lit letters for the wings, each check-in desk's backlit header (its
 * number, then the airline's mark and name), and the airside shop's fascia.
 *
 * The way real terminals do it: the brand once, big, facing the road; then
 * numbers. A desk header leads with its number in a dark badge, so a
 * traveller finds desk 4 before they read whose desk it is.
 */

import {
  AIRPORT_IDENTITY,
  ROOMATE_LIVERY_COLOURS,
  SIGN_TYPE,
  type AirlineIdentity,
  type LandsidePlace,
} from '@roomate/content';
import { drawPicto } from '../../wayfinding/pictograms.ts';
import { paintRingMark, paintWordmark, wordmarkWidth } from './roomateMark.ts';

const ID = AIRPORT_IDENTITY;
const SANS = SIGN_TYPE.font;
const ROUNDED = '"Nunito", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

/** The badge every number sits in: the wayfinding kit's dark ground and white ink. */
const BADGE = { ground: '#1b1d20', ink: '#ffffff' } as const;

/**
 * The airport's mark, centred on (x, y), `size` tall: a gold wing lifting
 * off a river line. Two bold shapes, so it reads at the far side of a road.
 */
export function paintAirportMark(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  const s = size / 100;
  const p = (px: number, py: number): [number, number] => [x + (px - 50) * s, y + (py - 50) * s];
  /* The wing: a swept blade rising to the right. */
  g.fillStyle = ID.colours.wing;
  g.beginPath();
  g.moveTo(...p(6, 62));
  g.quadraticCurveTo(...p(46, 50), ...p(96, 6));
  g.quadraticCurveTo(...p(70, 52), ...p(30, 70));
  g.quadraticCurveTo(...p(16, 72), ...p(6, 62));
  g.closePath();
  g.fill();
  /* The river: one thick wave under it. */
  g.strokeStyle = ID.colours.river;
  g.lineWidth = 11 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(...p(8, 86));
  g.bezierCurveTo(...p(30, 74), ...p(44, 98), ...p(66, 86));
  g.bezierCurveTo(...p(78, 80), ...p(86, 82), ...p(94, 86));
  g.stroke();
}

/**
 * Lit letters for a wing: the mark, then a line of text, on a clear
 * ground. `lead` is painted in gold before `rest` in white, the way a
 * terminal sign picks out the part a driver needs.
 */
export function paintTerminalLetters(
  canvas: HTMLCanvasElement,
  lead: string,
  rest: string,
  night: boolean,
): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.clearRect(0, 0, w, h);
  const cap = h * 0.56;
  g.font = `600 ${Math.round(cap / 0.72).toString()}px ${SANS}`;
  g.textBaseline = 'alphabetic';
  const leadW = g.measureText(lead).width;
  const restW = g.measureText(rest).width;
  const markW = h * 0.92;
  const gap = h * 0.22;
  const total = markW + gap + leadW + restW;
  const scale = Math.min(1, (w * 0.98) / total);
  g.save();
  g.translate((w - total * scale) / 2, 0);
  g.scale(scale, scale);
  if (night) {
    g.shadowColor = ID.colours.halo;
    g.shadowBlur = h * 0.08;
  }
  paintAirportMark(g, markW / 2, h * 0.5, markW);
  const base = h * 0.5 + cap / 2;
  g.fillStyle = ID.colours.wing;
  g.fillText(lead, markW + gap, base);
  g.fillStyle = ID.colours.letters;
  g.fillText(rest, markW + gap + leadW, base);
  g.restore();
}

/**
 * Lit letters for one of the landside's other places (arrivals, the rail
 * link, the car park): its badge, then its name in its own accent and what
 * it does in white. Same build as the terminal's letters, different colour
 * and job, so the road reads place by place.
 */
export function paintPlaceLetters(
  canvas: HTMLCanvasElement,
  place: LandsidePlace,
  night: boolean,
): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.clearRect(0, 0, w, h);
  const cap = h * 0.56;
  g.font = `600 ${Math.round(cap / 0.72).toString()}px ${SANS}`;
  g.textBaseline = 'alphabetic';
  const leadW = g.measureText(place.lead).width;
  const restW = g.measureText(place.rest).width;
  const badge = h * 0.86;
  const gap = h * 0.22;
  const total = badge + gap + leadW + restW;
  const scale = Math.min(1, (w * 0.98) / total);
  g.save();
  g.translate((w - total * scale) / 2, 0);
  g.scale(scale, scale);
  if (night) {
    g.shadowColor = place.accent;
    g.shadowBlur = h * 0.08;
  }
  const top = (h - badge) / 2;
  g.fillStyle = place.badge.ground;
  g.beginPath();
  g.roundRect(0, top, badge, badge, badge * 0.16);
  g.fill();
  g.shadowBlur = 0;
  if (place.badge.picto !== undefined) {
    drawPicto(
      g,
      place.badge.picto,
      badge * 0.14,
      top + badge * 0.14,
      badge * 0.72,
      ID.colours.letters,
    );
  } else if (place.badge.text !== undefined) {
    g.fillStyle = ID.colours.letters;
    g.textAlign = 'center';
    g.fillText(place.badge.text, badge / 2, h * 0.5 + cap / 2);
    g.textAlign = 'start';
  }
  if (night) g.shadowBlur = h * 0.08;
  const base = h * 0.5 + cap / 2;
  g.fillStyle = place.accent;
  g.fillText(place.lead, badge + gap, base);
  g.fillStyle = ID.colours.letters;
  g.fillText(place.rest, badge + gap + leadW, base);
  g.restore();
}

/** A station clock's face at the given minute of the day: twelve bars, two hands, no numerals. */
export function paintClockFace(
  canvas: HTMLCanvasElement,
  minuteOfDay: number,
  face: string,
  ink: string,
): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w } = canvas;
  const r = w / 2;
  g.clearRect(0, 0, w, w);
  g.fillStyle = face;
  g.beginPath();
  g.arc(r, r, r * 0.98, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink;
  g.lineCap = 'butt';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const long = i % 3 === 0;
    g.lineWidth = r * (long ? 0.09 : 0.05);
    g.beginPath();
    g.moveTo(
      r + Math.sin(a) * r * (long ? 0.66 : 0.74),
      r - Math.cos(a) * r * (long ? 0.66 : 0.74),
    );
    g.lineTo(r + Math.sin(a) * r * 0.88, r - Math.cos(a) * r * 0.88);
    g.stroke();
  }
  const minutes = ((minuteOfDay % 1440) + 1440) % 1440;
  const hand = (turn: number, length: number, width: number): void => {
    const a = turn * Math.PI * 2;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(r - Math.sin(a) * r * 0.12, r + Math.cos(a) * r * 0.12);
    g.lineTo(r + Math.sin(a) * r * length, r - Math.cos(a) * r * length);
    g.stroke();
  };
  hand((minutes % 720) / 720, 0.5, r * 0.1);
  hand((minutes % 60) / 60, 0.78, r * 0.07);
  g.fillStyle = ink;
  g.beginPath();
  g.arc(r, r, r * 0.07, 0, Math.PI * 2);
  g.fill();
}

/** An airline's mark, centred on (x, y), `size` across, in its accent on its ground. */
function paintAirlineMark(
  g: CanvasRenderingContext2D,
  airline: AirlineIdentity,
  x: number,
  y: number,
  size: number,
): void {
  const r = size / 2;
  switch (airline.mark) {
    case 'crown':
      paintRingMark(
        g,
        x,
        y + r * 0.18,
        size * 0.74,
        airline.accent,
        airline.ground,
        ROOMATE_LIVERY_COLOURS.pearl,
      );
      return;
    case 'owl': {
      /* A round face with two ear tufts, two big eyes and a beak. */
      g.fillStyle = airline.accent;
      g.beginPath();
      g.arc(x, y + r * 0.1, r * 0.78, 0, Math.PI * 2);
      g.fill();
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + side * r * 0.72, y - r * 0.92);
        g.lineTo(x + side * r * 0.2, y - r * 0.5);
        g.lineTo(x + side * r * 0.74, y - r * 0.24);
        g.closePath();
        g.fill();
      }
      g.fillStyle = airline.ground;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(x + side * r * 0.34, y, r * 0.27, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = airline.accent;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(x + side * r * 0.3, y + r * 0.03, r * 0.11, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = airline.ground;
      g.beginPath();
      g.moveTo(x - r * 0.12, y + r * 0.3);
      g.lineTo(x + r * 0.12, y + r * 0.3);
      g.lineTo(x, y + r * 0.55);
      g.closePath();
      g.fill();
      return;
    }
    case 'sun': {
      /* A rising sun with five rays over one wave. */
      g.fillStyle = airline.accent;
      g.beginPath();
      g.arc(x, y + r * 0.2, r * 0.5, Math.PI, 0);
      g.closePath();
      g.fill();
      g.strokeStyle = airline.accent;
      g.lineWidth = r * 0.16;
      g.lineCap = 'round';
      for (let i = 0; i < 5; i += 1) {
        const a = Math.PI + (Math.PI * (i + 0.5)) / 5;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * r * 0.68, y + r * 0.2 + Math.sin(a) * r * 0.68);
        g.lineTo(x + Math.cos(a) * r * 0.92, y + r * 0.2 + Math.sin(a) * r * 0.92);
        g.stroke();
      }
      g.strokeStyle = airline.ink;
      g.lineWidth = r * 0.16;
      g.beginPath();
      g.moveTo(x - r * 0.9, y + r * 0.52);
      g.bezierCurveTo(
        x - r * 0.4,
        y + r * 0.3,
        x - r * 0.1,
        y + r * 0.76,
        x + r * 0.3,
        y + r * 0.52,
      );
      g.quadraticCurveTo(x + r * 0.6, y + r * 0.38, x + r * 0.9, y + r * 0.52);
      g.stroke();
      return;
    }
  }
}

/** An airline's name in its own lettering, left end on x, middle of the caps on y. */
function paintAirlineName(
  g: CanvasRenderingContext2D,
  airline: AirlineIdentity,
  x: number,
  y: number,
  cap: number,
  room: number,
): void {
  if (airline.mark === 'crown') {
    const paint = { height: cap, fill: airline.ink, crown: airline.accent };
    const scale = Math.min(1, room / wordmarkWidth(g, airline.name, paint));
    paintWordmark(g, airline.name, x, y, { ...paint, height: cap * scale });
    return;
  }
  g.save();
  g.fillStyle = airline.ink;
  g.textBaseline = 'alphabetic';
  g.font =
    airline.mark === 'owl'
      ? `800 ${Math.round(cap / 0.7).toString()}px ${ROUNDED}`
      : `italic 700 ${Math.round(cap / 0.7).toString()}px ${SERIF}`;
  g.fillText(airline.name, x, y + cap / 2, room);
  g.restore();
}

/**
 * A desk's backlit header: the number in its badge on the left, then the
 * airline's mark, name and a short strap line, a lit accent rule along the
 * foot. Fills the whole canvas.
 */
export function paintDeskHeader(
  canvas: HTMLCanvasElement,
  airline: AirlineIdentity,
  number: string,
): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  const ground = g.createLinearGradient(0, 0, 0, h);
  ground.addColorStop(0, airline.ground);
  ground.addColorStop(1, shade(airline.ground, airline.mark === 'sun' ? -0.06 : -0.18));
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  /* The number. */
  const badge = h;
  g.fillStyle = BADGE.ground;
  g.fillRect(0, 0, badge, h);
  g.fillStyle = BADGE.ink;
  g.font = `700 ${Math.round(h * 0.7).toString()}px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(number, badge / 2, h * 0.53);
  g.textAlign = 'left';
  /* The mark, the name and the strap. */
  const markAt = badge + h * 0.55;
  paintAirlineMark(g, airline, markAt, h * 0.47, h * 0.66);
  const textX = markAt + h * 0.5;
  paintAirlineName(g, airline, textX, h * 0.4, h * 0.3, w - textX - h * 0.2);
  g.fillStyle = airline.mark === 'sun' ? shade(airline.ink, 0.25) : airline.accent;
  g.font = `600 ${Math.round(h * 0.15).toString()}px ${SANS}`;
  g.textBaseline = 'middle';
  g.fillText(airline.strap, textX, h * 0.76);
  /* The lit rule along the foot. */
  g.fillStyle = airline.accent;
  g.fillRect(badge, h - h * 0.06, w - badge, h * 0.06);
}

export interface FasciaLook {
  readonly name: string;
  readonly strap: string;
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
}

/** A shop's fascia: a compass mark and the name, the strap under it. */
export function paintFascia(canvas: HTMLCanvasElement, look: FasciaLook): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.fillStyle = look.ground;
  g.fillRect(0, 0, w, h);
  /* The compass: a ring and a two-tone needle. */
  const cx = h * 0.62;
  const cy = h / 2;
  const r = h * 0.34;
  g.strokeStyle = look.accent;
  g.lineWidth = r * 0.2;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = look.accent;
  g.beginPath();
  g.moveTo(cx + r * 0.5, cy - r * 0.5);
  g.lineTo(cx + r * 0.1, cy + r * 0.1);
  g.lineTo(cx - r * 0.1, cy - r * 0.1);
  g.closePath();
  g.fill();
  g.fillStyle = look.ink;
  g.beginPath();
  g.moveTo(cx - r * 0.5, cy + r * 0.5);
  g.lineTo(cx - r * 0.1, cy - r * 0.1);
  g.lineTo(cx + r * 0.1, cy + r * 0.1);
  g.closePath();
  g.fill();
  const x = h * 1.24;
  g.fillStyle = look.ink;
  g.textBaseline = 'middle';
  g.font = `700 ${Math.round(h * 0.42).toString()}px ${SANS}`;
  g.fillText(look.name, x, h * 0.42, w - x - h * 0.2);
  g.fillStyle = look.accent;
  g.font = `600 ${Math.round(h * 0.17).toString()}px ${SANS}`;
  g.fillText(look.strap, x, h * 0.76, w - x - h * 0.2);
}

/** A hex colour lightened (positive) or darkened (negative) by a share. */
function shade(hex: string, by: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (c: number): number => Math.round(by >= 0 ? c + (255 - c) * by : c * (1 + by));
  const r = channel((n >> 16) & 255);
  const gr = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return `rgb(${r.toString()}, ${gr.toString()}, ${b.toString()})`;
}
