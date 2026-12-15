/**
 * The paint on every aircraft of one shape, as one texture: a band per
 * livery, stacked in `LIVERIES` order, so a whole fleet of that shape draws
 * in one call and each aircraft picks its band (`aircraftMaterials.ts`).
 *
 * Each band is the fuselage unrolled, nose on the left, from the crown round
 * the left side, the belly and the right side back to the crown; the
 * windows, doors, cockpit glazing, cheatlines and the carrier's own name sit
 * where they belong on the body. The last fifth is the fin, seen from the
 * side. Carriers are the game's own (`docs/design/AIRPORT.md` §6): Bandit
 * Air in purple and gold with a white raccoon mask on the tail, Hopscotch in
 * cream with coral dots, Lumen in navy with a pale blue line, and freighters
 * in plain white with no lettering.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import {
  AIRPORT_COLOURS,
  CARRIERS,
  LIVERIES,
  type AirframeDef,
  type LiveryId,
} from '@roomate/content';
import { createRng, nextRandom, type RngState } from '@roomate/sim';
import { FIN_U } from './airframeGeometry.ts';

const C = AIRPORT_COLOURS;

interface LiveryLook {
  readonly top: string;
  readonly belly: string;
  /** The belly's half-width round the body, as a share of a full turn. */
  readonly bellyWidth: number;
  readonly line: string | null;
  readonly fin: string;
  readonly nacelle: string;
  readonly name: string | null;
  readonly nameColour: string;
}

const LOOKS: Readonly<Record<LiveryId, LiveryLook>> = {
  bandit: {
    top: '#f3f2ee',
    belly: C.bandit,
    bellyWidth: 0.15,
    line: C.banditGold,
    fin: C.bandit,
    nacelle: C.bandit,
    name: CARRIERS.find((c) => c.id === 'bandit')?.name ?? null,
    nameColour: C.bandit,
  },
  hopscotch: {
    top: C.hopscotch,
    belly: '#e9ddc6',
    bellyWidth: 0.13,
    line: null,
    fin: C.hopscotchCoral,
    nacelle: C.hopscotchCoral,
    name: CARRIERS.find((c) => c.id === 'hopscotch')?.name ?? null,
    nameColour: C.hopscotchCoral,
  },
  lumen: {
    top: '#f1f3f4',
    belly: C.lumen,
    bellyWidth: 0.19,
    line: C.lumenLine,
    fin: C.lumen,
    nacelle: C.lumen,
    name: CARRIERS.find((c) => c.id === 'lumen')?.name ?? null,
    nameColour: C.lumen,
  },
  freight: {
    top: '#eef0f1',
    belly: '#c4c9ce',
    bellyWidth: 0.11,
    line: null,
    fin: '#e6e9eb',
    nacelle: '#c8ccd0',
    name: null,
    nameColour: '#000000',
  },
};

/** Canvas pixels along the length, and per band round the body. */
function atlasSize(frame: AirframeDef): { width: number; band: number } {
  return { width: frame.id === 'jet' ? 2048 : 1024, band: 256 };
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

/** Where on the band the left and right sides are: θ from the crown, as v. */
const LEFT = 0.25;
const RIGHT = 0.75;

function paintBody(
  b: Band,
  frame: AirframeDef,
  look: LiveryLook,
  rng: RngState,
  livery: LiveryId,
): void {
  const g = b.g;
  rectSV(b, 0, 1, 0, 1, look.top);

  /* The belly and its cheatline. */
  rectSV(b, 0, 1, 0.5 - look.bellyWidth, 0.5 + look.bellyWidth, look.belly);
  if (look.line !== null) {
    const thin = 0.012;
    rectSV(b, 0.02, 1, 0.5 - look.bellyWidth - thin * 2.2, 0.5 - look.bellyWidth - thin, look.line);
    rectSV(b, 0.02, 1, 0.5 + look.bellyWidth + thin, 0.5 + look.bellyWidth + thin * 2.2, look.line);
  }

  /* Coral dots along the back half, Hopscotch's own. */
  if (livery === 'hopscotch') {
    let state = rng;
    for (let i = 0; i < 70; i += 1) {
      const a = nextRandom(state);
      const c = nextRandom(a.state);
      const d = nextRandom(c.state);
      state = d.state;
      const s = 0.45 + a.value * 0.5;
      const v = 0.05 + c.value * 0.9;
      if (Math.abs(v - LEFT) < 0.05 || Math.abs(v - RIGHT) < 0.05) continue;
      const size = 0.25 + d.value * 0.55 * (s - 0.4);
      pane(b, frame, s, v, size, size, C.hopscotchCoral);
    }
  }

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
        pane(b, frame, s, side - 0.035 * (side === LEFT ? 1 : -1), 0.24, 0.34, '#222a33');
      }
    }
  }

  /* The carrier's name over the windows, reading forward on both sides. */
  if (look.name !== null) {
    const tall = (0.95 / (2 * Math.PI * frame.radius)) * b.band;
    const at = xOf(b, frame.windows ? 0.22 : 0.3);
    g.fillStyle = look.nameColour;
    g.font = `800 ${Math.round(tall)}px system-ui, sans-serif`;
    g.textBaseline = 'middle';
    /* The left side runs crown-to-belly downward on the canvas, so the name is
       mirrored top to bottom there; the right side runs tail-to-nose. */
    g.save();
    g.translate(at, yOf(b, LEFT - 0.1));
    g.scale(1, -1);
    g.fillText(look.name, 0, 0);
    g.restore();
    g.save();
    g.translate(at + g.measureText(look.name).width, yOf(b, RIGHT + 0.1));
    g.scale(-1, 1);
    g.fillText(look.name, 0, 0);
    g.restore();
  }

  /* The last sliver of the tail cone, in the nacelle colour: what the engines and winglets read. */
  rectSV(b, 0.988, 1, 0, 1, look.nacelle);
}

function paintFin(b: Band, look: LiveryLook, livery: LiveryId, rng: RngState): void {
  const g = b.g;
  const x0 = FIN_U * b.width;
  const w = b.width - x0;
  const top = b.base - b.band;
  g.fillStyle = look.fin;
  g.fillRect(x0, top, w, b.band);
  if (livery === 'bandit') {
    /* A gold sweep at the root and a white raccoon mask: a band with two eye patches. */
    g.fillStyle = C.banditGold;
    g.fillRect(x0, b.base - b.band * 0.12, w, b.band * 0.05);
    const cx = x0 + w * 0.55;
    const cy = top + b.band * 0.42;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(cx, cy, w * 0.3, b.band * 0.12, -0.15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#20152f';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(
        cx + side * w * 0.13,
        cy + b.band * 0.01,
        w * 0.09,
        b.band * 0.065,
        side * 0.35,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  } else if (livery === 'hopscotch') {
    let state = rng;
    g.fillStyle = C.hopscotch;
    for (let i = 0; i < 14; i += 1) {
      const a = nextRandom(state);
      const c = nextRandom(a.state);
      state = c.state;
      g.beginPath();
      g.arc(
        x0 + w * (0.25 + a.value * 0.6),
        top + b.band * (0.15 + c.value * 0.7),
        w * (0.04 + 0.05 * c.value),
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  } else if (livery === 'lumen') {
    g.strokeStyle = C.lumenLine;
    g.lineWidth = b.band * 0.04;
    g.beginPath();
    g.moveTo(x0 + w * 0.1, b.base - b.band * 0.15);
    g.quadraticCurveTo(x0 + w * 0.45, top + b.band * 0.35, x0 + w, top + b.band * 0.12);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x0 + w * 0.68, top + b.band * 0.42, w * 0.07, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = '#b8bec4';
    g.fillRect(x0, b.base - b.band * 0.2, w, b.band * 0.05);
  }
}

/** The whole atlas for one shape: every livery's band. */
export function paintLiveryAtlas(frame: AirframeDef): CanvasTexture {
  const { width, band } = atlasSize(frame);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = band * LIVERIES.length;
  const g = canvas.getContext('2d');
  if (g !== null) {
    LIVERIES.forEach((livery, k) => {
      const b: Band = { g, width, band, base: canvas.height - k * band };
      const rng = createRng(0x51a7 + k * 977);
      paintBody(b, frame, LOOKS[livery], rng, livery);
      paintFin(b, LOOKS[livery], livery, rng);
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The band an aircraft in this livery reads. */
export function liveryBand(livery: LiveryId): number {
  return Math.max(0, LIVERIES.indexOf(livery));
}
