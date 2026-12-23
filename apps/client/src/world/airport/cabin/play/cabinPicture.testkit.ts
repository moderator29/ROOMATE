/**
 * What a lens in the cabin really has in its picture, worked out without a
 * renderer: the cabin's own geometry (`cabinKit.ts`), everybody aboard as
 * two rounded shapes, and him as his own model sat in his seat, drawn into a
 * small depth picture. For the tests that hold the flight's camera to it.
 */

import { BufferGeometry, SphereGeometry, Vector3 } from 'three';
import {
  AIRLINER_CABIN as C,
  CHARACTERS,
  cabinRowZ,
  cabinSeatX,
  cabinSitForward,
  type CharacterId,
} from '@roomate/content';
import { loadBody } from '../../../../scene/clips/posedBody.testkit.ts';
import { cabinCrowd } from '../cabinCrowd.ts';
import {
  binCases,
  binHinge,
  binLid,
  blind,
  buildCabinKit,
  joinedCabinSlot,
  trolley,
  wallX,
  type CabinSlot,
} from '../cabinKit.ts';
import type { FlightLens } from './flightDirector.ts';

/** What a pixel can be of. */
const KIND = { nothing: 0, wall: 1, seat: 2, person: 3, sky: 4, other: 5, him: 6 } as const;

/** Rows drawn ahead of and behind the lens: past them a seat is a speck. */
const ROWS_ROUND = 7;
/** A seat back nearer the lens than this is a wall of cloth; further off it is the cabin. */
const SEAT_CLOSE_M = 1.5;
/** The picture is this many pixels along its longer side. */
const LONG_PX = 120;

interface Piece {
  readonly kind: number;
  /** The triangles, nine numbers each. */
  readonly tris: Float32Array;
}

function trisOf(geometry: BufferGeometry, dz = 0, dx = 0, dy = 0): Float32Array {
  const position = geometry.getAttribute('position');
  const { index } = geometry;
  const count = index === null ? position.count : index.count;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const v = index === null ? i : index.getX(i);
    out[i * 3] = position.getX(v) + dx;
    out[i * 3 + 1] = position.getY(v) + dy;
    out[i * 3 + 2] = position.getZ(v) + dz;
  }
  return out;
}

const PLAIN: ReadonlySet<CabinSlot> = new Set(['shell']);
const GLASS: ReadonlySet<CabinSlot> = new Set(['sky']);
const ALIVE: ReadonlySet<CabinSlot> = new Set(['screen', 'lit', 'exit', 'brand', 'placard', 'carpet']);

function kindOf(slot: CabinSlot, inRow: boolean): number {
  if (GLASS.has(slot)) return KIND.sky;
  if (ALIVE.has(slot)) return KIND.other;
  return PLAIN.has(slot) || !inRow ? KIND.wall : KIND.seat;
}

/** A row's own pieces, and what is built once. */
function cabinPieces(): { readonly rows: readonly Piece[][]; readonly shell: readonly Piece[] } {
  const kit = buildCabinKit();
  const drawn: readonly CabinSlot[] = [
    'cloth', 'cover', 'brand', 'plastic', 'shell', 'metal', 'dark', 'carpet', 'screen', 'sky', 'lit', 'placard', 'exit',
  ];
  const rows: Piece[][] = Array.from({ length: C.rows }, () => []);
  for (const { row, rows: at } of kit.classes)
    for (const slot of drawn) {
      const geometry = joinedCabinSlot(row, slot);
      if (geometry === null) continue;
      for (const r of at) rows[r]?.push({ kind: kindOf(slot, true), tris: trisOf(geometry, -r * C.pitch) });
    }
  const shell: Piece[] = [];
  for (const slot of drawn) {
    const geometry = joinedCabinSlot(kit.shell, slot);
    if (geometry !== null) shell.push({ kind: kindOf(slot, false), tris: trisOf(geometry) });
  }
  const lid = binLid();
  for (let r = 0; r < C.rows; r += 1)
    for (const side of [1, -1] as const) {
      const open = (C.openBins as readonly number[]).includes(r) && (side === 1 || r === C.stuckBin);
      if (open) rows[r]?.push({ kind: KIND.wall, tris: trisOf(binCases(side, r, r === C.stuckBin)) });
      const turned = lid.clone();
      turned.rotateZ(open ? -1.25 : 0);
      if (side === -1) turned.rotateY(Math.PI);
      const [x, y, z] = binHinge(side, r);
      rows[r]?.push({ kind: KIND.wall, tris: trisOf(turned, z, x, y) });
      const share = C.blindPattern[(r * 3 + (side === 1 ? 0 : 5)) % C.blindPattern.length] ?? 0;
      const down = blind(side, r, share);
      if (down !== null) rows[r]?.push({ kind: KIND.wall, tris: trisOf(down) });
    }
  return { rows, shell };
}

/** Somebody sat down, as a head and a trunk (measured off the cast, `seatFit.test.ts`). */
const HEAD = { y: 0.86, up: 0.2, behind: 0.02, deep: 0.25 } as const;
const TRUNK = { y: 0.4, up: 0.34, across: 0.27, ahead: 0.05, deep: 0.27 } as const;
function sitter(x: number, z: number, head: number): Float32Array {
  const ball = new SphereGeometry(1, 10, 8);
  const top = ball.clone().scale(head * 0.9, HEAD.up, HEAD.deep).translate(x, HEAD.y, z - HEAD.behind);
  const body = ball.scale(TRUNK.across, TRUNK.up, TRUNK.deep).translate(x, TRUNK.y, z + TRUNK.ahead);
  const a = trisOf(top);
  const b = trisOf(body);
  const out = new Float32Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

export interface CabinPicture {
  /** How much of his face is in the picture and uncovered; 1 is all that is seen of it from straight ahead. */
  readonly face: number;
  /** The most of one window's pane on his side that is in the picture and uncovered. */
  readonly window: number;
  /** The shares of the picture that are his, a window's sky, other people. */
  readonly him: number;
  readonly sky: number;
  readonly people: number;
  /** The share that is bare wall, ceiling or bin, or a seat standing before him. */
  readonly plain: number;
  /** What covers most of his face where something does. */
  readonly behind: 'nothing' | 'frame' | 'seat' | 'wall' | 'person' | 'turned away';
}

export interface Cabin {
  /** What `lens` sees at this seat, `aspect` wide over high; he looks `turned` degrees to his left, and the trolley may be out. */
  picture(
    lens: FlightLens,
    row: number,
    seat: number,
    aspect: number,
    turned?: number,
    service?: boolean,
    alone?: boolean,
  ): CabinPicture;
}

/** The cabin with `who` in the seat asked for. */
export async function loadCabin(who: CharacterId = 'boss'): Promise<Cabin> {
  const model = CHARACTERS.find((c) => c.id === who)?.model;
  if (model === null || model === undefined) throw new Error(`${who} has no model`);
  const body = await loadBody(model);
  const posed = body.pose('seated', 0);
  const neck = posed.joint('mixamorigHead')?.elements ?? [];
  const [neckY, neckZ] = [neck[13] ?? 0.6, neck[14] ?? 0];
  const { rows, shell } = cabinPieces();
  const ahead = cabinSitForward(who);
  const serving = cabinRowZ(C.trolleyRow) + 0.3 + C.crew.aheadOfTrolley;
  const cart: readonly Piece[] = [
    { kind: KIND.other, tris: trisOf(trolley(C.trolleyRow)) },
    { kind: KIND.person, tris: trisOf(new SphereGeometry(1, 12, 10).scale(0.3, 0.5, 0.26).translate(0, 0.45, serving)) },
    { kind: KIND.person, tris: trisOf(new SphereGeometry(1, 12, 10).scale(0.38, 0.24, 0.3).translate(0, 1.08, serving)) },
  ];
  const crowds = new Map<string, Piece[][]>();

  const peopleAt = (row: number, seat: number): Piece[][] => {
    const key = `${String(row)}:${String(seat)}`;
    const known = crowds.get(key);
    if (known !== undefined) return known;
    const out: Piece[][] = Array.from({ length: C.rows }, () => []);
    for (const { x, z } of cabinCrowd({ row, seat }).people) {
      const r = Math.round((C.firstRowZ - z) / C.pitch + 0.35);
      out[Math.min(C.rows - 1, Math.max(0, r))]?.push({ kind: KIND.person, tris: sitter(x, z, 0.33) });
    }
    for (const [r, s] of C.passengers) {
      if (r === row && s < 3 === seat < 3) continue;
      out[r]?.push({ kind: KIND.person, tris: sitter(cabinSeatX(s), cabinRowZ(r) + 0.34, 0.33) });
    }
    crowds.set(key, out);
    return out;
  };

  /** Him in the seat, and the points of his face with the way each one looks. */
  const himAt = (row: number, seat: number, turned: number): { tris: Float32Array; face: { at: Vector3; out: Vector3 }[] } => {
    const angle = (turned * Math.PI) / 180;
    const place = (v: Vector3): Vector3 => {
      const share = Math.min(1, Math.max(0, (v.y - neckY + 0.02) / 0.08));
      const [s, c] = [Math.sin(angle * share), Math.cos(angle * share)];
      const z = v.z - neckZ;
      return new Vector3(
        cabinSeatX(seat) + v.x * c + z * s,
        v.y,
        cabinRowZ(row) + ahead + neckZ + z * c - v.x * s,
      );
    };
    const points = posed.points.map(place);
    const tris = new Float32Array(body.triangles.length * 3);
    const face: { at: Vector3; out: Vector3 }[] = [];
    for (let i = 0; i + 2 < body.triangles.length; i += 3) {
      const ids = [body.triangles[i] ?? 0, body.triangles[i + 1] ?? 0, body.triangles[i + 2] ?? 0];
      const [a, b, c] = ids.map((id) => points[id] ?? new Vector3()) as [Vector3, Vector3, Vector3];
      tris.set([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], i * 3);
      const raw = posed.points[ids[0] ?? 0];
      if (raw === undefined || raw.y < neckY + 0.06 || raw.z < neckZ + 0.12) continue;
      const out = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
      if (out.lengthSq() < 1e-10) continue;
      face.push({ at: a.clone().add(b).add(c).divideScalar(3), out: out.normalize() });
    }
    return { tris, face };
  };
  const seated = new Map<string, ReturnType<typeof himAt>>();

  /* What of his face can be seen at once at all, from straight ahead. */
  let full = 1;
  const cabin: Cabin = {
    picture(lens, row, seat, aspect, turned = 0, service = false, alone = false) {
      const w = aspect >= 1 ? LONG_PX : Math.round(LONG_PX * aspect);
      const h = aspect >= 1 ? Math.round(LONG_PX / aspect) : LONG_PX;
      const depth = new Float32Array(w * h).fill(Infinity);
      const kind = new Uint8Array(w * h);
      const eye = new Vector3(...lens.eye);
      const look = new Vector3(...lens.at).sub(eye).normalize();
      const right = new Vector3().crossVectors(look, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(right, look);
      const f = 1 / Math.tan((lens.fov * Math.PI) / 360);
      const sx = (f / aspect) * (w / 2);
      const sy = f * (h / 2);
      const NEAR = 0.05;
      const p = new Float64Array(9);
      const draw = ({ tris, kind: k }: Piece): void => {
        for (let i = 0; i < tris.length; i += 9) {
          let before = 0;
          for (let v = 0; v < 3; v += 1) {
            const x = (tris[i + v * 3] ?? 0) - eye.x;
            const y = (tris[i + v * 3 + 1] ?? 0) - eye.y;
            const z = (tris[i + v * 3 + 2] ?? 0) - eye.z;
            const d = x * look.x + y * look.y + z * look.z;
            if (d < NEAR) before += 1;
            p[v * 3] = x * right.x + y * right.y + z * right.z;
            p[v * 3 + 1] = x * up.x + y * up.y + z * up.z;
            p[v * 3 + 2] = d;
          }
          if (before === 3) continue;
          fill(p, before, k);
        }
      };
      /** One triangle, cut at the near plane where it has to be. */
      const cut = new Float64Array(12);
      const fill = (t: Float64Array, before: number, k: number): void => {
        if (before === 0) {
          flat(t[0]!, t[1]!, t[2]!, t[3]!, t[4]!, t[5]!, t[6]!, t[7]!, t[8]!, k);
          return;
        }
        let n = 0;
        for (let v = 0; v < 3; v += 1) {
          const a = v * 3;
          const b = ((v + 1) % 3) * 3;
          const [da, db] = [t[a + 2]!, t[b + 2]!];
          if (da >= NEAR) {
            cut[n * 3] = t[a]!;
            cut[n * 3 + 1] = t[a + 1]!;
            cut[n * 3 + 2] = da;
            n += 1;
          }
          if (da >= NEAR !== db >= NEAR) {
            const u = (NEAR - da) / (db - da);
            cut[n * 3] = t[a]! + (t[b]! - t[a]!) * u;
            cut[n * 3 + 1] = t[a + 1]! + (t[b + 1]! - t[a + 1]!) * u;
            cut[n * 3 + 2] = NEAR;
            n += 1;
          }
        }
        for (let v = 1; v + 1 < n; v += 1)
          flat(cut[0]!, cut[1]!, cut[2]!, cut[v * 3]!, cut[v * 3 + 1]!, cut[v * 3 + 2]!, cut[v * 3 + 3]!, cut[v * 3 + 4]!, cut[v * 3 + 5]!, k);
      };
      const flat = (ax: number, ay: number, ad: number, bx: number, by: number, bd: number, cx: number, cy: number, cd: number, k: number): void => {
        const x0 = w / 2 + (ax / ad) * sx, y0 = h / 2 - (ay / ad) * sy;
        const x1 = w / 2 + (bx / bd) * sx, y1 = h / 2 - (by / bd) * sy;
        const x2 = w / 2 + (cx / cd) * sx, y2 = h / 2 - (cy / cd) * sy;
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (Math.abs(area) < 1e-9) return;
        const loX = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5)), hiX = Math.min(w - 1, Math.floor(Math.max(x0, x1, x2) - 0.5));
        const loY = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)), hiY = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
        for (let y = loY; y <= hiY; y += 1)
          for (let x = loX; x <= hiX; x += 1) {
            const px = x + 0.5, py = y + 0.5;
            const u = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area;
            const v = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area;
            const q = 1 - u - v;
            if (u < 0 || v < 0 || q < 0) continue;
            const d = 1 / (u / ad + v / bd + q / cd);
            const i = y * w + x;
            if (d < depth[i]!) {
              depth[i] = d;
              kind[i] = k;
            }
          }
      };
      if (!alone) for (const piece of shell) draw(piece);
      const near = Math.round((C.firstRowZ - lens.eye[2]) / C.pitch);
      const crowd = peopleAt(row, seat);
      if (!alone) for (let r = Math.max(0, near - ROWS_ROUND); r <= Math.min(C.rows - 1, near + ROWS_ROUND); r += 1) {
        for (const piece of rows[r] ?? []) draw(piece);
        for (const piece of crowd[r] ?? []) draw(piece);
      }
      if (service) for (const piece of cart) draw(piece);
      const key = `${String(row)}:${String(seat)}:${String(turned)}`;
      const him = seated.get(key) ?? himAt(row, seat, turned);
      seated.set(key, him);
      draw({ kind: KIND.him, tris: him.tris });
      const middle = new Vector3(cabinSeatX(seat), 0.9, cabinRowZ(row) + ahead);
      const away = middle.sub(eye).dot(look);
      const count = [0, 0, 0, 0, 0, 0, 0];
      let plain = 0;
      for (let i = 0; i < kind.length; i += 1) {
        const k = kind[i]!;
        count[k] = (count[k] ?? 0) + 1;
        if (k === KIND.wall || (k === KIND.seat && depth[i]! < SEAT_CLOSE_M && (away <= 0 || depth[i]! < away - 0.2))) plain += 1;
      }
      let seen = 0;
      const covered = new Map<CabinPicture['behind'], number>();
      const note = (what: CabinPicture['behind']): void => {
        covered.set(what, (covered.get(what) ?? 0) + 1);
      };
      for (const { at, out } of him.face) {
        const v = at.clone().sub(eye);
        const d = v.dot(look);
        if (v.dot(out) >= 0) {
          note('turned away');
          continue;
        }
        const x = Math.floor(w / 2 + (v.dot(right) / d) * sx);
        const y = Math.floor(h / 2 - (v.dot(up) / d) * sy);
        if (d < NEAR || x < 0 || y < 0 || x >= w || y >= h) {
          note('frame');
          continue;
        }
        const i = y * w + x;
        if (depth[i]! >= d - 0.04) seen += 1;
        else note(kind[i] === KIND.seat ? 'seat' : kind[i] === KIND.person ? 'person' : kind[i] === KIND.him ? 'turned away' : 'wall');
      }
      /* One window whole, not slivers of several. */
      let window = 0;
      const side = seat < 3 ? 1 : -1;
      for (const r of [row - 1, row, row + 1]) {
        let open = 0;
        for (let u = 0; u < 5; u += 1)
          for (let q = 0; q < 5; q += 1) {
            const v = new Vector3(
              side * (wallX(C.windowY) - 0.062),
              C.windowY + (u / 4 - 0.5) * C.windowSize[1] * 0.9,
              cabinRowZ(r) + 0.3 + (q / 4 - 0.5) * C.windowSize[0] * 0.9,
            ).sub(eye);
            const d = v.dot(look);
            const x = Math.floor(w / 2 + (v.dot(right) / d) * sx);
            const y = Math.floor(h / 2 - (v.dot(up) / d) * sy);
            if (d > NEAR && x >= 0 && y >= 0 && x < w && y < h && kind[y * w + x] === KIND.sky)
              open += 1;
          }
        window = Math.max(window, open / 25);
      }
      const all = w * h;
      const most = [...covered].sort((a, b) => b[1] - a[1])[0];
      return {
        face: seen / Math.max(1, him.face.length) / full,
        window,
        him: (count[KIND.him] ?? 0) / all,
        sky: (count[KIND.sky] ?? 0) / all,
        people: (count[KIND.person] ?? 0) / all,
        plain: plain / all,
        behind: most?.[0] ?? 'nothing',
      };
    },
  };
  const front = cabinRowZ(0) + ahead;
  const [headX, headY] = [cabinSeatX(3), neckY + 0.2];
  full = cabin.picture(
    { eye: [headX, headY, front + 1.6], at: [headX, headY, front], fov: 30 },
    0, 3, 1, 0, false, true,
  ).face;
  return cabin;
}
