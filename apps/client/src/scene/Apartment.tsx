/**
 * The flat, built from the apartment data in `packages/content`.
 *
 * Matching apartment references 03 to 06, 04 above all: a green plank
 * wainscot to roughly 60% of wall height with pale cream above and a thin
 * trim at the join, a warm pale plank floor, and chunky matte props. Walls
 * the camera looks over are drawn low so it can see in, which is what the
 * `low` wall kind in the data means.
 */

import { useMemo } from 'react';
import { PALETTE, type ApartmentDef, type RoomId, type WallDef } from '@roomate/content';
import { Prop } from './props/Prop.tsx';

/** Share of an exterior wall's height taken by the green wainscot. */
const WAINSCOT_SHARE = 0.58;
const TRIM_HEIGHT = 0.05;
const EXTERIOR_HEIGHT = 2.6;
const LOW_HEIGHT = 1.1;
/** What a wall between the camera and the room is cut down to. */
const CUT_HEIGHT = 0.16;

interface WallRun {
  readonly key: string;
  readonly centre: readonly [number, number];
  readonly length: number;
  readonly angle: number;
  readonly thickness: number;
  readonly height: number;
}

/**
 * A wall minus its doorways: each opening splits the wall into the solid runs
 * either side of it, so a doorway is a real gap rather than a painted-on one.
 */
function wallRuns(wall: WallDef, cutLow: boolean): WallRun[] {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  if (length < 1e-6) return [];
  // A wall box is built with its length on local X, so the rotation that
  // turns local +X onto the wall direction is atan2(-dz, dx). Using the
  // project's facing convention here instead (0 is +Z) would lay every wall
  // across the room at ninety degrees to where the plan puts it.
  const angle = Math.atan2(-dz, dx);
  // A wall between the camera and the room is cut down to a lip, as
  // references 03 to 06 do. It still stops a raccoon, so the lip is what tells
  // the player the edge is there rather than leaving an invisible wall.
  const height = cutLow ? CUT_HEIGHT : wall.kind === 'exterior' ? EXTERIOR_HEIGHT : LOW_HEIGHT;

  const openings = [...(wall.openings ?? [])].sort((a, b) => a.at - b.at);
  const runs: WallRun[] = [];
  let cursor = 0;
  let index = 0;
  for (const opening of [...openings, { at: length, width: 0 }]) {
    const runLength = Math.min(opening.at, length) - cursor;
    if (runLength > 0.01) {
      const mid = cursor + runLength / 2;
      runs.push({
        key: `${wall.id}-${index}`,
        centre: [x1 + (dx / length) * mid, z1 + (dz / length) * mid],
        length: runLength,
        angle,
        thickness: wall.thickness,
        height,
      });
      index += 1;
    }
    cursor = Math.min(opening.at + opening.width, length);
  }
  return runs;
}

interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Trim a wall to the part inside the view. The west wall runs the full depth
 * of the flat, so without this it would carry on past the floor of the demo
 * area and hang in the air next to the bedrooms that are not drawn.
 */
function clipToBounds(wall: WallDef, bounds: Bounds): WallDef {
  const clampZ = (z: number): number => Math.min(Math.max(z, bounds.minZ), bounds.maxZ);
  const clampX = (x: number): number => Math.min(Math.max(x, bounds.minX), bounds.maxX);
  const from = [clampX(wall.from[0]), clampZ(wall.from[1])] as const;
  const to = [clampX(wall.to[0]), clampZ(wall.to[1])] as const;
  if (
    from[0] === wall.from[0] &&
    from[1] === wall.from[1] &&
    to[0] === wall.to[0] &&
    to[1] === wall.to[1]
  ) {
    return wall;
  }
  // Openings are measured from `from`, so shift them by however much was cut
  // off that end and drop any that fall outside what is left.
  const trimmedStart = Math.hypot(from[0] - wall.from[0], from[1] - wall.from[1]);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const openings = (wall.openings ?? [])
    .map((o) => ({ at: o.at - trimmedStart, width: o.width }))
    .filter((o) => o.at + o.width > 0 && o.at < length);
  return { ...wall, from, to, openings };
}

/**
 * Whether a wall runs along the edge of the view nearest the camera. With the
 * camera fixed to the south-east those are the walls lying on the maximum X
 * or maximum Z boundary.
 */
function isNearEdge(wall: WallDef, bounds: Bounds): boolean {
  const onMaxZ = wall.from[1] >= bounds.maxZ - 0.01 && wall.to[1] >= bounds.maxZ - 0.01;
  const onMaxX = wall.from[0] >= bounds.maxX - 0.01 && wall.to[0] >= bounds.maxX - 0.01;
  return onMaxZ || onMaxX;
}

function WallRunMesh({ run }: { readonly run: WallRun }): React.JSX.Element {
  // A cut wall is drawn as a plain pale lip, like a skirting at the edge of
  // the floor. Giving it the green wainscot too would read as a stray kerb.
  if (run.height <= CUT_HEIGHT + 0.001) {
    return (
      <mesh
        position={[run.centre[0], run.height / 2, run.centre[1]]}
        rotation={[0, run.angle, 0]}
        receiveShadow
      >
        <boxGeometry args={[run.length, run.height, run.thickness]} />
        <meshLambertMaterial color={PALETTE.trimWhite} />
      </mesh>
    );
  }

  const isExterior = run.height > LOW_HEIGHT;
  const wainscot = isExterior ? run.height * WAINSCOT_SHARE : run.height - TRIM_HEIGHT;
  const upper = run.height - wainscot - TRIM_HEIGHT;

  return (
    <group position={[run.centre[0], 0, run.centre[1]]} rotation={[0, run.angle, 0]}>
      <mesh position={[0, wainscot / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[run.length, wainscot, run.thickness]} />
        <meshLambertMaterial color={PALETTE.wallGreen} />
      </mesh>
      <mesh position={[0, wainscot + TRIM_HEIGHT / 2, 0]} receiveShadow>
        <boxGeometry args={[run.length, TRIM_HEIGHT, run.thickness + 0.03]} />
        <meshLambertMaterial color={PALETTE.trimWhite} />
      </mesh>
      {upper > 0.01 && (
        <mesh position={[0, wainscot + TRIM_HEIGHT + upper / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[run.length, upper, run.thickness]} />
          <meshLambertMaterial color={PALETTE.wallUpper} />
        </mesh>
      )}
    </group>
  );
}

function Floor({ bounds }: { readonly bounds: Bounds }): React.JSX.Element {
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxZ - bounds.minZ;
  // Plank seams, drawn as thin darker strips rather than a texture so there is
  // no image to download and the look holds at any zoom.
  const planks = useMemo(() => {
    const spacing = 0.9;
    const lines: number[] = [];
    for (let z = bounds.minZ + spacing; z < bounds.maxZ; z += spacing) lines.push(z);
    return lines;
  }, [bounds.minZ, bounds.maxZ]);

  return (
    <group>
      <mesh position={[width / 2, 0, depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshLambertMaterial color={PALETTE.floorWood} />
      </mesh>
      {planks.map((z) => (
        <mesh key={z} position={[width / 2, 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, 0.02]} />
          <meshLambertMaterial color={PALETTE.floorPale} />
        </mesh>
      ))}
    </group>
  );
}

export interface ApartmentProps {
  readonly apartment: ApartmentDef;
  /**
   * Which rooms to build. The Stage 0 demo is the kitchen and living end, so
   * the bedrooms and bathroom are left out: drawing them would put the far
   * wall of an empty room between the camera and the room being played in.
   */
  readonly rooms?: readonly RoomId[];
}

export function Apartment({ apartment, rooms }: ApartmentProps): React.JSX.Element {
  const visible = useMemo(
    () => (rooms ? apartment.rooms.filter((r) => rooms.includes(r.id)) : apartment.rooms),
    [apartment.rooms, rooms],
  );

  const bounds = useMemo<Bounds>(
    () => ({
      minX: Math.min(...visible.map((r) => r.x[0])),
      maxX: Math.max(...visible.map((r) => r.x[1])),
      minZ: Math.min(...visible.map((r) => r.z[0])),
      maxZ: Math.max(...visible.map((r) => r.z[1])),
    }),
    [visible],
  );

  const runs = useMemo(
    () =>
      apartment.walls
        // A wall belongs to the view if any part of it runs along or inside
        // the bounds; a wall wholly in the bedrooms is skipped with them.
        .filter((wall) => {
          const lo = Math.min(wall.from[1], wall.to[1]);
          const hi = Math.max(wall.from[1], wall.to[1]);
          return lo <= bounds.maxZ + 0.01 && hi >= bounds.minZ - 0.01;
        })
        .map((wall) => clipToBounds(wall, bounds))
        .flatMap((wall) => wallRuns(wall, isNearEdge(wall, bounds))),
    [apartment.walls, bounds],
  );

  const visibleIds = useMemo(() => new Set(visible.map((r) => r.id)), [visible]);

  return (
    <group>
      <Floor bounds={bounds} />
      {runs.map((run) => (
        <WallRunMesh key={run.key} run={run} />
      ))}
      {apartment.objects
        .filter((object) => visibleIds.has(object.room))
        .map((object) => (
          <Prop key={object.id} object={object} />
        ))}
    </group>
  );
}
