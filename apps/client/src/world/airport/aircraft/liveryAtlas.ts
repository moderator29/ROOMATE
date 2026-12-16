/**
 * The paint on every aircraft of one shape, as one texture: a band per
 * livery, stacked in `LIVERIES` order, so a whole fleet of that shape draws
 * in one call and each aircraft picks its band (`aircraftMaterials.ts`).
 *
 * Each band is the fuselage unrolled, nose on the left, from the crown round
 * the left side, the belly and the right side back to the crown; the
 * windows, doors, cockpit glazing, the belly, its gold pinstripe and the
 * ROOMATE name sit where they belong on the body. The last fifth is the fin,
 * seen from the side, with the brand's ring and crown on it. The column at
 * the very end of the body strip is what the engine cowls and their gold
 * intake lips read.
 *
 * Every passenger aircraft flies for ROOMATE (`content/flight/livery.ts`):
 * three lines of one airline. Freighters stay plain white with no lettering.
 * No other name or emblem is painted anywhere.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import {
  LIVERIES,
  ROOMATE_AIRLINE_NAME,
  ROOMATE_LINES,
  ROOMATE_LIVERY_COLOURS as B,
  type AirframeDef,
  type LiveryId,
  type RoomateLineLook,
} from '@roomate/content';
import { FIN_U, NACELLE_LIP_TOP, finShape } from './airframeGeometry.ts';
import {
  paintRingMark,
  paintWordmark,
  whenBrandFaceLoads,
  wordmarkWidth,
} from '../brand/roomateMark.ts';

/** A freighter: plain white, a grey belly, no lettering and no mark. */
const FREIGHT: RoomateLineLook = {
  top: '#eef0f1',
  belly: '#c4c9ce',
  bellyWidth: 0.11,
  pinstripe: '#c4c9ce',
  fin: '#e6e9eb',
  finMark: '#e6e9eb',
  finMarkInner: '#e6e9eb',
  nacelle: '#c8ccd0',
  nacelleLip: '#b8bec4',
  name: '#000000',
  nameDeep: '#000000',
  crown: '#000000',
  subtitle: null,
  subtitleColour: '#000000',
};

function lookOf(livery: LiveryId): RoomateLineLook {
  return livery === 'freight' ? FREIGHT : ROOMATE_LINES[livery];
}

/**
 * Canvas pixels along the length, and per band round the body: the band is
 * picked so a metre round the body is about as many pixels as a metre along
 * it, so the name and the mark are not stretched.
 */
function atlasSize(frame: AirframeDef): { width: number; band: number } {
  const width = frame.length > 30 ? 2048 : 1024;
  const along = (FIN_U * width) / frame.length;
  const round = along * 2 * Math.PI * frame.radius;
  return { width, band: round > 384 ? 512 : 256 };
}

/** A painter for one band: draws in (s, v) body coordinates, s nose 0 to tail 1. */
interface Band {
  readonly g: CanvasRenderingContext2D;
  readonly width: number;
  readonly band: number;
  /** Canvas y of the band's v 0 (its bottom row, under flipY). */
  readonly base: number;
}

const xOf = (b: Band, s: number): number => s * FIN_U * b.width;
const yOf = (b: Band, v: number): number => b.base - v * b.band;

function rectSV(b: Band, s0: number, s1: number, v0: number, v1: number, colour: string): void {
  b.g.fillStyle = colour;
  const x0 = xOf(b, s0);
  const x1 = xOf(b, s1);
  const y0 = yOf(b, v1);
  const y1 = yOf(b, v0);
  b.g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
}

/** Rounded window or door: centre (s, v), size in metres on a body of length and radius. */
function pane(
  b: Band,
  frame: AirframeDef,
  s: number,
  v: number,
  wide: number,
  tall: number,
  colour: string,
  stroke = false,
): void {
  const w = (wide / frame.length) * FIN_U * b.width;
  const h = (tall / (2 * Math.PI * frame.radius)) * b.band;
  const x = xOf(b, s) - w / 2;
  const y = yOf(b, v) - h / 2;
  const r = Math.min(w, h) * 0.45;
  b.g.beginPath();
  b.g.roundRect(x, y, w, h, r);
  if (stroke) {
    b.g.strokeStyle = colour;
    b.g.lineWidth = Math.max(1, w * 0.06);
    b.g.stroke();
  } else {
    b.g.fillStyle = colour;
    b.g.fill();
  }
}

/** A steady roll in [0, 1) for the seat behind a window. */
function seat(m: number, side: number): number {
  let h = (Math.round(m * 100) * 374761393 + Math.round(side * 100) * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * A passenger window lit from inside: the warm cabin light, its alpha below
 * one so the paint material lets it glow (`aircraftMaterials.ts`), and, at
 * four windows in five, the dark head and ears of the raccoon in that seat,
 * low in the pane. `up` is which way the aircraft's up runs down the canvas
 * on this side (the band is unrolled round the body, so the sides mirror).
 */
function litWindow(
  b: Band,
  frame: AirframeDef,
  s: number,
  v: number,
  up: 1 | -1,
  roll: number,
): void {
  const g = b.g;
  g.save();
  g.globalCompositeOperation = 'destination-out';
  pane(b, frame, s, v, 0.24, 0.34, '#000000');
  g.globalCompositeOperation = 'source-over';
  pane(b, frame, s, v, 0.24, 0.34, roll < 0.12 ? LIT_WINDOW.dim : LIT_WINDOW.lit);
  g.restore();
  if (roll > 0.8) return;
  const w = (0.24 / frame.length) * FIN_U * b.width;
  const h = (0.34 / (2 * Math.PI * frame.radius)) * b.band;
  const x = xOf(b, s) + (roll - 0.4) * w * 0.3;
  const y = yOf(b, v) - up * h * 0.22;
  g.fillStyle = LIT_WINDOW.head;
  g.beginPath();
  g.arc(x, y, w * 0.3, 0, Math.PI * 2);
  g.arc(x - w * 0.2, y + up * w * 0.26, w * 0.11, 0, Math.PI * 2);
  g.arc(x + w * 0.2, y + up * w * 0.26, w * 0.11, 0, Math.PI * 2);
  g.fill();
}

/** Where on the band the left and right sides are: θ from the crown, as v. */
/** A cabin window at night or day: the warm light inside (alpha marks it as glowing), a blind half down, and a passenger's head. */
const LIT_WINDOW = {
  lit: 'rgba(255, 214, 150, 0.4)',
  dim: 'rgba(214, 170, 120, 0.7)',
  head: '#2f2826',
} as const;

const LEFT = 0.25;
const RIGHT = 0.75;

/** Pixels per metre along the body and round it. */
function scales(b: Band, frame: AirframeDef): { along: number; round: number } {
  return {
    along: (FIN_U * b.width) / frame.length,
    round: b.band / (2 * Math.PI * frame.radius),
  };
}

/** Half the belly's width round the body at s: it rises over the tail cone to meet the fin. */
function bellyAt(look: RoomateLineLook, s: number, sweep: boolean): number {
  if (!sweep) return look.bellyWidth;
  const t = Math.min(1, Math.max(0, (s - 0.72) / 0.26));
  const eased = t * t * (3 - 2 * t);
  return look.bellyWidth + (0.5 - look.bellyWidth) * eased;
}

/** The belly, both sides, as one shape: up the tail cone into the fin's colour. */
function paintBelly(b: Band, look: RoomateLineLook, sweep: boolean): void {
  const steps = 48;
  const edge = (side: 1 | -1, inset: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i <= steps; i += 1) {
      const s = i / steps;
      out.push([xOf(b, s), yOf(b, 0.5 + side * (bellyAt(look, s, sweep) + inset))]);
    }
    return out;
  };
  const shape = (inset: number, colour: string): void => {
    const upper = edge(-1, inset);
    const lower = edge(1, inset).reverse();
    b.g.fillStyle = colour;
    b.g.beginPath();
    [...upper, ...lower].forEach(([x, y], i) => {
      if (i === 0) b.g.moveTo(x, y);
      else b.g.lineTo(x, y);
    });
    b.g.closePath();
    b.g.fill();
  };
  if (sweep) {
    /* The gold pinstripe is the belly's shape a little larger, under it. */
    const thin = 0.011;
    shape(thin * 2.4, look.pinstripe);
    shape(thin * 1.4, look.top);
    shape(thin, look.pinstripe);
  }
  shape(0, look.belly);
}

function paintBody(b: Band, frame: AirframeDef, look: RoomateLineLook, lettered: boolean): void {
  const g = b.g;
  rectSV(b, 0, 1, 0, 1, look.top);
  paintBelly(b, look, lettered);

  /* Panel seams: faint rings every couple of metres. */
  g.globalAlpha = 0.08;
  for (let m = 2; m < frame.length; m += 2.1) {
    rectSV(b, m / frame.length, m / frame.length + 0.0012, 0, 1, '#4a4f55');
  }
  g.globalAlpha = 1;

  /* Cockpit glazing: four panes a side, wrapping toward the crown. */
  const cockpit = frame.propeller ? 0.075 : 0.088;
  for (const side of [LEFT, RIGHT]) {
    const toward = side === LEFT ? -1 : 1;
    for (let k = 0; k < 3; k += 1) {
      const v = side + toward * (0.05 + k * 0.045);
      pane(b, frame, cockpit + k * 0.004, v, 0.5 + 0.06 * k, 0.55, '#1b222b');
    }
  }

  /* Doors, front and back, both sides. */
  const doors = [frame.doorAt / frame.length, 1 - 7 / frame.length];
  if (frame.length > 50) doors.push(0.36, 0.6);
  for (const s of doors) {
    for (const side of [LEFT, RIGHT])
      pane(b, frame, s, side + 0.02, 0.95, 1.85, 'rgba(60,66,74,0.75)', true);
  }

  /* Cabin windows. */
  if (frame.windows) {
    const pitch = frame.propeller ? 0.76 : 0.53;
    const from = frame.doorAt + 1.6;
    const to = frame.length * 0.79;
    for (let m = from; m < to; m += pitch) {
      const s = m / frame.length;
      if (doors.some((d) => Math.abs(d - s) * frame.length < 1.1)) continue;
      for (const side of [LEFT, RIGHT]) {
        const v = side - 0.035 * (side === LEFT ? 1 : -1);
        if (lettered) litWindow(b, frame, s, v, side === LEFT ? 1 : -1, seat(m, side));
        else pane(b, frame, s, v, 0.24, 0.34, '#222a33');
      }
    }
  }

  /* The ROOMATE name over the windows, reading forward on both sides. */
  if (lettered) paintName(b, frame, look);

  /* The column the engines read: the cowl's colour, and the intake lip's under it. */
  rectSV(b, 0.988, 1, 0, 1, look.nacelle);
  rectSV(b, 0.988, 1, 0, NACELLE_LIP_TOP, look.nacelleLip);
}

/**
 * The name, a little behind the front door and above the window line. The
 * left side runs crown-to-belly downward on the canvas, so the name is
 * mirrored top to bottom there; the right side runs tail-to-nose. Painted
 * in metres scaled to pixels, so its letters keep their proportions.
 */
function paintName(b: Band, frame: AirframeDef, look: RoomateLineLook): void {
  const { along, round } = scales(b, frame);
  /* Cap height in metres: a real airliner's titles, smaller on the turboprop. */
  const capM = frame.propeller ? 0.78 : Math.min(1.25, frame.radius * 0.5);
  const startS = (frame.doorAt + (frame.propeller ? 1.4 : 2.6)) / frame.length;
  const paint = {
    height: capM * round,
    fill: look.name,
    deep: null,
    crown: look.crown,
    subtitle: look.subtitle === null ? null : { text: look.subtitle, fill: look.subtitleColour },
  };
  /* Above the windows: the caps' middle about a cap height up from the window line. */
  const lift = (capM * 0.95) / (2 * Math.PI * frame.radius);
  const x = xOf(b, startS);
  const squeeze = along / round;
  const g = b.g;
  g.save();
  g.translate(x, yOf(b, LEFT - 0.035 - lift));
  g.scale(squeeze, -1);
  paintWordmark(g, ROOMATE_AIRLINE_NAME, 0, 0, paint);
  g.restore();
  g.save();
  g.translate(x, yOf(b, RIGHT + 0.035 + lift));
  g.scale(-squeeze, 1);
  /* Mirrored along the body, so it starts at the same spot and reads nose-ward. */
  const width = wordmarkWidth(g, ROOMATE_AIRLINE_NAME, paint);
  paintWordmark(g, ROOMATE_AIRLINE_NAME, -width, 0, paint);
  g.restore();
}

/**
 * The fin: its colour, a gold band at the root, and the ring and crown in
 * the middle of its side. The fin's art spans its swept outline's box, so
 * the mark is placed on the fin's own mid-chord at two fifths of its height.
 */
function paintFin(b: Band, frame: AirframeDef, look: RoomateLineLook, lettered: boolean): void {
  const g = b.g;
  const x0 = FIN_U * b.width;
  const w = b.width - x0;
  const top = b.base - b.band;
  g.fillStyle = look.fin;
  g.fillRect(x0, top, w, b.band);
  if (!lettered) {
    g.fillStyle = '#b8bec4';
    g.fillRect(x0, b.base - b.band * 0.2, w, b.band * 0.05);
    return;
  }
  const fin = finShape(frame);
  const zFrom = fin.tipZ - fin.chord * 0.38;
  const zTo = fin.rootZ;
  const height = fin.tipY - fin.rootY;
  /* Canvas x for a z, canvas y for a height above the root. */
  const cx = (z: number): number => x0 + w * ((zTo - z) / (zTo - zFrom));
  const cy = (up: number): number => b.base - b.band * (up / height);
  /* A gold band where the fin meets the body. */
  g.fillStyle = look.finMark;
  g.fillRect(x0, cy(height * 0.07), w, b.band * 0.035);
  /* The mark at two fifths up, on the mid-chord there. */
  const t = 0.44;
  const lead = fin.rootZ + (fin.tipZ - fin.rootZ) * t;
  const chord = fin.chord * (1 - 0.62 * t);
  const z = lead - chord * 0.5;
  const sizeM = Math.min(chord * 0.62, height * 0.34);
  const pxAlong = w / (zTo - zFrom);
  const pxUp = b.band / height;
  g.save();
  g.translate(cx(z), cy(height * t));
  g.scale(pxAlong / pxUp, 1);
  paintRingMark(g, 0, 0, sizeM * pxUp, look.finMark, look.finMarkInner, B.pearl);
  g.restore();
}

/** The whole atlas for one shape: every livery's band. */
export function paintLiveryAtlas(frame: AirframeDef): CanvasTexture {
  const { width, band } = atlasSize(frame);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = band * LIVERIES.length;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = (): void => {
    const g = canvas.getContext('2d');
    if (g === null) return;
    LIVERIES.forEach((livery, k) => {
      const b: Band = { g, width, band, base: canvas.height - k * band };
      const lettered = livery !== 'freight';
      paintBody(b, frame, lookOf(livery), lettered);
      paintFin(b, frame, lookOf(livery), lettered);
    });
    texture.needsUpdate = true;
  };
  paint();
  whenBrandFaceLoads(paint);
  return texture;
}

/** The band an aircraft in this livery reads. */
export function liveryBand(livery: LiveryId): number {
  return Math.max(0, LIVERIES.indexOf(livery));
}
