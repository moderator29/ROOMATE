/**
 * The Deep End's front on the street across from Fairlight Square
 * (`DEEP_END_FRONT`, `docs/SMALL-DETAILS.md` §16 rows 20 to 24): the old
 * public baths, a 1900s civic front turned club. A tall stone screen with a
 * big arched entrance up three steps, arched windows of smoked glass either
 * side, pool-tile pilasters, a band with the baths' name cut in it, and the
 * club's neon wave big across the top with its glow on the wall and on the
 * wet pavement. A canopy lit warm underneath, a red rope on brass posts, two
 * on the door and a queue along the wall while it is open.
 *
 * One merged mesh for the stone and fittings, one for what glows, three
 * painted planes (the band's words, the neon's halo, the pavement's pool)
 * and two real lights. The lot is the generator's own (`DEEP_END_LOT`), so
 * the front follows the building wherever the seed puts it; the stone mass
 * covers the generator's hall, whose awning the kit leaves off.
 */

import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  QuadraticBezierCurve3,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type CanvasTexture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DEEP_END_FRONT, DEEP_END_LOT, FRONTAGE } from '@roomate/content';
import { Parts } from '../../frontage/frontageParts.ts';
import { buildingOnRow } from '../../marketRowLayout.ts';
import { CharacterRig } from '../../../scene/CharacterRig.tsx';
import type { Motion } from '../../../scene/motion.ts';
import {
  HALO,
  ashlarTextures,
  bandTexture,
  haloTexture,
  spillTexture,
  waveY,
} from './frontSigns.ts';

const SNOW = '#eef2f6';
const BAR = '#1b1c20';
const ROOF = '#5d6166';
const LANTERN = '#1d5560';

const F = DEEP_END_FRONT;
const S = F.facade;

/** An arch's outline: straight jambs from `bottom` to `spring`, a half circle over. */
function archPath(path: Path, cx: number, halfWidth: number, bottom: number, spring: number): void {
  path.moveTo(cx - halfWidth, bottom);
  path.lineTo(cx + halfWidth, bottom);
  path.lineTo(cx + halfWidth, spring);
  path.absarc(cx, spring, halfWidth, 0, Math.PI, false);
  path.lineTo(cx - halfWidth, bottom);
}

/** A half ring of stone round an arch, `inner` to `outer`, standing `proud` off the face. */
function archRing(inner: number, outer: number, proud: number): ExtrudeGeometry {
  const ring = new Shape();
  ring.moveTo(outer, 0);
  ring.absarc(0, 0, outer, 0, Math.PI, false);
  ring.lineTo(-inner, 0);
  ring.absarc(0, 0, inner, Math.PI, 0, true);
  ring.lineTo(outer, 0);
  return new ExtrudeGeometry(ring, { depth: proud, bevelEnabled: false, curveSegments: 20 });
}

function shade(hex: string, by: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = (v: number): string =>
    Math.min(255, Math.round(v * by))
      .toString(16)
      .padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

/**
 * The ashlar: the screen (one slab with the entrance and the two windows cut
 * through it) and the mass behind it over the generator's hall. Kept apart
 * from the vertex-coloured parts because it carries texture coordinates in
 * metres, so the courses run true across every face.
 */
function ashlarGeometry(w: number, d: number): BufferGeometry {
  const o = S.outM;
  const h = S.heightM;
  const a = S.arch;
  const win = S.windows;
  const winSpring = win.sillM + win.tallM - win.halfWidthM;
  const face = new Shape();
  face.moveTo(-w / 2, 0);
  face.lineTo(w / 2, 0);
  face.lineTo(w / 2, h);
  face.lineTo(-w / 2, h);
  face.lineTo(-w / 2, 0);
  const door = new Path();
  archPath(door, 0, a.halfWidthM, 0, a.springM);
  face.holes.push(door);
  for (const side of [-1, 1]) {
    const hole = new Path();
    archPath(hole, side * win.offsetM, win.halfWidthM, win.sillM, winSpring);
    face.holes.push(hole);
  }
  const screen = new ExtrudeGeometry(face, { depth: o, bevelEnabled: false, curveSegments: 20 });
  const depth = d + 0.1;
  const mass = new BoxGeometry(w, h, depth);
  /* A box's coordinates run 0 to 1 on every face: stretch them to metres, face by face (+x, -x, +y, -y, +z, -z). */
  const uv = mass.getAttribute('uv');
  const sizes: readonly (readonly [number, number])[] = [
    [depth, h],
    [depth, h],
    [w, depth],
    [w, depth],
    [w, h],
    [w, h],
  ];
  sizes.forEach(([u, v], faceIndex) => {
    for (let i = faceIndex * 4; i < faceIndex * 4 + 4; i += 1)
      uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  });
  mass.translate(0, h / 2, -depth / 2 - 0.02);
  const flat = mass.toNonIndexed();
  mass.dispose();
  const merged = mergeGeometries([screen, flat]);
  screen.dispose();
  flat.dispose();
  return merged;
}

/** The stone screen, the mass behind it and its roof. `w` and `d` are the lot's. */
function stone(p: Parts, w: number, d: number, winter: boolean): void {
  const o = S.outM;
  const h = S.heightM;
  const a = S.arch;
  const win = S.windows;
  const winSpring = win.sillM + win.tallM - win.halfWidthM;
  /* The flat roof on the mass (the mass and the screen are `ashlarGeometry`). */
  p.box(winter ? SNOW : ROOF, [0, h + 0.025, -d / 2], [w - 0.4, 0.05, d - 0.4]);
  /* The entrance's ring of lighter stone, its jambs and the keystone. */
  const ring = 0.4;
  p.put(archRing(a.halfWidthM, a.halfWidthM + ring, 0.08), S.stoneLight, [0, a.springM, o]);
  for (const side of [-1, 1])
    p.box(
      S.stoneLight,
      [side * (a.halfWidthM + ring / 2), a.springM / 2 + 0.25, o + 0.04],
      [ring, a.springM - 0.5, 0.08],
    );
  p.box(S.stoneLight, [0, a.springM + a.halfWidthM + ring - 0.1, o + 0.07], [0.46, 0.66, 0.14]);
  /* A plinth either side of the steps. */
  for (const side of [-1, 1]) {
    const from = a.halfWidthM + ring;
    p.box(
      S.plinth,
      [side * (from + (w / 2 - from) / 2), 0.3, o + 0.04],
      [w / 2 - from + 0.03, 0.6, 0.08],
    );
  }
  /* The windows: a stone surround, a sill, a keystone. */
  for (const side of [-1, 1]) {
    const cx = side * win.offsetM;
    const rim = 0.18;
    p.put(archRing(win.halfWidthM, win.halfWidthM + rim, 0.06), S.stoneLight, [cx, winSpring, o]);
    for (const jamb of [-1, 1])
      p.box(
        S.stoneLight,
        [cx + jamb * (win.halfWidthM + rim / 2), (win.sillM + winSpring) / 2, o + 0.03],
        [rim, winSpring - win.sillM, 0.06],
      );
    p.box(S.stoneLight, [cx, win.sillM - 0.06, o + 0.1], [win.halfWidthM * 2 + 0.5, 0.12, 0.24]);
    if (winter)
      p.box(SNOW, [cx, win.sillM + 0.015, o + 0.11], [win.halfWidthM * 2 + 0.4, 0.03, 0.2]);
    p.box(S.stoneLight, [cx, winSpring + win.halfWidthM + rim - 0.05, o + 0.05], [0.22, 0.3, 0.1]);
  }
  /* Pool-tile pilasters, two shades of glaze in courses, white capitals and bases. */
  const pilasterX = [a.halfWidthM + ring + 0.25, w / 2 - 0.28];
  const top = F.facade.band.yM - F.facade.band.heightM / 2 - 0.22;
  for (const side of [-1, 1])
    for (const px of pilasterX) {
      const x = side * px;
      const course = 0.25;
      const courses = Math.floor((top - 0.62) / course);
      for (let k = 0; k < courses; k += 1)
        p.box(
          k % 2 === 0 ? S.tile : shade(S.tile, 0.86),
          [x, 0.62 + course * (k + 0.5), o + 0.06],
          [0.4, course - 0.012, 0.12],
        );
      p.box(S.tileWhite, [x, 0.55, o + 0.08], [0.5, 0.14, 0.16]);
      p.box(S.tileWhite, [x, top + 0.11, o + 0.09], [0.56, 0.22, 0.18]);
    }
  /* The band with the baths' name (its words are a painted plane), carried round the sides. */
  const band = S.band;
  p.box(S.stoneLight, [0, band.yM, o + 0.06], [w + 0.1, band.heightM, 0.12]);
  for (const edge of [-1, 1])
    p.box(
      shade(S.stone, 0.45),
      [0, band.yM + (edge * band.heightM) / 2, o + 0.125],
      [w + 0.1, 0.035, 0.02],
    );
  for (const side of [-1, 1])
    p.box(S.stoneLight, [side * (w / 2 + 0.03), band.yM, -d / 2 + o / 2], [0.06, 0.3, d + o]);
  /* The cornice: a fascia, a row of dentils, the cornice proper, round three sides. */
  p.box(S.stoneLight, [0, h - 0.55, o + 0.05], [w + 0.2, 0.2, 0.3]);
  for (let x = -w / 2 + 0.15; x <= w / 2 - 0.1; x += 0.3)
    p.box(S.stoneLight, [x, h - 0.37, o + 0.14], [0.14, 0.14, 0.14]);
  p.box(S.stoneLight, [0, h - 0.15, o + 0.05], [w + 0.5, 0.3, 0.5]);
  for (const side of [-1, 1])
    p.box(S.stoneLight, [side * (w / 2 + 0.1), h - 0.15, -d / 2], [0.3, 0.3, d]);
  if (winter) p.box(SNOW, [0, h + 0.02, o + 0.08], [w + 0.4, 0.05, 0.42]);
  /* A raised parapet in the middle with a carved roundel. */
  p.box(S.stone, [0, h + 0.4, o - 0.15], [4.8, 0.8, 0.4]);
  p.box(S.stoneLight, [0, h + 0.86, o - 0.15], [5, 0.12, 0.5]);
  if (winter) p.box(SNOW, [0, h + 0.94, o - 0.15], [4.9, 0.05, 0.44]);
  p.put(new TorusGeometry(0.28, 0.05, 6, 24), S.stoneLight, [0, h + 0.42, o + 0.06]);
  /* The pool hall's glass lantern along the roof, lit from the water under it. */
  const run = d - 3;
  p.box(S.stoneLight, [0, h + 0.2, -d / 2], [3.2, 0.4, run]);
  for (const side of [-1, 1])
    p.put(
      new BoxGeometry(1.75, 0.06, run - 0.2),
      LANTERN,
      [side * 0.75, h + 0.86, -d / 2],
      [0, 0, -side * 0.55],
      true,
    );
  p.box(BAR, [0, h + 1.32, -d / 2], [0.1, 0.08, run - 0.1]);
}

/** The entrance: steps, a landing in the arch, the doors and the lit fanlight over them. */
function entrance(p: Parts): void {
  const o = S.outM;
  const a = S.arch;
  const st = S.steps;
  /* A dark reveal behind the whole opening, so nothing of the hall shows through. */
  p.box(
    S.door,
    [0, (a.springM + a.halfWidthM) / 2, 0.01],
    [a.halfWidthM * 2, a.springM + a.halfWidthM, 0.02],
  );
  /* The steps up, the top one carried into the arch as a landing. */
  for (let k = 0; k < st.count; k += 1) {
    const rise = (k + 1) * st.riseM;
    const tread = (st.count - k) * st.treadM;
    const width = 4.4 - k * 0.2;
    p.box(S.stoneLight, [0, rise / 2, o + tread / 2], [width, rise, tread]);
  }
  const landing = st.count * st.riseM;
  p.box(S.stoneLight, [0, landing / 2, o / 2], [a.halfWidthM * 2, landing, o]);
  /* Two leaves, panelled, with brass plates. */
  const doorTop = a.springM - 0.15;
  const leaf = a.halfWidthM - 0.04;
  for (const side of [-1, 1]) {
    const cx = side * (leaf / 2 + 0.02);
    p.box(S.door, [cx, (landing + doorTop) / 2, 0.06], [leaf, doorTop - landing, 0.06]);
    for (const y of [landing + 0.6, landing + 1.65])
      p.box(shade(S.door, 1.35), [cx, y, 0.1], [leaf - 0.3, 0.8, 0.03]);
    p.box(F.rope.brass, [side * 0.16, landing + 1.1, 0.11], [0.08, 0.5, 0.03]);
  }
  p.box(BAR, [0, doorTop + 0.05, 0.07], [a.halfWidthM * 2, 0.1, 0.08]);
  /* The fanlight: warm glass in the half circle, glazing bars like spokes. */
  p.put(
    new CircleGeometry(a.halfWidthM - 0.04, 24, 0, Math.PI),
    S.fanlight,
    [0, a.springM, 0.035],
    [0, 0, 0],
    true,
  );
  p.box(S.fanlight, [0, a.springM - 0.05, 0.035], [a.halfWidthM * 2 - 0.08, 0.1, 0.01], true);
  for (const deg of [-60, -30, 0, 30, 60]) {
    const t = (deg * Math.PI) / 180;
    const r = a.halfWidthM - 0.04;
    p.put(
      new BoxGeometry(0.04, r, 0.03),
      BAR,
      [(-Math.sin(t) * r) / 2, a.springM + (Math.cos(t) * r) / 2, 0.05],
      [0, 0, t],
    );
  }
  p.put(new TorusGeometry(0.55, 0.025, 4, 16, Math.PI), BAR, [0, a.springM, 0.05]);
}

/** The arched windows: smoked glass with the club's light faint behind it, and glazing bars. */
function windows(p: Parts): void {
  const win = S.windows;
  const spring = win.sillM + win.tallM - win.halfWidthM;
  for (const side of [-1, 1]) {
    const cx = side * win.offsetM;
    const pane = new Shape();
    archPath(pane, cx, win.halfWidthM, win.sillM, spring);
    p.put(new ShapeGeometry(pane, 16), S.glass, [0, 0, 0.2], [0, 0, 0], true);
    p.box(
      BAR,
      [cx, (win.sillM + spring + win.halfWidthM) / 2, 0.22],
      [0.05, spring + win.halfWidthM - win.sillM, 0.03],
    );
    p.box(BAR, [cx, spring, 0.22], [win.halfWidthM * 2, 0.05, 0.03]);
    p.put(new TorusGeometry(win.halfWidthM * 0.55, 0.022, 4, 14, Math.PI), BAR, [cx, spring, 0.22]);
  }
}

/** The canopy over the steps: tie rods to the wall, a warm-lit underside, neon edges and bulbs. */
function canopy(p: Parts, winter: boolean): void {
  const o = S.outM;
  const c = F.canopy;
  p.box(c.colour, [0, c.heightM, o + c.depthM / 2], [c.widthM, 0.18, c.depthM]);
  p.box(
    c.under,
    [0, c.heightM - 0.1, o + c.depthM / 2],
    [c.widthM - 0.12, 0.02, c.depthM - 0.12],
    true,
  );
  p.box(F.neon, [0, c.heightM - 0.04, o + c.depthM], [c.widthM, 0.06, 0.06], true);
  for (const side of [-1, 1]) {
    p.box(
      F.neon,
      [(side * c.widthM) / 2, c.heightM - 0.04, o + c.depthM / 2],
      [0.06, 0.06, c.depthM],
      true,
    );
    const rise = 0.5;
    const run = c.depthM - 0.1;
    const len = Math.hypot(rise, run);
    p.put(
      new BoxGeometry(0.04, 0.04, len),
      BAR,
      [side * (c.widthM / 2 - 0.3), c.heightM + 0.09 + rise / 2, o + run / 2],
      [Math.atan2(rise, run), 0, 0],
    );
  }
  const across = c.bulbs / 2;
  for (let i = 0; i < c.bulbs; i += 1) {
    const row = i % 2;
    const k = Math.floor(i / 2);
    p.put(
      new IcosahedronGeometry(0.06, 1),
      F.neonWarm,
      [
        (k - (across - 1) / 2) * (c.widthM / across),
        c.heightM - 0.16,
        o + 0.45 + row * (c.depthM - 0.8),
      ],
      [0, 0, 0],
      true,
    );
  }
  if (winter)
    p.box(SNOW, [0, c.heightM + 0.11, o + c.depthM / 2], [c.widthM - 0.1, 0.05, c.depthM - 0.15]);
}

/** The neon wave's tubes across the top; its halo and the name are the painted plane. */
function wave(p: Parts): void {
  const v = S.wave;
  /* A dark plate behind the name, so the pink reads against it and not against pale stone. */
  p.box(F.name.plate, [0, F.name.yM, S.outM + 0.05], [5.9, F.name.tallM + 0.34, 0.1]);
  for (const offset of [0, -0.42]) {
    const points: Vector3[] = [];
    for (let i = 0; i <= 48; i += 1) {
      const x = -v.widthM / 2 + (v.widthM * i) / 48;
      points.push(new Vector3(x, waveY(x, offset), S.outM + 0.16));
    }
    const r = offset === 0 ? v.thickM / 3 : v.thickM / 4;
    p.put(
      new TubeGeometry(new CatmullRomCurve3(points), 96, r, 6),
      F.neon,
      [0, 0, 0],
      [0, 0, 0],
      true,
    );
  }
}

/** The blade sign at the corner, high, with a pink rim and the three-steps mark on both faces. */
function blade(p: Parts, w: number, winter: boolean): void {
  const b = F.blade;
  const bx = -w / 2 + 0.55;
  const by = b.heightM + b.tallM / 2;
  const bz = S.outM + b.out + b.widthM / 2;
  p.box(F.canopy.colour, [bx, by, bz], [0.12, b.tallM, b.widthM]);
  for (const y of [by - b.tallM / 3, by + b.tallM / 3])
    p.box(BAR, [bx, y, S.outM + b.out / 2], [0.06, 0.08, b.out]);
  if (winter) p.box(SNOW, [bx, by + b.tallM / 2 + 0.025, bz], [0.1, 0.05, b.widthM - 0.04]);
  for (const face of [-1, 1]) {
    const fx = bx + face * 0.065;
    p.box(F.neonWarm, [fx, by + b.tallM / 2 - 0.05, bz], [0.02, 0.05, b.widthM - 0.06], true);
    p.box(F.neonWarm, [fx, by - b.tallM / 2 + 0.05, bz], [0.02, 0.05, b.widthM - 0.06], true);
    p.box(F.neonWarm, [fx, by, bz - b.widthM / 2 + 0.05], [0.02, b.tallM - 0.06, 0.05], true);
    p.box(F.neonWarm, [fx, by, bz + b.widthM / 2 - 0.05], [0.02, b.tallM - 0.06, 0.05], true);
    for (let s = 0; s < 3; s += 1) {
      p.box(F.neon, [fx, by - 0.5 + s * 0.36, bz - 0.2 + s * 0.16], [0.02, 0.05, 0.34], true);
      p.box(
        F.neon,
        [fx, by - 0.32 + s * 0.36, bz - 0.04 + s * 0.16 - 0.16],
        [0.02, 0.36, 0.05],
        true,
      );
    }
  }
}

/** The rope on brass posts, along the pavement to one side of the steps. */
function rope(p: Parts): void {
  const r = F.rope;
  const posts: Vector3[] = [];
  for (let i = 0; i < r.posts; i += 1) {
    const x = r.fromM + i * r.pitchM;
    posts.push(new Vector3(x, r.heightM, r.outM));
    p.post(r.brass, [x, 0, r.outM], 0.13, 0.04, 12);
    p.post(r.brass, [x, 0.04, r.outM], 0.03, r.heightM - 0.04, 8);
    p.put(new IcosahedronGeometry(0.05, 1), r.brass, [x, r.heightM + 0.03, r.outM]);
  }
  for (let i = 0; i + 1 < posts.length; i += 1) {
    const a = posts[i];
    const z = posts[i + 1];
    if (a === undefined || z === undefined) continue;
    const mid = a.clone().add(z).multiplyScalar(0.5);
    mid.y -= 0.16;
    p.put(
      new TubeGeometry(new QuadraticBezierCurve3(a, mid, z), 10, 0.022, 6),
      r.colour,
      [0, 0, 0],
    );
  }
}

function frontParts(w: number, d: number, winter: boolean): Parts {
  const p = new Parts();
  stone(p, w, d, winter);
  entrance(p);
  windows(p);
  canopy(p, winter);
  wave(p);
  blade(p, w, winter);
  rope(p);
  return p;
}

/** Whether the club is open at this hour of the clock (it runs past midnight). */
function isOpen(hour: number): boolean {
  return hour >= F.openHour || hour < F.closeHour;
}

type FrontPerson = (typeof F.people)[number];

function Person({ person }: { readonly person: FrontPerson }): React.JSX.Element {
  const motion = useMemo<{ current: Motion }>(
    () => ({ current: { x: 0, z: 0, facing: 0, speed: 0, action: null, clip: person.clip } }),
    [person.clip],
  );
  return (
    <group position={[person.x, 0, person.z]} rotation={[0, (person.facingDeg * Math.PI) / 180, 0]}>
      <CharacterRig characterId={person.model} motion={motion} />
    </group>
  );
}

interface Painted {
  readonly band: CanvasTexture | null;
  readonly halo: CanvasTexture | null;
  readonly spill: CanvasTexture | null;
}

export function DeepEndFront({
  winter,
  hour,
  night,
}: {
  readonly winter: boolean;
  readonly hour: number;
  readonly night: number;
}): React.JSX.Element | null {
  const lot = buildingOnRow(DEEP_END_LOT);
  const width = lot === null ? 0 : lot.width + 0.2;
  const depth = lot === null ? 0 : lot.depth;
  const built = useMemo(() => {
    if (lot === null) return null;
    const p = frontParts(width, depth, winter);
    const merge = (list: BufferGeometry[]): BufferGeometry | null =>
      list.length === 0 ? null : mergeGeometries(list);
    return { solid: merge(p.solid), glow: merge(p.glow), ashlar: ashlarGeometry(width, depth) };
  }, [lot, width, depth, winter]);
  const painted = useMemo<Painted>(
    () => ({
      band: bandTexture(S.stoneLight, width - 0.6),
      halo: haloTexture(),
      spill: spillTexture(),
    }),
    [width],
  );
  const solid = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.06 }),
    [],
  );
  const glow = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), []);
  const ashlar = useMemo(() => {
    const textures = ashlarTextures(S.stone);
    return new MeshStandardMaterial({
      color: '#ffffff',
      map: textures?.map ?? null,
      roughnessMap: textures?.rough ?? null,
      roughness: textures === null ? 0.85 : 1,
      metalness: 0,
    });
  }, []);
  useEffect(
    () => () => {
      ashlar.map?.dispose();
      ashlar.roughnessMap?.dispose();
      ashlar.dispose();
    },
    [ashlar],
  );
  useEffect(
    () => () => {
      built?.ashlar.dispose();
      built?.solid?.dispose();
      built?.glow?.dispose();
      solid.dispose();
      glow.dispose();
    },
    [built, solid, glow],
  );
  useEffect(
    () => () => {
      painted.band?.dispose();
      painted.halo?.dispose();
      painted.spill?.dispose();
    },
    [painted],
  );
  if (lot === null || built === null) return null;
  const facing = (lot.facing * Math.PI) / 2;
  const out = { x: Math.sin(facing), z: Math.cos(facing) };
  /* The door on the wall: the entrance drawn back onto the front. */
  const wall = lot.depth / 2;
  const along = (lot.entrance.x - lot.x) * out.z - (lot.entrance.z - lot.z) * out.x;
  const x = lot.x + out.x * wall + out.z * along;
  const z = lot.z + out.z * wall - out.x * along;
  const o = S.outM;
  const band = S.band;
  const L = F.lights;
  const lit = Math.max(0.15, night);
  return (
    <group position={[x, FRONTAGE.surfaceY, z]} rotation={[0, facing, 0]}>
      <mesh geometry={built.ashlar} material={ashlar} castShadow receiveShadow />
      {built.solid === null ? null : (
        <mesh geometry={built.solid} material={solid} castShadow receiveShadow />
      )}
      {built.glow === null ? null : <mesh geometry={built.glow} material={glow} />}
      {painted.band === null ? null : (
        <mesh position={[0, band.yM, o + 0.125]}>
          <planeGeometry args={[width - 0.6, band.heightM - 0.1]} />
          <meshStandardMaterial map={painted.band} roughness={0.85} />
        </mesh>
      )}
      {painted.halo === null ? null : (
        <mesh position={[0, HALO.yM, o + 0.14]}>
          <planeGeometry args={[HALO.widthM, HALO.tallM]} />
          <meshBasicMaterial
            map={painted.halo}
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      {painted.spill === null ? null : (
        <mesh position={[0, 0.03, o + F.spill.depthM / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[F.spill.widthM, F.spill.depthM]} />
          <meshBasicMaterial
            map={painted.spill}
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            opacity={lit}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      )}
      <pointLight
        position={[0, L.warm.yM, o + L.warm.outM]}
        color={L.warm.colour}
        intensity={L.warm.intensity * lit}
        distance={L.warm.distanceM}
        decay={2}
      />
      <pointLight
        position={[0, L.wash.yM, o + L.wash.outM]}
        color={L.wash.colour}
        intensity={L.wash.intensity * lit}
        distance={L.wash.distanceM}
        decay={2}
      />
      {isOpen(hour) ? F.people.map((person) => <Person key={person.id} person={person} />) : null}
    </group>
  );
}
