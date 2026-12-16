/**
 * The seafront tram: two cars on the single line, running to the timetable.
 *
 * Matching refs 02 and 16: a rounded two-tone body (sea-green skirt and
 * roof, a cream window band, a brass line between), a row of tall side
 * windows with cream pillars between, sliding doors with windows in them, a
 * three-pane windscreen over two round headlamps, a destination blind, the
 * equipment boxes and a diamond pantograph on the roof pressed up to the
 * contact wire, bogies and wheels under a short skirt, and a lit interior of
 * long bench seats that shows through the glass.
 *
 * The body is one extruded profile with rounded ends; its paint is laid by
 * height in the shader, so the colour breaks are crisp lines at any
 * distance and cost no extra geometry. Where it is and what its doors are
 * doing come from the sim (`coastTramPose`), the same clock the crossing
 * and the boards read, so the tram that stops is the one the board shows.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MergeLocal } from './MergeLocal.tsx';
import {
  BackSide,
  BoxGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  type Group,
  type Material,
  MeshStandardMaterial,
  Shape,
  type BufferGeometry,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COAST_COPY, COAST_LAYOUT, COAST_TRAM, COAST_TRAM_LIVERY } from '@roomate/content';
import { coastTramPose, type CoastTramPose } from '@roomate/sim';
import { blindTexture, fleetNumberTexture } from './coastSigns.ts';

const T = COAST_TRAM;
const LV = COAST_TRAM_LIVERY;
const HALF_W = T.carWidth / 2;
const BEVEL = 0.1;
const SKIRT = 0.42;
const ROOF_TOP = T.height;
const WIN_LOW = 1.72;
const WIN_HIGH = 2.78;
const CONTACT = COAST_LAYOUT.catenary.contactY;
/** Where the side wall starts to turn into the roof, and how far in the turn ends. */
const EAVE = 2.86;
const EAVE_IN = 0.3;
/** Rubber round the glass and the doorways: its width and how proud of the side it stands. */
const SEAL = 0.045;
const SEAL_PROUD = 0.022;

/** The body's cross-section: straight sides, a slight tumblehome, an arched roof. */
function profile(): Shape {
  const w = HALF_W - BEVEL;
  const s = new Shape();
  s.moveTo(-w, SKIRT);
  s.lineTo(w, SKIRT);
  /* A generous radius at the eaves, so the roof reads rounded from the platform. */
  s.lineTo(w, EAVE);
  s.quadraticCurveTo(w, LV.roofFrom + 0.12, w - EAVE_IN, LV.roofFrom + 0.2);
  s.quadraticCurveTo(w * 0.45, ROOF_TOP - BEVEL, 0, ROOF_TOP - BEVEL);
  s.quadraticCurveTo(-w * 0.45, ROOF_TOP - BEVEL, -w + EAVE_IN, LV.roofFrom + 0.2);
  s.quadraticCurveTo(-w, LV.roofFrom + 0.12, -w, EAVE);
  s.lineTo(-w, SKIRT);
  return s;
}

/** One car's body along x, centred on its middle, rail head at y = 0. */
function bodyGeometry(): BufferGeometry {
  const depth = T.carLength - 2 * 0.42;
  const g = new ExtrudeGeometry(profile(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.42,
    bevelSize: BEVEL,
    bevelSegments: 5,
    curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** The paint, by height: skirt, brass line, cream band, roof. */
function liveryMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.32, metalness: 0.08 });
  const lower = { value: new Color(LV.lower) };
  const band = { value: new Color(LV.band) };
  const roof = { value: new Color(LV.roof) };
  const line = { value: new Color(LV.line) };
  m.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, {
      uLower: lower,
      uBand: band,
      uRoof: roof,
      uLine: line,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLiveryY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLiveryY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying float vLiveryY;
         uniform vec3 uLower; uniform vec3 uBand; uniform vec3 uRoof; uniform vec3 uLine;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         {
           vec3 paint = vLiveryY < ${LV.bandFrom.toFixed(3)} ? uLower : uBand;
           if (vLiveryY >= ${LV.roofFrom.toFixed(3)}) paint = uRoof;
           float lineMid = ${(LV.bandFrom + 0.04).toFixed(3)};
           if (abs(vLiveryY - lineMid) < 0.025) paint = uLine;
           diffuseColor.rgb *= paint;
         }`,
      );
  };
  m.customProgramCacheKey = () => 'coast-tram-livery';
  return m;
}

interface CarParts {
  readonly body: BufferGeometry;
  readonly glass: BufferGeometry;
  readonly dark: BufferGeometry;
  readonly metal: BufferGeometry;
  /** The window and door seals. */
  readonly rubber: BufferGeometry;
  /** The livery's brass mouldings: the waist strip and the cantrail over the windows. */
  readonly trim: BufferGeometry;
  readonly roofKit: BufferGeometry;
  readonly interior: BufferGeometry;
  readonly seats: BufferGeometry;
  readonly lamps: BufferGeometry;
  readonly tails: BufferGeometry;
  readonly doorLeaf: BufferGeometry;
  readonly doorSeal: BufferGeometry;
  readonly doorGlass: BufferGeometry;
}

function box(w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  for (const p of parts) p.dispose();
  return merged;
}

function doorSpans(): [number, number][] {
  return T.doorX.map((x) => [x - T.doorWidth / 2 - 0.08, x + T.doorWidth / 2 + 0.08]);
}

function carParts(pantograph: boolean): CarParts {
  const L = T.carLength;
  const end = L / 2;
  const glass: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const roofKit: BufferGeometry[] = [];
  const seats: BufferGeometry[] = [];
  const lamps: BufferGeometry[] = [];
  const tails: BufferGeometry[] = [];
  const rubber: BufferGeometry[] = [];
  const trim: BufferGeometry[] = [];
  const doors = doorSpans();
  /** A rectangle of seal, centred at (x, y) on one side, `w` by `h` inside. */
  const seal = (x: number, y: number, w: number, h: number, side: number, top = true): void => {
    const z = side * (HALF_W + SEAL_PROUD / 2);
    for (const e of [-1, 1])
      rubber.push(box(SEAL, h + SEAL, SEAL_PROUD, x + e * (w / 2 + SEAL / 2), y, z));
    rubber.push(box(w + 2 * SEAL, SEAL, SEAL_PROUD, x, y + h / 2 + SEAL / 2, z));
    if (top) rubber.push(box(w + 2 * SEAL, SEAL, SEAL_PROUD, x, y - h / 2 - SEAL / 2, z));
  };

  /* Side windows: tall panes between cream pillars, skipping the doors. */
  const paneW = 0.86;
  const pitch = 1.04;
  for (const side of [-1, 1]) {
    for (let x = -end + 1.3; x <= end - 1.3; x += pitch) {
      if (doors.some(([a, b]) => x + paneW / 2 > a && x - paneW / 2 < b)) continue;
      glass.push(
        box(paneW, WIN_HIGH - WIN_LOW, 0.03, x, (WIN_LOW + WIN_HIGH) / 2, side * (HALF_W + 0.006)),
      );
      seal(x, (WIN_LOW + WIN_HIGH) / 2, paneW, WIN_HIGH - WIN_LOW, side);
    }
    /* Each doorway framed in rubber, open at the floor. */
    for (const dx of T.doorX) {
      const h = T.doorHeight;
      seal(dx, T.floor + h / 2, T.doorWidth, h, side, false);
    }
    /* The brass waist strip, broken at the doorways, and the cantrail over the glass. */
    const z = side * (HALF_W + 0.03);
    const waistY = LV.bandFrom + 0.04;
    let from = -end + 0.5;
    for (const [a, b] of [...doors, [end - 0.5, end - 0.5] as [number, number]]) {
      if (a - SEAL > from)
        trim.push(box(a - SEAL - from, 0.06, 0.04, (from + a - SEAL) / 2, waistY, z));
      from = b + SEAL;
    }
    trim.push(box(L - 1.0, 0.05, 0.035, 0, Math.max(WIN_HIGH, T.floor + T.doorHeight) + 0.12, z));
  }
  /* The ends: a three-pane windscreen, lamps, blind box, coupler and skirt. */
  for (const e of [-1, 1]) {
    const face = e * (end + 0.003);
    for (const z of [-0.74, 0, 0.74]) {
      glass.push(box(0.03, 1.02, z === 0 ? 0.7 : 0.62, face, 2.22, z));
    }
    dark.push(box(0.05, 0.26, 1.06, face, 2.93, 0));
    for (const z of [-0.72, 0.72]) {
      lamps.push(
        new CylinderGeometry(0.13, 0.13, 0.08, 18)
          .rotateZ(Math.PI / 2)
          .translate(e * (end + 0.02), 1.3, z),
      );
      metal.push(
        new CylinderGeometry(0.17, 0.17, 0.05, 18)
          .rotateZ(Math.PI / 2)
          .translate(e * (end + 0.005), 1.3, z),
      );
      tails.push(box(0.04, 0.09, 0.16, e * (end + 0.01), 1.05, z * 1.25));
    }
    dark.push(box(0.5, 0.18, 0.3, e * (end + 0.2), 0.62, 0));
    dark.push(box(0.25, 0.32, T.carWidth - 0.3, e * (end - 0.1), 0.3, 0));
  }
  /* Under the floor: two bogies, four wheels each, and the equipment boxes between. */
  for (const bx of [-end + 2.4, end - 2.4]) {
    dark.push(box(2.5, 0.42, 1.9, bx, 0.5, 0));
    for (const wx of [-0.9, 0.9]) {
      for (const side of [-1, 1]) {
        dark.push(
          new CylinderGeometry(0.33, 0.33, 0.1, 16)
            .rotateX(Math.PI / 2)
            .translate(bx + wx, 0.33, side * (COAST_LAYOUT.gauge / 2)),
        );
      }
    }
  }
  dark.push(box(L - 7, 0.38, 1.7, 0, 0.55, 0));
  /* The roof: two equipment boxes, a resistor grid, and on one car the pantograph. */
  roofKit.push(box(2.2, 0.32, 1.3, -end + 2.2, ROOF_TOP + 0.08, 0));
  roofKit.push(box(1.6, 0.26, 1.1, end - 2.6, ROOF_TOP + 0.05, 0));
  roofKit.push(box(L - 2.4, 0.03, 0.18, 0, ROOF_TOP + 0.01, 0));
  if (pantograph) {
    const base = ROOF_TOP + 0.22;
    metal.push(box(1.5, 0.08, 1.1, 0, ROOF_TOP + 0.12, 0));
    for (const z of [-0.42, 0.42]) {
      metal.push(box(0.12, 0.16, 0.12, -0.6, ROOF_TOP + 0.16, z));
      metal.push(box(0.12, 0.16, 0.12, 0.6, ROOF_TOP + 0.16, z));
    }
    /* A diamond: lower arms out to the knee, upper arms in to the head. */
    const head = CONTACT - 0.03;
    const knee = (base + head) / 2;
    const arm = (from: [number, number], to: [number, number], z: number): void => {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const length = Math.hypot(dx, dy);
      metal.push(
        new CylinderGeometry(0.025, 0.025, length, 6)
          .rotateZ(Math.atan2(dy, dx) - Math.PI / 2)
          .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z),
      );
    };
    for (const z of [-0.36, 0.36]) {
      arm([-0.55, base], [-0.75, knee], z);
      arm([0.55, base], [0.75, knee], z);
      arm([-0.75, knee], [0, head], z);
      arm([0.75, knee], [0, head], z);
    }
    metal.push(box(0.06, 0.05, 1.6, 0, head, 0));
    metal.push(box(0.04, 0.03, 1.2, 0.14, head - 0.03, 0));
  }
  /* Inside: floor, walls and ceiling as one liner seen from within, and long bench seats. */
  const inner = new BoxGeometry(L - 0.9, ROOF_TOP - 0.3 - T.floor, T.carWidth - 0.16).translate(
    0,
    (ROOF_TOP - 0.3 + T.floor) / 2,
    0,
  );
  for (const side of [-1, 1]) {
    seats.push(box(L - 3.4, 0.12, 0.5, 0, T.floor + 0.44, side * (HALF_W - 0.36)));
    seats.push(box(L - 3.4, 0.42, 0.08, 0, T.floor + 0.66, side * (HALF_W - 0.14)));
  }
  seats.push(box(L - 1.2, 0.03, 0.03, 0, ROOF_TOP - 0.55, -0.55));
  seats.push(box(L - 1.2, 0.03, 0.03, 0, ROOF_TOP - 0.55, 0.55));

  return {
    body: bodyGeometry(),
    glass: merge(glass),
    dark: merge(dark),
    metal: merge(metal),
    rubber: merge(rubber),
    trim: merge(trim),
    roofKit: merge(roofKit),
    interior: inner,
    seats: merge(seats),
    lamps: merge(lamps),
    tails: merge(tails),
    /* The leaf: a lower panel, and stiles and a head rail framing its window. */
    doorLeaf: merge([
      box(T.doorWidth / 2, 0.86, 0.04, 0, T.floor + 0.43, 0),
      ...[-1, 1].map((e) =>
        box(0.06, 1.09, 0.04, e * (T.doorWidth / 4 - 0.03), T.floor + 1.405, 0),
      ),
      box(T.doorWidth / 2, 0.06, 0.04, 0, T.floor + 1.92, 0),
    ]),
    /* A rubber nosing down both edges of each leaf, where they meet and where they seal. */
    doorSeal: merge(
      [-1, 1].map((e) =>
        box(
          0.03,
          T.doorHeight - 0.02,
          0.05,
          e * (T.doorWidth / 4 - 0.015),
          T.floor + T.doorHeight / 2,
          0,
        ),
      ),
    ),
    doorGlass: box(T.doorWidth / 2 - 0.12, 0.98, 0.045, 0, T.floor + 1.4, 0),
  };
}

interface TramMaterials {
  readonly livery: MeshStandardMaterial;
  readonly glass: MeshStandardMaterial;
  readonly dark: MeshStandardMaterial;
  readonly metal: MeshStandardMaterial;
  readonly rubber: MeshStandardMaterial;
  readonly trim: MeshStandardMaterial;
  readonly roofKit: MeshStandardMaterial;
  readonly interior: MeshStandardMaterial;
  readonly seats: MeshStandardMaterial;
  readonly lamp: MeshStandardMaterial;
  readonly tail: MeshStandardMaterial;
  readonly door: MeshStandardMaterial;
  readonly blind: MeshStandardMaterial;
  readonly number: MeshStandardMaterial;
}

function materials(night: boolean): TramMaterials {
  const blind = blindTexture(COAST_COPY.blind[0]);
  const number = fleetNumberTexture();
  return {
    livery: liveryMaterial(),
    glass: new MeshStandardMaterial({
      color: '#0e1519',
      roughness: 0.05,
      metalness: 0,
      transparent: true,
      opacity: night ? 0.3 : 0.62,
      envMapIntensity: 0.9,
    }),
    dark: new MeshStandardMaterial({ color: '#1f2224', roughness: 0.7, metalness: 0.4 }),
    metal: new MeshStandardMaterial({ color: '#9da3a8', roughness: 0.35, metalness: 0.85 }),
    rubber: new MeshStandardMaterial({ color: '#141617', roughness: 0.9 }),
    trim: new MeshStandardMaterial({ color: LV.line, roughness: 0.3, metalness: 0.7 }),
    roofKit: new MeshStandardMaterial({ color: '#4d5654', roughness: 0.55, metalness: 0.5 }),
    interior: new MeshStandardMaterial({
      color: '#e9e1cd',
      roughness: 0.7,
      side: BackSide,
      emissive: new Color('#fff1d2'),
      emissiveIntensity: night ? 0.55 : 0.12,
    }),
    seats: new MeshStandardMaterial({ color: '#6f3b44', roughness: 0.85 }),
    lamp: new MeshStandardMaterial({
      color: '#fff6dc',
      emissive: new Color('#fff2cf'),
      emissiveIntensity: night ? 4 : 1.6,
      roughness: 0.2,
    }),
    tail: new MeshStandardMaterial({
      color: '#ff3020',
      emissive: new Color('#ff2a18'),
      emissiveIntensity: night ? 3 : 1.4,
    }),
    door: new MeshStandardMaterial({ color: LV.lower, roughness: 0.35, metalness: 0.08 }),
    blind: new MeshStandardMaterial({
      color: '#ffffff',
      map: blind,
      emissive: new Color('#ffffff'),
      emissiveMap: blind,
      emissiveIntensity: 0.9,
    }),
    number: new MeshStandardMaterial({ color: '#ffffff', map: number, roughness: 0.4 }),
  };
}

/** One car at its own origin, rail head at y = 0; `heading` faces its windscreen. */
function Car({
  parts,
  m,
  doorsRef,
}: {
  readonly parts: CarParts;
  readonly m: TramMaterials;
  readonly doorsRef: { readonly current: number };
}): React.JSX.Element {
  /* The leaves that slide toward -x move together, and those toward +x:
     two sliding groups, each drawn as one mesh per material. */
  const slides = useRef<(Group | null)[]>([null, null]);
  useFrame(() => {
    const open = doorsRef.current;
    slides.current.forEach((g, i) => {
      if (g === null) return;
      g.position.x = (i === 0 ? -1 : 1) * open * (T.doorWidth / 2 - 0.04);
    });
  });
  const leafSpecs: { x: number; z: number }[] = [];
  for (const side of [-1, 1]) {
    for (const dx of T.doorX) {
      leafSpecs.push({ x: dx - T.doorWidth / 4, z: side * (HALF_W + 0.03) });
      leafSpecs.push({ x: dx + T.doorWidth / 4, z: side * (HALF_W + 0.03) });
    }
  }
  return (
    <group>
      <mesh geometry={parts.body} material={m.livery} castShadow receiveShadow />
      <mesh geometry={parts.glass} material={m.glass} />
      <mesh geometry={parts.dark} material={m.dark} castShadow />
      <mesh geometry={parts.metal} material={m.metal} castShadow />
      <mesh geometry={parts.rubber} material={m.rubber} />
      <mesh geometry={parts.trim} material={m.trim} />
      <mesh geometry={parts.roofKit} material={m.roofKit} castShadow />
      <mesh geometry={parts.interior} material={m.interior} />
      <mesh geometry={parts.seats} material={m.seats} />
      <mesh geometry={parts.lamps} material={m.lamp} />
      <mesh geometry={parts.tails} material={m.tail} />
      {[0, 1].map((slide) => (
        <group
          key={slide}
          ref={(g) => {
            slides.current[slide] = g;
          }}
          userData={{ live: true }}
        >
          <MergeLocal>
            {leafSpecs
              .filter((_, i) => i % 2 === slide)
              .map((leaf) => (
                <group key={`${String(leaf.x)}:${String(leaf.z)}`} position={[leaf.x, 0, leaf.z]}>
                  <mesh geometry={parts.doorLeaf} material={m.door} />
                  <mesh geometry={parts.doorSeal} material={m.rubber} />
                  <mesh geometry={parts.doorGlass} material={m.glass} />
                </group>
              ))}
          </MergeLocal>
        </group>
      ))}
      {[-1, 1].map((e) => (
        <group
          key={e}
          position={[e * (T.carLength / 2 + 0.035), 0, 0]}
          rotation-y={e * (Math.PI / 2)}
        >
          <mesh position={[0, 2.93, 0]} material={m.blind}>
            <planeGeometry args={[1.0, 0.22]} />
          </mesh>
          <mesh position={[0, 1.62, 0]} material={m.number}>
            <planeGeometry args={[0.34, 0.17]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export interface TramProps {
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  /** Read by the riders and the camera: each direction's pose, rewritten every frame. */
  readonly posesRef?: { current: CoastTramPose[] };
}

/** Both directions' trams; only one is ever on the visible track at once. */
export function Tram({ night, minuteRef, posesRef }: TramProps): React.JSX.Element {
  const m = useMemo(() => materials(night), [night]);
  const lead = useMemo(() => carParts(true), []);
  const trail = useMemo(() => carParts(false), []);
  const groups = useRef<(Group | null)[]>([null, null]);
  const doors = useRef([{ current: 0 }, { current: 0 }]);

  useEffect(
    () => () => {
      for (const p of [lead, trail]) {
        for (const g of Object.values(p) as BufferGeometry[]) g.dispose();
      }
    },
    [lead, trail],
  );
  useEffect(
    () => () => {
      for (const mat of Object.values(m) as Material[]) mat.dispose();
    },
    [m],
  );

  useFrame(() => {
    const poses: CoastTramPose[] = [];
    for (const direction of [0, 1] as const) {
      const pose = coastTramPose(direction, minuteRef.current);
      poses.push(pose);
      const g = groups.current[direction];
      if (g === null || g === undefined) continue;
      g.visible = pose.phase !== 'away';
      if (!g.visible) continue;
      g.position.set(pose.frontX, COAST_LAYOUT.railTop, COAST_LAYOUT.trackZ);
      g.rotation.y = pose.heading === 1 ? 0 : Math.PI;
      const held = doors.current[direction];
      if (held !== undefined) held.current = pose.doors;
    }
    if (posesRef !== undefined) posesRef.current = poses;
  });

  const carOffset = T.carLength + T.gap;
  return (
    <group name="coast-tram">
      {[0, 1].map((direction) => (
        <group
          key={direction}
          ref={(g) => {
            groups.current[direction] = g;
          }}
          visible={false}
        >
          {/* The front car's nose at the group's origin, the train behind it along -x;
              both cars' fixed panels drawn together, one mesh per look. */}
          <MergeLocal key={night ? 'night' : 'day'}>
            <group position-x={-T.carLength / 2}>
              <Car
                key={night ? 'night' : 'day'}
                parts={lead}
                m={m}
                doorsRef={doors.current[direction] ?? { current: 0 }}
              />
            </group>
            <group position-x={-T.carLength / 2 - carOffset}>
              <Car
                key={night ? 'night' : 'day'}
                parts={trail}
                m={m}
                doorsRef={doors.current[direction] ?? { current: 0 }}
              />
            </group>
            <mesh position={[-T.carLength - T.gap / 2, 1.9, 0]} material={m.dark}>
              <boxGeometry args={[T.gap + 0.3, 2.6, T.carWidth - 0.4]} />
            </mesh>
          </MergeLocal>
        </group>
      ))}
    </group>
  );
}
