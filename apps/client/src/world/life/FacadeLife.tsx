/**
 * Life on the street wall's upper floors (`STREET_MOTION`): washing on a
 * line across a window, and smoke off the flues in the cold.
 *
 * The washing and its lines are one instanced mesh: a cloth hinged along
 * its top edge, swung in the vertex shader by the plants' wind
 * (`PLANT_WIND`). The smoke is the street's puff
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
  streetWallFacade,
  streetWallHeight,
  type BuildingRecord,
  type DistrictLayout,
  type KitInstance,
} from '@roomate/world';
import { perfStats } from '../../perf/stats.ts';
import { InViewInstances } from '../../render/inViewInstances.ts';
import { PLANT_WIND } from '../landscape/windMaterial.ts';
import { stableRoll } from './stableRoll.ts';
import { instanced, puffMaterial, type Placed, type PuffSpec } from './StreetMotion.tsx';

const L = STREET_MOTION.laundry;
const K = STREET_MOTION.chimney;

/** What a cloth does: hang still (the line), or swing both ways in the wind (the washing). */
export const CLOTH_STILL = 0;
export const CLOTH_SWING = 1;

export interface Cloth {
  /** Whose front it hangs on. */
  readonly building: string;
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

/**
 * The washing lines along a layout's street wall: on the fronts that have
 * windows that open (residential, and some stone ones), never on glass.
 */
export function facadeCloth(layout: DistrictLayout): readonly Cloth[] {
  const out: Cloth[] = [];
  for (const building of layout.buildings) {
    if (!onStreetWall(building)) continue;
    const front = frontFace(building);
    const id = building.id;
    const half = front.width / 2 - 1;
    if (half <= 0.8) continue;

    const share = L.shareByFacade[streetWallFacade(building)] ?? 0;
    if (stableRoll(`${id}:laundry`) < share) {
      const floor = storeyFloor(building, stableRoll(`${id}:laundry-floor`));
      const span = Math.min(L.spanM, half * 2 - 0.4);
      if (floor !== null && span > 1.2) {
        const centre = (stableRoll(`${id}:laundry-u`) - 0.5) * (half * 2 - span);
        const lineY = floor + L.lineM;
        const line = front.at(centre, lineY, L.outM);
        out.push({
          building: id,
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
        const count = Math.round(between(L.garments, stableRoll(`${id}:laundry-n`)));
        let u = centre - span / 2 + 0.12;
        for (let g = 0; g < count; g += 1) {
          const width = between(L.widthM, stableRoll(`${id}:w${g}`));
          if (u + width > centre + span / 2 - 0.08) break;
          const at = front.at(u + width / 2, lineY, L.outM);
          out.push({
            building: id,
            x: at.x,
            y: at.y,
            z: at.z,
            rotationY: front.rotationY,
            width,
            drop: between(L.dropM, stableRoll(`${id}:d${g}`)),
            kind: CLOTH_SWING,
            colour: pickOf(L.colours, stableRoll(`${id}:c${g}`), L.colours[0]),
            phase: stableRoll(`${id}:p${g}`) * Math.PI * 2,
          });
          u += width + 0.06 + stableRoll(`${id}:gap${g}`) * 0.12;
        }
      }
    }
  }
  return out;
}

/** Where a chimney stands on a street-wall roof: towards the back, near one end. */
export function chimneySpots(layout: DistrictLayout): readonly Vector3[] {
  const out: Vector3[] = [];
  for (const building of layout.buildings) {
    if (!onStreetWall(building) || stableRoll(`${building.id}:chimney`) >= K.share) continue;
    const front = frontFace(building);
    const side = stableRoll(`${building.id}:chimney-side`) < 0.5 ? -1 : 1;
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
    const offset = stableRoll(`${spot.x.toFixed(1)},${spot.z.toFixed(1)}:smoke`);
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
  if (kind > 0.5) {
    angle = ${L.swing.toFixed(3)} * (0.2 + uWind) * sin(uTime * ${(L.swingHz * Math.PI * 2).toFixed(3)} + phase);
    angle += 0.08 * sin(uTime * 5.1 + phase * 3.0 + position.x * 4.0) * down;
  }
  transformed.y = position.y * cos(angle);
  transformed.z = position.z - position.y * sin(angle);
}`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-facade-cloth';
  /* A little of the cloth's own colour back as light: washing in the
     building's shadow still reads as colour, as the bounce off the street
     gives it, and not as a black cut-out. */
  const compile = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${STREET_MOTION.laundry.bounce.toFixed(3)};`,
    );
  };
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
  /* Cloth that moves in the wind does not hold a cap of snow. */
  mesh.userData.roomateNoSnow = true;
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

  useEffect(() => {
    perfStats.facadeCloths = cloth?.count ?? 0;
    return () => {
      perfStats.facadeCloths = 0;
    };
  }, [cloth]);

  /* Washing hangs the length of the street: only what is in the frame is drawn. */
  const hung = useMemo(() => (cloth === null ? null : new InViewInstances(cloth)), [cloth]);
  useEffect(() => () => hung?.dispose(), [hung]);

  useFrame(({ camera }, delta) => {
    time.value += Math.min(delta, 0.1);
    hung?.look(camera);
  });

  return (
    <group>
      {hung === null ? null : <primitive object={hung.mesh} />}
      {cold && smoke !== null ? <primitive object={smoke} renderOrder={8} /> : null}
    </group>
  );
}
