/**
 * Life on the street wall's upper floors (`STREET_MOTION`): washing on a
 * line across a window, a curtain blowing out of an open one, and smoke off
 * the chimney stacks in the cold.
 *
 * The washing, its lines, the open windows and the curtains are one
 * instanced mesh: a cloth hinged along its top edge, swung in the vertex
 * shader by the plants' wind (`PLANT_WIND`). The smoke is the street's puff
 * billboards, one more instanced call. The stacks themselves are kit boxes
 * (`chimneyParts`), batched with the district's: no draw call of their own.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { STREET_MOTION, STREET_WALL } from '@roomate/content';
import {
  frontOf,
  onStreetWall,
  streetWallHeight,
  type BuildingRecord,
  type DistrictLayout,
  type KitInstance,
} from '@roomate/world';
import { PLANT_WIND } from '../landscape/windMaterial.ts';
import { hashUnit } from './crowdCasting.ts';
import { instanced, puffMaterial, type Placed, type PuffSpec } from './StreetMotion.tsx';

const L = STREET_MOTION.laundry;
const C = STREET_MOTION.curtain;
const K = STREET_MOTION.chimney;

/** What a cloth does: hang still, swing both ways on a line, or billow out of a window. */
export const CLOTH_STILL = 0;
export const CLOTH_SWING = 1;
export const CLOTH_BILLOW = 2;

export interface Cloth {
  /** The middle of its top edge, district metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians about Y: local +z is out of the wall. */
  readonly rotationY: number;
  readonly width: number;
  readonly drop: number;
  readonly kind: number;
  readonly colour: string;
  readonly phase: number;
}

/** The front of a street-wall building: where its face is and which way is out and along. */
interface Front {
  readonly at: (u: number, y: number, out: number) => Vector3;
  readonly rotationY: number;
  readonly width: number;
}

function frontFace(building: BuildingRecord): Front {
  const out = frontOf(building.facing);
  const face = building.depth / 2;
  return {
    /* Along the front is the out vector turned a quarter, as the frontage has it. */
    at: (u, y, o) =>
      new Vector3(
        building.x + out.z * u + out.x * (face + o),
        y,
        building.z - out.x * u + out.z * (face + o),
      ),
    rotationY: Math.atan2(out.x, out.z),
    width: building.width,
  };
}

/** Between `range[0]` and `range[1]` by a stable roll. */
const between = (range: readonly [number, number], roll: number): number =>
  range[0] + (range[1] - range[0]) * roll;

function pickOf<T>(list: readonly T[], roll: number, fallback: T): T {
  return list[Math.floor(roll * list.length) % list.length] ?? fallback;
}

/** The floor of one of the first two upper storeys, the ones a street camera sees. */
function storeyFloor(building: BuildingRecord, roll: number): number | null {
  const upper = Math.floor((streetWallHeight(building) - STREET_WALL.podium) / STREET_WALL.storey);
  if (upper < 2) return null;
  return STREET_WALL.podium + STREET_WALL.storey * (roll < 0.5 ? 0 : 1);
}

/** The washing lines, the open windows and their curtains along a layout's street wall. */
export function facadeCloth(layout: DistrictLayout): readonly Cloth[] {
  const out: Cloth[] = [];
  for (const building of layout.buildings) {
    if (!onStreetWall(building)) continue;
    const front = frontFace(building);
    const id = building.id;
    const half = front.width / 2 - 1;
    if (half <= 0.8) continue;

    if (hashUnit(`${id}:laundry`) < L.share) {
      const floor = storeyFloor(building, hashUnit(`${id}:laundry-floor`));
      const span = Math.min(L.spanM, half * 2 - 0.4);
      if (floor !== null && span > 1.2) {
        const centre = (hashUnit(`${id}:laundry-u`) - 0.5) * (half * 2 - span);
        const lineY = floor + L.lineM;
        const line = front.at(centre, lineY, L.outM);
        out.push({
          x: line.x,
          y: line.y,
          z: line.z,
          rotationY: front.rotationY,
          width: span,
          drop: 0.018,
          kind: CLOTH_STILL,
          colour: L.line,
          phase: 0,
        });
        const count = Math.round(between(L.garments, hashUnit(`${id}:laundry-n`)));
        let u = centre - span / 2 + 0.12;
        for (let g = 0; g < count; g += 1) {
          const width = between(L.widthM, hashUnit(`${id}:w${g}`));
          if (u + width > centre + span / 2 - 0.08) break;
          const at = front.at(u + width / 2, lineY, L.outM);
          out.push({
            x: at.x,
            y: at.y,
            z: at.z,
            rotationY: front.rotationY,
            width,
            drop: between(L.dropM, hashUnit(`${id}:d${g}`)),
            kind: CLOTH_SWING,
            colour: pickOf(L.colours, hashUnit(`${id}:c${g}`), L.colours[0]),
            phase: hashUnit(`${id}:p${g}`) * Math.PI * 2,
          });
          u += width + 0.06 + hashUnit(`${id}:gap${g}`) * 0.12;
        }
      }
    }

    if (hashUnit(`${id}:curtain`) < C.share) {
      /* Not on the same storey as the washing: the other one. */
      const floor = storeyFloor(building, 1 - hashUnit(`${id}:laundry-floor`));
      if (floor !== null) {
        const u = (hashUnit(`${id}:curtain-u`) * 2 - 1) * (half - C.windowW / 2);
        const top = floor + C.sillM + C.windowH;
        const hole = front.at(u, top, 0.03);
        out.push({
          x: hole.x,
          y: hole.y,
          z: hole.z,
          rotationY: front.rotationY,
          width: C.windowW,
          drop: C.windowH,
          kind: CLOTH_STILL,
          colour: C.inside,
          phase: 0,
        });
        /* The curtain hangs from one side of the head and blows out of the opening. */
        const side = hashUnit(`${id}:curtain-side`) < 0.5 ? -1 : 1;
        const width = C.windowW * 0.55;
        const at = front.at(u + side * (C.windowW - width) * 0.5, top - 0.02, 0.07);
        out.push({
          x: at.x,
          y: at.y,
          z: at.z,
          rotationY: front.rotationY,
          width,
          drop: C.dropM,
          kind: CLOTH_BILLOW,
          colour: pickOf(C.colours, hashUnit(`${id}:curtain-c`), C.colours[0]),
          phase: hashUnit(`${id}:curtain-p`) * Math.PI * 2,
        });
      }
    }
  }
  return out;
}

/** Where a chimney stands on a street-wall roof: towards the back, near one end. */
export function chimneySpots(layout: DistrictLayout): readonly Vector3[] {
  const out: Vector3[] = [];
  for (const building of layout.buildings) {
    if (!onStreetWall(building) || hashUnit(`${building.id}:chimney`) >= K.share) continue;
    const front = frontFace(building);
    const side = hashUnit(`${building.id}:chimney-side`) < 0.5 ? -1 : 1;
    /* The coping stands 0.55 m over the roof; the stack rises past it. */
    const base = streetWallHeight(building);
    out.push(
      front.at(
        side * (front.width / 2 - 1.1),
        base + 0.55 + K.heightM,
        -Math.min(2.2, building.depth / 2),
      ),
    );
  }
  return out;
}

/** The stacks as kit boxes, batched with the district's own. */
export function chimneyParts(layout: DistrictLayout): readonly KitInstance[] {
  return chimneySpots(layout).map((top) => {
    const height = K.heightM + 1.2;
    return {
      part: 'base',
      x: top.x,
      y: top.y - height / 2,
      z: top.z,
      rotationY: 0,
      tiltX: 0,
      sx: K.sizeM,
      sy: height,
      sz: K.sizeM,
      colour: K.colour,
    };
  });
}

const SMOKE: PuffSpec = {
  lifeS: K.lifeS,
  riseMps: K.riseMps,
  startM: K.startM,
  endM: K.endM,
  opacity: K.opacity,
  colour: K.smoke,
  driftMps: K.driftMps,
};

function smokeFor(spots: readonly Vector3[]): Placed {
  const matrices: Matrix4[] = [];
  const phases = new Float32Array(spots.length * K.puffs);
  spots.forEach((spot, i) => {
    const offset = hashUnit(`${spot.x.toFixed(1)},${spot.z.toFixed(1)}:smoke`);
    for (let k = 0; k < K.puffs; k += 1) {
      matrices.push(new Matrix4().makeTranslation(spot.x, spot.y, spot.z));
      phases[i * K.puffs + k] = k / K.puffs + offset;
    }
  });
  return { matrices, phases };
}

/** The cloth, hinged at its top edge: swung about local X in the vertex shader. */
function clothMaterial(time: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uWind = PLANT_WIND.uWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uWind;
attribute vec2 instanceCloth;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{
  /* position.y runs 0 at the hinge to -1 at the hem. */
  float down = -position.y;
  float kind = instanceCloth.x;
  float phase = instanceCloth.y;
  float angle = 0.0;
  if (kind > 1.5) {
    float breath = 0.55 + 0.45 * sin(uTime * ${(C.billowHz * Math.PI * 2).toFixed(3)} + phase);
    angle = ${C.billow.toFixed(3)} * (0.3 + 0.7 * uWind) * breath * (0.5 + 0.5 * down);
    transformed.x += sin(uTime * 2.3 + phase + down * 3.0) * 0.06 * down;
  } else if (kind > 0.5) {
    angle = ${L.swing.toFixed(3)} * (0.2 + uWind) * sin(uTime * ${(L.swingHz * Math.PI * 2).toFixed(3)} + phase);
    angle += 0.08 * sin(uTime * 5.1 + phase * 3.0 + position.x * 4.0) * down;
  }
  transformed.y = position.y * cos(angle);
  transformed.z = position.z - position.y * sin(angle);
}`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-facade-cloth';
  return material;
}

export function clothMesh(cloths: readonly Cloth[], time: { value: number }): InstancedMesh | null {
  if (cloths.length === 0) return null;
  /* Unit cloth hanging from its top edge: y from 0 down to -1. */
  const geometry = new PlaneGeometry(1, 1, 3, 4);
  geometry.translate(0, -0.5, 0);
  const data = new Float32Array(cloths.length * 2);
  const tints = new Float32Array(cloths.length * 3);
  const mesh = new InstancedMesh(geometry, clothMaterial(time), cloths.length);
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const at = new Vector3();
  const size = new Vector3();
  const matrix = new Matrix4();
  const colour = new Color();
  cloths.forEach((cloth, i) => {
    turn.setFromAxisAngle(up, cloth.rotationY);
    matrix.compose(at.set(cloth.x, cloth.y, cloth.z), turn, size.set(cloth.width, cloth.drop, 1));
    mesh.setMatrixAt(i, matrix);
    data[i * 2] = cloth.kind;
    data[i * 2 + 1] = cloth.phase;
    colour.set(cloth.colour);
    tints.set([colour.r, colour.g, colour.b], i * 3);
  });
  geometry.setAttribute('instanceCloth', new InstancedBufferAttribute(data, 2));
  mesh.instanceColor = new InstancedBufferAttribute(tints, 3);
  mesh.frustumCulled = false;
  return mesh;
}

export function FacadeLife({
  layout,
  cold,
}: {
  readonly layout: DistrictLayout;
  /** Smoke off the chimneys: winter, or a wet day. */
  readonly cold: boolean;
}): React.JSX.Element {
  const time = useMemo(() => ({ value: 0 }), []);
  const cloth = useMemo(() => clothMesh(facadeCloth(layout), time), [layout, time]);
  const smoke = useMemo(
    () =>
      instanced(new PlaneGeometry(1, 1), puffMaterial(time, SMOKE), smokeFor(chimneySpots(layout))),
    [layout, time],
  );

  useEffect(
    () => () => {
      for (const mesh of [cloth, smoke]) {
        if (mesh === null) continue;
        mesh.geometry.dispose();
        if (!Array.isArray(mesh.material)) mesh.material.dispose();
      }
    },
    [cloth, smoke],
  );

  useFrame((_, delta) => {
    time.value += Math.min(delta, 0.1);
  });

  return (
    <group>
      {cloth === null ? null : <primitive object={cloth} />}
      {cold && smoke !== null ? <primitive object={smoke} renderOrder={8} /> : null}
    </group>
  );
}
