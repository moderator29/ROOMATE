/**
 * Riverside Central's hall: a charcoal stone plinth, black-mullioned glass on
 * every side, and a pale curved metal roof that oversails the street as a
 * canopy with a timber-look soffit, carried on white steel columns. The name
 * runs along the fascia in metal letters. Three pairs of sliding glass doors
 * under lit signs.
 */

import { useMemo } from 'react';
import { ExtrudeGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { RIVERSIDE_CENTRAL } from '@roomate/content';
import { Many, type Piece } from './parts.tsx';
import type { StationMaterials } from './stationMaterials.ts';
import { entranceSignTexture, letteringTexture } from './signTextures.ts';

const H = RIVERSIDE_CENTRAL.hall;
const E = RIVERSIDE_CENTRAL.entrances;
const FRONT = H.canopy;
const BACK = -H.depth - 3;
const HALF = H.length / 2;

/**
 * The roof's height above the street at a depth z: a gentle curve from the
 * canopy edge up to the crown and down to the platform side.
 */
export function roofY(z: number): number {
  const t = (FRONT - z) / (FRONT - BACK);
  const a = H.eaves;
  const c = H.eaves + 1;
  const crown = H.crown;
  /* Quadratic through the edge, the crown at 40% of the depth, and the back. */
  const u = Math.max(0, Math.min(1, t));
  const k = 0.4;
  const left = a + (crown - a) * (1 - ((u - k) / k) ** 2);
  const right = c + (crown - c) * (1 - ((u - k) / (1 - k)) ** 2);
  return u < k ? left : right;
}

function roofProfile(offset: number, thickness: number): Shape {
  const shape = new Shape();
  const steps = 32;
  const top: Vector2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const z = FRONT - ((FRONT - BACK) * i) / steps;
    top.push(new Vector2(z, roofY(z) + offset));
  }
  const first = top[0];
  if (first === undefined) return shape;
  shape.moveTo(first.x, first.y);
  for (const p of top.slice(1)) shape.lineTo(p.x, p.y);
  for (const p of [...top].reverse()) shape.lineTo(p.x, p.y - thickness);
  return shape;
}

/** An extruded strip of the roof profile, running the hall's length along x. */
function useRoofSkin(offset: number, thickness: number, overhang: number): ExtrudeGeometry {
  return useMemo(() => {
    const geometry = new ExtrudeGeometry(roofProfile(offset, thickness), {
      depth: H.length + overhang * 2,
      bevelEnabled: false,
      steps: 1,
    });
    /* Shape x is the station's z, shape y is up, extrusion depth is along x. */
    geometry.rotateY(-Math.PI / 2);
    geometry.translate(HALF + overhang, 0, 0);
    return geometry;
  }, [offset, thickness, overhang]);
}

/** The glass end walls: a flat panel under the curve of the roof. */
function useEndWall(): ShapeGeometry {
  return useMemo(() => {
    const shape = new Shape();
    shape.moveTo(0, H.plinth);
    shape.lineTo(-H.depth, H.plinth);
    const steps = 20;
    for (let i = 0; i <= steps; i += 1) {
      const z = -H.depth + (H.depth * i) / steps;
      shape.lineTo(z, roofY(z) - 0.55);
    }
    shape.lineTo(0, H.plinth);
    const geometry = new ShapeGeometry(shape);
    geometry.rotateY(-Math.PI / 2);
    return geometry;
  }, []);
}

function isDoorway(x: number): boolean {
  return E.at.some((door) => Math.abs(x - door) < E.width / 2 + 0.05);
}

/** Mullions, transoms and the plinth, as instanced pieces. */
function frame(): { mullions: Piece[]; plinth: Piece[] } {
  const mullions: Piece[] = [];
  const plinth: Piece[] = [];
  const faceTop = roofY(0) - 0.55;
  const backTop = roofY(-H.depth) - 0.55;
  for (let x = -HALF; x <= HALF + 0.01; x += H.bay) {
    const doorway = isDoorway(x);
    const from = doorway ? E.height : 0;
    mullions.push({
      at: [x, (from + faceTop) / 2, 0.05],
      size: [H.mullion, faceTop - from, 0.22],
    });
    mullions.push({
      at: [x, (H.plinth + backTop) / 2, -H.depth],
      size: [H.mullion, backTop - H.plinth, 0.22],
    });
  }
  for (const y of [H.transom, H.transom + 4]) {
    mullions.push({ at: [0, y, 0.05], size: [H.length, 0.1, 0.18] });
    mullions.push({ at: [0, y, -H.depth], size: [H.length, 0.1, 0.18] });
  }
  for (const side of [-HALF, HALF]) {
    for (let z = 0; z >= -H.depth - 0.01; z -= H.bay) {
      const top = roofY(z) - 0.55;
      mullions.push({
        at: [side, (H.plinth + top) / 2, z],
        size: [0.22, top - H.plinth, H.mullion],
      });
    }
    mullions.push({ at: [side, H.transom, -H.depth / 2], size: [0.18, 0.1, H.depth] });
    plinth.push({ at: [side, H.plinth / 2, -H.depth / 2], size: [0.5, H.plinth, H.depth + 0.5] });
  }
  /* The street plinth runs between the doorways. */
  const edges = [-HALF, ...E.at.flatMap((x) => [x - E.width / 2, x + E.width / 2]), HALF];
  for (let i = 0; i + 1 < edges.length; i += 2) {
    const a = edges[i] ?? 0;
    const b = edges[i + 1] ?? 0;
    plinth.push({ at: [(a + b) / 2, H.plinth / 2, 0.05], size: [b - a, H.plinth, 0.5] });
  }
  plinth.push({ at: [0, H.plinth / 2, -H.depth], size: [H.length, H.plinth, 0.5] });
  return { mullions, plinth };
}

/** The white columns under the canopy and inside the hall, each with a forked head. */
function columns(): { shafts: Piece[]; struts: Piece[] } {
  const shafts: Piece[] = [];
  const struts: Piece[] = [];
  const rows: [number, readonly number[]][] = [
    [FRONT - 1.4, [-30, -24, -12, -6, 6, 12, 24, 30]],
    [-13, [-24, -12, 12, 24]],
  ];
  for (const [z, xs] of rows) {
    const top = roofY(z) - 0.5;
    const fork = top - 2.2;
    for (const x of xs) {
      shafts.push({ at: [x, fork / 2, z], size: [0.42, fork, 0.42] });
      for (const lean of [-0.5, 0.5]) {
        struts.push({
          at: [x, fork + 1.05, z + lean * 1.1],
          size: [0.2, 2.4, 0.2],
          tilt: lean * 0.9,
        });
      }
    }
  }
  return { shafts, struts };
}

/** Downlights in the canopy soffit and the hall ceiling. */
function downlights(): Piece[] {
  const out: Piece[] = [];
  for (let x = -30; x <= 30; x += 4) {
    for (let z = FRONT - 1; z > -H.depth; z -= 4) {
      out.push({ at: [x, roofY(z) - 0.62, z], size: [0.5, 0.04, 0.5] });
    }
  }
  return out;
}

interface StationHallProps {
  readonly materials: StationMaterials;
  readonly night: boolean;
}

export function StationHall({ materials: m, night }: StationHallProps): React.JSX.Element {
  const roof = useRoofSkin(0, 0.45, 1.5);
  const soffit = useRoofSkin(-0.5, 0.06, 1.5);
  const endWall = useEndWall();
  const { mullions, plinth } = useMemo(frame, []);
  const { shafts, struts } = useMemo(columns, []);
  const lights = useMemo(downlights, []);
  const letters = useMemo(() => letteringTexture('RIVERSIDE CENTRAL', '#e9ebee'), []);
  const sign = useMemo(() => entranceSignTexture(RIVERSIDE_CENTRAL.colours.signBlue), []);
  const faceTop = roofY(0) - 0.55;

  return (
    <group>
      <mesh geometry={roof} material={[m.fascia, m.roof]} castShadow receiveShadow />
      <mesh geometry={soffit} material={[m.fascia, m.soffit]} receiveShadow />
      {/* The fascia band along the canopy edge, and the name on it. */}
      <mesh position={[0, roofY(FRONT) - 0.75, FRONT + 0.05]} material={m.fascia} castShadow>
        <boxGeometry args={[H.length + 3, 1.6, 0.3]} />
      </mesh>
      {letters !== null && (
        <mesh position={[0, roofY(FRONT) - 0.75, FRONT + 0.22]}>
          <planeGeometry args={[19.2, 2.4]} />
          <meshStandardMaterial
            map={letters}
            transparent
            metalness={0.7}
            roughness={0.3}
            emissive="#ffffff"
            emissiveMap={letters}
            emissiveIntensity={night ? 1.2 : 0}
          />
        </mesh>
      )}
      {/* Glass: the street face, the platform face and the two ends. */}
      <mesh position={[0, (H.plinth + faceTop) / 2, 0.05]} material={m.glass}>
        <planeGeometry args={[H.length, faceTop - H.plinth]} />
      </mesh>
      <mesh position={[0, (H.plinth + roofY(-H.depth) - 0.55) / 2, -H.depth]} material={m.glass}>
        <planeGeometry args={[H.length, roofY(-H.depth) - 0.55 - H.plinth]} />
      </mesh>
      <mesh geometry={endWall} position={[-HALF, 0, 0]} material={m.glass} />
      <mesh geometry={endWall} position={[HALF, 0, 0]} material={m.glass} />
      <Many pieces={mullions} material={m.mullion} />
      <Many pieces={plinth} material={m.plinth} />
      <Many pieces={shafts} material={m.steel} shape="rod" />
      <Many pieces={struts} material={m.steel} shape="rod" />
      <Many pieces={lights} material={m.lightPanel} castShadow={false} receiveShadow={false} />
      {E.at.map((x) => (
        <group key={x} position={[x, 0, 0.05]}>
          {/* Door frame, two sliding leaves, the mat and the lit sign. */}
          <mesh position={[0, E.height + 0.12, 0]} material={m.mullion}>
            <boxGeometry args={[E.width + 0.3, 0.24, 0.3]} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * (E.width / 2 + 0.08), E.height / 2, 0]} material={m.mullion}>
                <boxGeometry args={[0.16, E.height, 0.3]} />
              </mesh>
              <mesh position={[side * E.width * 0.27, E.height / 2, 0.12]} material={m.glass}>
                <boxGeometry args={[E.width / 2 - 0.1, E.height - 0.1, 0.04]} />
              </mesh>
              <mesh position={[side * E.width * 0.27, E.height / 2, 0.15]} material={m.stainless}>
                <boxGeometry args={[0.05, 1.2, 0.05]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.012, 1.4]} material={m.rubber} receiveShadow>
            <boxGeometry args={[E.width, 0.02, 2.2]} />
          </mesh>
          {sign !== null && (
            <mesh position={[0, E.height + 0.75, 0.2]}>
              <planeGeometry args={[2.4, 0.6]} />
              <meshStandardMaterial
                map={sign}
                emissive="#ffffff"
                emissiveMap={sign}
                emissiveIntensity={night ? 0.9 : 0.35}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
