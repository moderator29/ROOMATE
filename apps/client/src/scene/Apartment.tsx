/**
 * The flat, built from the apartment data in `packages/content`.
 *
 * Matching apartment reference 04 and the isometric boards 20 to 25: the room
 * is a dollhouse box. A floor slab with a visible thickness edge and a dark
 * line along its top; boards in the living areas and tile in the wet rooms,
 * laid from the room data; a green panelled wainscot with vertical grooves to
 * a rail at 1.6 m, pale above, a skirting at the floor and a cornice at the
 * top. Walls the camera looks over are cut to a lip so it can see in.
 */

import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Camera, Matrix4 } from 'three';
import {
  AIRPORT_COLOURS,
  DEFAULT_HOUR,
  FLOOR,
  INTERIOR_KIT,
  ladderIndexOf,
  INTERIOR_STYLES,
  styleFinish,
  type InteriorStyle,
  PALETTE,
  PROPS,
  SCALE,
  WALL_TRIM,
  type InteriorDef,
  type InteriorObjectDef,
  type InteriorRoomDef,
  type WallDef,
  type WallFinish,
  CUT_SECTION,
  seenFrom,
} from '@roomate/content';
import { DressLate } from '../perf/arriveLate.ts';
import { Scenery } from './props/Prop.tsx';
import { HouseShaders } from './props/HouseShaders.tsx';
import { interiorSwap } from './props/swap.ts';
import { hiddenOnCutWalls } from './props/wallMounts.ts';
import { WASH_OPACITY, warmthOf } from './props/warmth.ts';
import {
  box,
  decal,
  placeParts,
  type Part,
  type PartExtra,
  type PlacedPart,
  type Surface,
} from './props/shapes.tsx';
import { InteriorFloors } from './InteriorFloors.tsx';
import { KitLife } from './KitLife.tsx';
import { DevHide } from './DevHide.tsx';
import { WallArt } from './WallArt.tsx';
import { seeThroughWalls } from './camera/foregroundFade.ts';
import { inHisSight } from './inHisSight.ts';
import { cameraView, useCameraLevel } from './cameraView.ts';
import { AutoDoors } from './AutoDoors.tsx';
import { HomeInterior } from './home/HomeInterior.tsx';
import { wallRuns, windowHoles, type WallHeights, type WallRun } from './wallRuns.ts';

export { windowHoles } from './wallRuns.ts';

const EXTERIOR_HEIGHT = 2.6;
const LOW_HEIGHT = 1.1;
/** The top of a doorway in a full-height wall: the scale table's door. */
const DOOR_HEAD = SCALE.door.height;
/** Where the green wainscot stops, from docs/VISUAL_TARGET.md. */
const RAIL_HEIGHT = 1.6;
const RAIL_THICKNESS = 0.05;
/** What a wall between the camera and the room is cut down to. */
const CUT_HEIGHT = CUT_SECTION.height;
/** The floor above, seen in section on the wall tops: how thick, how far in. */
const CEILING = { slab: 0.22, reach: 0.2, colour: PROPS.steel } as const;

/** The flat as it was built before the interior kit. */
const LEGACY_HEIGHTS: WallHeights = {
  full: EXTERIOR_HEIGHT,
  low: LOW_HEIGHT,
  doorHead: DOOR_HEAD,
};

/** The interior kit: floor to ceiling, with doors to the kit's head height. */
const KIT_HEIGHTS: WallHeights = {
  full: INTERIOR_KIT.ceiling,
  low: INTERIOR_KIT.halfWall,
  doorHead: INTERIOR_KIT.doorHead,
};

interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Trim a wall to the part inside the view, so a wall belonging to a room that
 * is not being drawn does not hang in the air beside the one that is.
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
    .filter((o) => o.at + o.width / 2 > 0 && o.at - o.width / 2 < length);
  return { ...wall, from, to, openings };
}

/**
 * Whether a wall stands between the camera and the rooms behind it. The
 * camera is fixed to the south-east, so that is any wall running east to west
 * other than the north face, and any wall on the eastern edge. Those are cut
 * to a lip: the player still sees where the edge is and still collides with
 * it, but nothing hides the room.
 */
function occludes(wall: WallDef, bounds: Bounds): boolean {
  const eastWest = Math.abs(wall.to[1] - wall.from[1]) < 0.01;
  if (eastWest) return wall.from[1] > bounds.minZ + 0.01;
  return wall.from[0] >= bounds.maxX - 0.01 && wall.to[0] >= bounds.maxX - 0.01;
}

/** Slab size and joint width for the large-format floors, in metres. */
const SLAB = { stone: 1.2, asphalt: 4.8, joint: 0.022 } as const;

/**
 * A terminal's polished stone, or an apron's asphalt: one glossy surface
 * that holds the sun's highlight, and its joints. Stone runs in a large
 * square grid; asphalt has only the saw-cut joints of its pour.
 */
function slabFloor(room: InteriorRoomDef): Part[] {
  const w = room.x[1] - room.x[0];
  const d = room.z[1] - room.z[0];
  const cx = room.x[0] + w / 2;
  const cz = room.z[0] + d / 2;
  const stone = room.floor === 'stone';
  const colour = stone ? AIRPORT_COLOURS.stone : AIRPORT_COLOURS.asphalt;
  const joint = stone ? AIRPORT_COLOURS.stoneJoint : AIRPORT_COLOURS.asphaltJoint;
  const pitch = stone ? SLAB.stone : SLAB.asphalt;
  const parts: Part[] = [
    decal(colour, [cx, 0.002, cz], [w, d], { surface: stone ? 'gloss' : 'floor' }),
  ];
  for (let z = room.z[0] + pitch; z < room.z[1] - 0.01; z += pitch) {
    parts.push(decal(joint, [cx, 0.004, z], [w, SLAB.joint], { surface: 'floor' }));
  }
  for (let x = room.x[0] + pitch; x < room.x[1] - 0.01; x += pitch) {
    parts.push(decal(joint, [x, 0.004, cz], [SLAB.joint, d], { surface: 'floor' }));
  }
  return parts;
}

/** A room's footprint, for the cutaway. */
type Footprint = Pick<InteriorRoomDef, 'x' | 'z'>;

/**
 * The interior kit's cutaway: which walls come down for the camera.
 *
 * Every wall on the kit is full height, so the camera at its shallow
 * landscape pitch would see nothing past the first one. As a cutaway
 * drawing of a real building does, only what stands between the camera and
 * the room the player is in is cut: the walls on the room's south and east
 * sides and anything further out on those sides, plus the shell's own south
 * and east faces. Every other wall stands to the ceiling. With no room to
 * look into (the whole-interior stop), it is the old rule.
 */
export function cutForRoom(wall: WallDef, bounds: Bounds, room: Footprint | null): boolean {
  if (room === null) return occludes(wall, bounds);
  const eastWest = Math.abs(wall.to[1] - wall.from[1]) < 0.01;
  const minX = Math.min(wall.from[0], wall.to[0]);
  const minZ = Math.min(wall.from[1], wall.to[1]);
  const shellFront = eastWest
    ? minZ >= bounds.maxZ - 0.01
    : minX >= bounds.maxX - 0.01 && Math.max(wall.from[0], wall.to[0]) >= bounds.maxX - 0.01;
  return shellFront || minZ >= room.z[1] - 0.05 || minX >= room.x[1] - 0.05;
}

/**
 * Whether a point is on the far side of a wall's line from the middle of
 * the home: the test the life-sim cutaway cuts by. Exported for its test.
 */
export function wallFacesCamera(
  wall: WallDef,
  centre: readonly [number, number],
  camera: readonly [number, number],
): boolean {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const side = (x: number, z: number): number => (x2 - x1) * (z - z1) - (z2 - z1) * (x - x1);
  const middle = side(centre[0], centre[1]);
  const eye = side(camera[0], camera[1]);
  // A wall through the middle itself is cut when the camera is clearly off its line.
  if (Math.abs(middle) < 1e-6) return Math.abs(eye) > 1e-6;
  return Math.sign(middle) !== Math.sign(eye);
}

/**
 * Metres from the camera's spot on the plan within which a wall is cut
 * whatever side it is on: looking steeply down, a wall right beside the
 * camera fills the bottom of the frame.
 */
const BESIDE_CAMERA = 2;
/** Head height of a raccoon, metres: the height the director's aim is taken at. */
export const AIM_HEIGHT = 0.9;
/** Looking down more steeply than this, in degrees; along a wall it is the shot's own background. */
const STEEPLY_DOWN = 25;

/** The shortest distance from a point on the plan to a wall's length. */
export function distanceToWall(wall: WallDef, point: readonly [number, number]): number {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const ex = x2 - x1;
  const ez = z2 - z1;
  const length = ex * ex + ez * ez;
  const k =
    length === 0
      ? 0
      : Math.min(1, Math.max(0, ((point[0] - x1) * ex + (point[1] - z1) * ez) / length));
  return Math.hypot(point[0] - (x1 + ex * k), point[1] - (z1 + ez * k));
}

/** Whether a wall's own length crosses the sight line from the camera to its aim on the floor. */
export function crossesSight(
  wall: WallDef,
  aim: readonly [number, number],
  camera: readonly [number, number],
): boolean {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const cross = (ax: number, az: number, bx: number, bz: number): number => ax * bz - az * bx;
  const ex = x2 - x1;
  const ez = z2 - z1;
  const sx = aim[0] - camera[0];
  const sz = aim[1] - camera[1];
  const under = cross(sx, sz, ex, ez);
  if (Math.abs(under) < 1e-9) return false;
  const qx = x1 - camera[0];
  const qz = z1 - camera[1];
  const along = cross(qx, qz, ex, ez) / under;
  const onWall = cross(qx, qz, sx, sz) / under;
  return along > 0 && along < 1 && onWall >= -0.05 && onWall <= 1.05;
}

/**
 * The walls that go for a directed camera at `eye`, looking past `aim` at the
 * height of a head: those between it and the middle of the home, those
 * between it and what it looks at, and, looking steeply down, those right
 * beside it.
 */
export function wallsCutFor(
  walls: readonly WallDef[],
  centre: readonly [number, number],
  eye: readonly [number, number, number],
  aim: readonly [number, number] | undefined,
): readonly WallDef[] {
  const [x, y, z] = eye;
  const away = aim === undefined ? 0 : Math.hypot(aim[0] - x, aim[1] - z);
  /* Looking level or up there is no such spot, and it is told as where the camera stands. */
  const level = aim !== undefined && away < 1e-3;
  const down = level ? 0 : (Math.atan2(y - AIM_HEIGHT, away) * 180) / Math.PI;
  const overTheTop = down > STEEPLY_DOWN;
  return walls.filter(
    (wall) =>
      wallFacesCamera(wall, centre, [x, z]) ||
      (aim !== undefined && crossesSight(wall, aim, [x, z])) ||
      (overTheTop && distanceToWall(wall, [x, z]) < BESIDE_CAMERA),
  );
}

/**
 * The walls the orbiting camera looks over, as a set that changes only when
 * the camera crosses a wall's line: a handful of renders in a whole orbit.
 */
function useCameraSideCut(
  walls: readonly WallDef[],
  bounds: Bounds,
  cutFrom: { readonly current: readonly [number, number, number] } | undefined,
  cutAim: { readonly current: readonly [number, number] } | undefined,
): ReadonlySet<string> | null {
  const [cut, setCut] = useState<ReadonlySet<string> | null>(null);
  const key = useRef('');
  useFrame(() => {
    if (cutFrom === undefined) return;
    const centre: readonly [number, number] = [
      (bounds.minX + bounds.maxX) / 2,
      (bounds.minZ + bounds.maxZ) / 2,
    ];
    // A wall goes if it stands between the camera and the middle of the
    // home, or between the camera and what it is looking at: a wall beside
    // a camera pushed in close is in the shot even when the middle is not.
    const ids = wallsCutFor(walls, centre, cutFrom.current, cutAim?.current).map((w) => w.id);
    const next = ids.join(',');
    if (next === key.current) return;
    key.current = next;
    setCut(new Set(ids));
  });
  return cutFrom === undefined ? null : cut;
}

/**
 * The room the player is in, read from the moving focus every frame and
 * set only when it changes: walking through a door is a handful of renders
 * in a session, walking round a room is none.
 */
function useFocusRoom(
  rooms: readonly InteriorRoomDef[],
  focusRef: { readonly current: readonly [number, number, number] } | undefined,
  enabled: boolean,
): InteriorRoomDef | null {
  const [room, setRoom] = useState<InteriorRoomDef | null>(null);
  const last = useRef<InteriorRoomDef | null>(null);
  useFrame(() => {
    if (!enabled || focusRef === undefined) return;
    const [x, , z] = focusRef.current;
    const inside = rooms.find((r) => x >= r.x[0] && x < r.x[1] && z >= r.z[0] && z < r.z[1]);
    // In a doorway the player is in no room: keep the last one rather than
    // throw the walls up and down while they cross the threshold.
    if (inside === undefined || inside === last.current) return;
    last.current = inside;
    setRoom(inside);
  });
  return enabled ? room : null;
}

/**
 * Whether the low indoor camera is framing the room: anywhere below the
 * building stop (`CameraRig`'s `lowCameraShare`). Read from the rig's own
 * record every frame and set only when it crosses the line.
 */
function useLowCamera(enabled: boolean): boolean {
  const [low, setLow] = useState(() => cameraView.position < ladderIndexOf('building'));
  useFrame(() => {
    if (!enabled) return;
    const now = cameraView.position < ladderIndexOf('building');
    if (now !== low) setLow(now);
  });
  return enabled && low;
}

/**
 * The lining round every doorway in a full-height wall: a jamb each side
 * and a head across the top, in the style's trim, standing proud of both
 * faces. In the wall's own space, origin at its middle.
 */
function doorLinings(wall: WallDef, heights: WallHeights, trim: string): Part[] {
  const length = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]);
  const { width: a, proud } = INTERIOR_KIT.architrave;
  const depth = wall.thickness + proud * 2;
  const parts: Part[] = [];
  for (const opening of wall.openings ?? []) {
    const start = Math.max(0, opening.at - opening.width / 2) - length / 2;
    const end = Math.min(length, opening.at + opening.width / 2) - length / 2;
    if (end - start < 0.3) continue;
    const head = heights.doorHead;
    parts.push(
      box(trim, [start + a / 2, head / 2, 0], [a, head, depth]),
      box(trim, [end - a / 2, head / 2, 0], [a, head, depth]),
      box(trim, [(start + end) / 2, head + a / 2, 0], [end - start, a, depth]),
    );
  }
  return parts;
}

/** How far past the walls the low camera may stand, in metres: its arm at the resting stop. */
const LENS_OUT = 6;

/** The ceiling over one room: a slab at the ceiling line, the floor above in section. */
function roomCeiling(room: Footprint, top: number, colour: string, extra: PartExtra = {}): Part {
  const w = room.x[1] - room.x[0];
  const d = room.z[1] - room.z[0];
  return box(
    colour,
    [room.x[0] + w / 2, top + INTERIOR_KIT.ceilingSlab / 2, room.z[0] + d / 2],
    [w, INTERIOR_KIT.ceilingSlab, d],
    extra,
  );
}

/** Whether a room lies wholly in front of the room the player is in. */
function inFrontOf(room: Footprint, focus: Footprint): boolean {
  return room.z[0] >= focus.z[1] - 0.05 || room.x[0] >= focus.x[1] - 0.05;
}

/** The floor of one room: its surface, then the joints painted on it. */
function roomFloor(room: InteriorRoomDef): Part[] {
  const w = room.x[1] - room.x[0];
  const d = room.z[1] - room.z[0];
  const cx = room.x[0] + w / 2;
  const cz = room.z[0] + d / 2;
  if (room.floor === 'stone' || room.floor === 'asphalt') return slabFloor(room);
  const board = room.floor === 'board';
  const surface = board ? PALETTE.floorWood : PROPS.tilePale;
  const joint = board ? FLOOR.boardJoint : FLOOR.tileJoint;
  const parts: Part[] = [
    decal(surface, [cx, 0.002, cz], [w, d], { surface: 'floor' }),
    // A breath of the room's own warmth over its floor. One sun and one
    // fill light the whole flat, so this is the only way a kitchen can read
    // cooler than a living room without costing a light.
    decal(
      (room.warmth ?? warmthOf(room.id)) === 'cool' ? PROPS.glowCool : PROPS.glowWarm,
      [cx, 0.006, cz],
      [w, d],
      {
        surface: 'soft',
        opacity: WASH_OPACITY,
      },
    ),
  ];

  // Boards run east to west, so their long joints are lines of constant z.
  const pitch = board ? FLOOR.boardWidth : FLOOR.tile;
  for (let z = room.z[0] + pitch; z < room.z[1] - 0.01; z += pitch) {
    parts.push(decal(joint, [cx, 0.004, z], [w, FLOOR.jointWidth], { surface: 'floor' }));
  }
  // Boards are staggered: a short end joint every run, offset row by row.
  // Tiles are square, so they get the same line in the other direction.
  if (board) {
    let row = 0;
    for (let z = room.z[0]; z < room.z[1] - 0.01; z += pitch) {
      const offset = (row % 2) * (FLOOR.boardRun / 2);
      for (let x = room.x[0] + offset + 0.4; x < room.x[1] - 0.1; x += FLOOR.boardRun) {
        parts.push(
          decal(
            joint,
            [x, 0.004, z + pitch / 2],
            [FLOOR.jointWidth, Math.min(pitch, room.z[1] - z)],
            {
              surface: 'floor',
            },
          ),
        );
      }
      row += 1;
    }
  } else {
    for (let x = room.x[0] + pitch; x < room.x[1] - 0.01; x += pitch) {
      parts.push(decal(joint, [x, 0.004, cz], [FLOOR.jointWidth, d], { surface: 'floor' }));
    }
  }
  return parts;
}

/** The slab the whole flat sits on: a thickness edge and a dark top line. */
function slab(bounds: Bounds, edged: boolean): Part[] {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = bounds.minX + w / 2;
  const cz = bounds.minZ + d / 2;
  const line = 0.05;
  const side = box(FLOOR.slabSide, [cx, -FLOOR.slab / 2, cz], [w + 0.1, FLOOR.slab, d + 0.1]);
  /* Where the floors run on past the walls there is no edge to draw. */
  if (!edged) return [side];
  return [
    side,
    // The dark line around the top edge is what reads as a cut-away box.
    box(
      FLOOR.slabEdge,
      [cx, -line / 2 + 0.001, bounds.maxZ + 0.05 - line / 2],
      [w + 0.1, line, line],
    ),
    box(
      FLOOR.slabEdge,
      [cx, -line / 2 + 0.001, bounds.minZ - 0.05 + line / 2],
      [w + 0.1, line, line],
    ),
    box(
      FLOOR.slabEdge,
      [bounds.maxX + 0.05 - line / 2, -line / 2 + 0.001, cz],
      [line, line, d + 0.1],
    ),
    box(
      FLOOR.slabEdge,
      [bounds.minX - 0.05 + line / 2, -line / 2 + 0.001, cz],
      [line, line, d + 0.1],
    ),
  ];
}

/** The flat's own walls: green panelled wainscot to a rail, pale above. */
const PANELLED: WallFinish = {
  lower: PALETTE.wallGreen,
  upper: PALETTE.wallUpper,
  trim: PALETTE.trimWhite,
  dado: RAIL_HEIGHT,
  grooves: true,
};

/** Every layer that falls inside a run's band, as boxes. */
function clippedLayers(
  run: WallRun,
  layers: readonly (readonly [string, number, number, number, (Surface | undefined)?])[],
): Part[] {
  const [low, high] = run.band ?? [0, run.height];
  const parts: Part[] = [];
  for (const [colour, from, to, depth, surface] of layers) {
    const bottom = Math.max(from, low);
    const top = Math.min(to, high);
    if (top - bottom > 0.005) {
      parts.push(
        box(
          colour,
          [0, (bottom + top) / 2, 0],
          [run.length, top - bottom, depth],
          surface === undefined ? {} : { surface },
        ),
      );
    }
  }
  return parts;
}

/**
 * The interior kit's wall: plaster floor to ceiling and a slim skirting
 * standing proud of it. No rail, no cornice, no panelling: the modern clean
 * line of `ref-modern-duplex-street.jpg`, carried inside.
 */
function plainWall(run: WallRun, finish: WallFinish): Part[] {
  const { thickness: t, height: h } = run;
  const skirting = INTERIOR_KIT.skirting;
  const layers: (readonly [string, number, number, number, (Surface | undefined)?])[] = [
    [finish.lower, 0, h, t, finish.texture],
    [finish.trim, 0, skirting.height, t + skirting.proud * 2],
  ];
  if (finish.bumper !== undefined && finish.bumper.at < h - 0.1) {
    const { at, colour } = finish.bumper;
    layers.push([colour, at - 0.06, at + 0.06, t + 0.05]);
  }
  return clippedLayers(run, layers);
}

/** One wall run, in its own space: length on X, height on Y. */
function wallParts(run: WallRun, finish: WallFinish): Part[] {
  const { length: l, thickness: t, height: h } = run;
  // A cut wall is drawn in section: its own plaster and skirting under the cut face.
  if (h <= CUT_HEIGHT + 0.001) {
    const cap = CUT_SECTION.capHeight;
    const skirting = Math.min(WALL_TRIM.skirting, h - cap);
    return [
      box(finish.lower, [0, (h - cap) / 2, 0], [l, h - cap, t]),
      box(finish.trim, [0, skirting / 2, 0], [l, skirting, t + 0.03]),
      box(CUT_SECTION.cap, [0, h - cap / 2, 0], [l + 0.004, cap, t + 0.004]),
    ];
  }

  if (finish.plain === true) return plainWall(run, finish);

  const full = h > LOW_HEIGHT + 0.001;
  const rail = full ? Math.min(finish.dado, h - 0.4) : h - WALL_TRIM.cornice - RAIL_THICKNESS;
  const [low, high] = run.band ?? [0, h];
  /*
   * Every layer of the wall as a span of height, each clipped to the band
   * this run draws: a stretch under a window keeps its skirting and its
   * lower finish, a stretch over one keeps its plaster and its cornice, and
   * the rail lines up across the window because it is the same rail.
   */
  const layers: (readonly [string, number, number, number])[] = [
    [finish.lower, 0, rail, t],
    [finish.trim, rail, rail + RAIL_THICKNESS, t + 0.03],
    // Skirting at the floor and a cornice band at the top.
    [finish.trim, 0, WALL_TRIM.skirting, t + 0.035],
    [finish.trim, h - WALL_TRIM.cornice, h, t + 0.045],
    [finish.upper, rail + RAIL_THICKNESS, h - WALL_TRIM.cornice, t],
  ];
  // A bumper rail stands proud of both faces, where a trolley would hit.
  if (finish.bumper !== undefined && finish.bumper.at < h - 0.1) {
    const { at, colour } = finish.bumper;
    layers.push([colour, at - 0.035, at + 0.035, t + 0.07]);
  }
  // The wayfinding stripe, only on a wall tall enough to carry it.
  if (finish.stripe !== undefined && full) {
    const { at, height, colour } = finish.stripe;
    layers.push([colour, at - height / 2, at + height / 2, t + 0.012]);
  }
  const parts: Part[] = [];
  for (const [colour, from, to, depth] of layers) {
    const bottom = Math.max(from, low);
    const top = Math.min(to, high);
    if (top - bottom > 0.005) {
      parts.push(box(colour, [0, (bottom + top) / 2, 0], [l, top - bottom, depth]));
    }
  }
  if (!finish.grooves) return parts;
  // Vertical panel grooves on the wainscot, as docs/VISUAL_TARGET.md asks:
  // a darker inset every half metre, cut through both faces.
  const grooveBottom = Math.max(WALL_TRIM.skirting, low);
  const grooveTop = Math.min(rail, high);
  const count = Math.floor(l / WALL_TRIM.grooveSpacing);
  for (let i = 1; i <= count && grooveTop - grooveBottom > 0.01; i += 1) {
    const x = -l / 2 + (i * l) / (count + 1);
    parts.push(
      box(
        WALL_TRIM.grooveColour,
        [x, (grooveBottom + grooveTop) / 2, 0],
        [WALL_TRIM.grooveWidth, grooveTop - grooveBottom, t + WALL_TRIM.grooveDepth],
      ),
    );
  }
  return parts;
}

export interface ApartmentProps {
  /** The interior to build: the flat, a landing, anything with rooms. */
  readonly apartment: InteriorDef;
  /** Which rooms to build. Left out, the whole interior is drawn. */
  readonly rooms?: readonly string[] | undefined;
  /**
   * Objects the interior's own data does not hold: the things the player
   * bought and put down.
   *
   * They go through exactly the path the flat's own furniture goes through —
   * one builder per kind, then merged by material — so a bought lamp costs no
   * draw call of its own. That is the whole reason a placement is turned into
   * an ordinary `InteriorObjectDef` before it ever reaches the scene.
   */
  readonly extras?: readonly InteriorObjectDef[] | undefined;
  /**
   * Where the player is, read every frame. On the interior kit it decides
   * which room the cutaway opens; left out, the whole interior is cut the
   * old way.
   */
  readonly focusRef?: { readonly current: readonly [number, number, number] } | undefined;
  /**
   * The life-sim cutaway: where the camera stands, read every frame. Every
   * wall with the camera on its far side from the middle of the home is cut
   * to a lip, whichever way the camera has orbited, and no ceilings are
   * drawn, so nothing that hangs from one is either. Left out, the
   * player-led cutaway above decides.
   */
  readonly cutFrom?: { readonly current: readonly [number, number, number] } | undefined;
  /** Where on the floor that camera is looking: walls across the sight line go too. */
  readonly cutAim?: { readonly current: readonly [number, number] } | undefined;
}

/**
 * Any interior. A home on the home kit (`shell`) is drawn room by room by
 * `HomeInterior`; everything else is built whole, below.
 */
export function Apartment({
  hour = DEFAULT_HOUR,
  ...props
}: ApartmentProps & { readonly hour?: number }): React.JSX.Element {
  const { apartment, extras, focusRef } = props;
  /*
   * In play, always: a piece may land after the door in any home, whether it
   * was left for later or its file was slow.
   */
  const arriving = useContext(DressLate);
  const { shell } = apartment;
  return (
    <>
      {arriving && <HouseShaders />}
      {shell !== undefined && focusRef !== undefined ? (
        <HomeInterior
          home={apartment}
          shell={shell}
          extras={extras}
          focusRef={focusRef}
          hour={hour}
        />
      ) : (
        <WholeInterior {...props} />
      )}
    </>
  );
}

/** What hangs from a ceiling, and so goes when the ceilings do. */
const CEILING_HUNG: ReadonlySet<string> = new Set(['ceiling-light', 'ceiling-fan', 'pendant-lamp']);

/** Kept while only the hour moves: nothing it builds goes by the clock. */
const NOTHING: readonly PlacedPart[] = [];

/** The list he had before for as long as it holds the same things, so what is made from it stays made. */
function useSame<T>(list: readonly T[]): readonly T[] {
  const kept = useRef(list);
  const same =
    kept.current.length === list.length && list.every((one, i) => one === kept.current[i]);
  if (!same) kept.current = list;
  return kept.current;
}

const WholeInterior = memo(function WholeInterior({
  apartment,
  rooms,
  extras,
  focusRef,
  cutFrom,
  cutAim,
}: ApartmentProps): React.JSX.Element {
  const visible = useMemo(
    () => (rooms ? apartment.rooms.filter((r) => rooms.includes(r.id)) : apartment.rooms),
    [apartment.rooms, rooms],
  );
  const style: InteriorStyle | undefined =
    apartment.style === undefined ? undefined : INTERIOR_STYLES[apartment.style];
  const heights = useMemo<WallHeights>(
    () =>
      style === undefined
        ? LEGACY_HEIGHTS
        : { ...KIT_HEIGHTS, full: apartment.ceiling ?? KIT_HEIGHTS.full },
    [style, apartment.ceiling],
  );
  const swap = useMemo(
    () => interiorSwap(apartment.id, apartment.style),
    [apartment.id, apartment.style],
  );
  const close = useCameraLevel() === 'character';
  /*
   * The low indoor camera stands inside the room under the ceiling: the
   * walls stay whole (the near ones fade, `camera/wallFade.ts`) and the
   * ceiling is drawn over every room, the one he is in included.
   */
  const lowCamera = useLowCamera(style !== undefined && focusRef !== undefined);
  const low = cutFrom === undefined && lowCamera;
  /*
   * Only a view from above cuts its walls for the room he is in. Followed
   * under the low camera too, it had the whole flat merged again and sent to
   * the card at every doorway he walked through, for the same picture.
   */
  const playerRoom = useFocusRoom(visible, focusRef, style !== undefined && close && !low);
  const focusRoom = cutFrom === undefined ? playerRoom : null;

  const bounds = useMemo<Bounds>(
    () => ({
      minX: Math.min(...visible.map((r) => r.x[0])),
      maxX: Math.max(...visible.map((r) => r.x[1])),
      minZ: Math.min(...visible.map((r) => r.z[0])),
      maxZ: Math.max(...visible.map((r) => r.z[1])),
    }),
    [visible],
  );

  /** The walls this view actually builds, clipped to what it can see. */
  const walls = useMemo<WallDef[]>(
    () =>
      apartment.walls
        // A wall belongs to the view if any part of it runs inside the bounds.
        .filter((wall) => {
          const lo = Math.min(wall.from[1], wall.to[1]);
          const hi = Math.max(wall.from[1], wall.to[1]);
          const left = Math.min(wall.from[0], wall.to[0]);
          const right = Math.max(wall.from[0], wall.to[0]);
          return (
            lo <= bounds.maxZ + 0.01 &&
            hi >= bounds.minZ - 0.01 &&
            left <= bounds.maxX + 0.01 &&
            right >= bounds.minX - 0.01
          );
        })
        .map((wall) => clipToBounds(wall, bounds)),
    [apartment.walls, bounds],
  );

  const facingCut = useCameraSideCut(walls, bounds, cutFrom, cutAim);
  /** The ones cut down to a lip, whose fixtures have to go with them. */
  const cutWalls = useMemo(
    () =>
      facingCut !== null
        ? walls.filter((wall) => facingCut.has(wall.id))
        : low
          ? []
          : walls.filter((wall) =>
              style === undefined ? occludes(wall, bounds) : cutForRoom(wall, bounds, focusRoom),
            ),
    [walls, bounds, style, focusRoom, low, facingCut],
  );
  const cutIds = useMemo(() => new Set(cutWalls.map((wall) => wall.id)), [cutWalls]);

  /** The windows cut through a wall, so the street shows through them. */
  const holes = useMemo(
    () => windowHoles(walls, apartment.objects, cutIds),
    [walls, apartment.objects, cutIds],
  );

  const { structure, wallParts: wallPlaced } = useMemo(() => {
    const world = new Matrix4();
    // On the kit the floors are their own lit, textured meshes.
    const flat: Part[] =
      style === undefined
        ? [...slab(bounds, true), ...visible.flatMap(roomFloor)]
        : slab(bounds, !low);
    if (style !== undefined && low) {
      // Under the low camera every room has its ceiling, his own included,
      // so the downlights and the pendant hang from something.
      // Warm white plaster seen from below, and it casts no shadow: the
      // room is lit by its glazing, its downlights and its lamps, not
      // left in the shade of the slab over it.
      for (const room of visible) {
        flat.push(roomCeiling(room, heights.full, PROPS.applianceWhite, { surface: 'floor' }));
      }
      /*
       * The lens stands south-east of him, and in a room on those two sides
       * that is outside the wall. So the ceiling runs on over it, and the
       * floors under it (`InteriorFloors`), or the picture is topped by the
       * sky and footed by the building's own face.
       */
      const { minX, maxX, minZ, maxZ } = bounds;
      for (const over of [
        { x: [minX, maxX + LENS_OUT], z: [maxZ, maxZ + LENS_OUT] },
        { x: [maxX, maxX + LENS_OUT], z: [minZ, maxZ] },
      ] as const) {
        flat.push(roomCeiling(over, heights.full, PROPS.applianceWhite, { surface: 'floor' }));
      }
      /* And the west wall with them: sideways, a phone saw past its end to the field. */
      const side = styleFinish(style, undefined);
      const along = maxZ + LENS_OUT / 2;
      flat.push(
        box(side.upper, [minX, heights.full / 2, along], [0.2, heights.full, LENS_OUT], {
          surface: 'floor',
        }),
        box(side.trim, [minX + 0.105, 0.05, along], [0.02, 0.1, LENS_OUT], { surface: 'floor' }),
      );
    } else if (style !== undefined && focusRoom !== null) {
      // The ceiling over every room behind the one the player is in, so the
      // building reads as storeys rather than open-topped boxes.
      for (const room of visible) {
        if (room === focusRoom || inFrontOf(room, focusRoom)) continue;
        flat.push(roomCeiling(room, heights.full, CEILING.colour));
      }
    }
    const floorAndCeiling = placeParts(flat, world);
    const placed: PlacedPart[] = [];
    for (const wall of walls) {
      const cut = cutIds.has(wall.id);
      const finish =
        style === undefined ? (apartment.finish ?? PANELLED) : styleFinish(style, wall.feature);
      for (const run of wallRuns(wall, cut, holes, heights)) {
        placed.push(
          ...placeParts(
            wallParts(run, finish),
            new Matrix4().makeRotationY(run.angle).setPosition(run.centre[0], 0, run.centre[1]),
          ),
        );
      }
      if (style !== undefined && !cut && wall.kind !== 'low') {
        const [x1, z1] = wall.from;
        const [x2, z2] = wall.to;
        placed.push(
          ...placeParts(
            doorLinings(wall, heights, style.trim),
            new Matrix4()
              .makeRotationY(Math.atan2(-(z2 - z1), x2 - x1))
              .setPosition((x1 + x2) / 2, 0, (z1 + z2) / 2),
          ),
        );
      }
    }
    /*
     * The ceiling, cut. Over every wall the camera looks at rather than over,
     * the slab of the floor above sits on the wall top and runs a little into
     * the room, the way a section through a real building shows it. The rest
     * of the ceiling is lifted away for the camera (`docs/QUALITY-BAR.md`:
     * ceilings indoors, faded only for an overhead camera).
     */
    const ceiling = heights.full;
    for (const wall of walls) {
      const carries = style === undefined ? wall.kind === 'exterior' : wall.kind !== 'low';
      if (!carries || cutIds.has(wall.id)) continue;
      const [x1, z1] = wall.from;
      const [x2, z2] = wall.to;
      const length = Math.hypot(x2 - x1, z2 - z1);
      if (length < 0.05) continue;
      placed.push(
        ...placeParts(
          [
            /* Concrete in section, with the dark line the floor slab has. */
            box(
              CEILING.colour,
              [0, ceiling + CEILING.slab / 2, 0],
              [length + wall.thickness, CEILING.slab, wall.thickness + CEILING.reach * 2],
            ),
            ...[-1, 1].map((side) =>
              box(
                FLOOR.slabEdge,
                [0, ceiling + 0.012, side * (CEILING.reach + wall.thickness / 2 + 0.002)],
                [length + wall.thickness, 0.024, 0.01],
              ),
            ),
          ],
          new Matrix4()
            .makeRotationY(Math.atan2(-(z2 - z1), x2 - x1))
            .setPosition((x1 + x2) / 2, 0, (z1 + z2) / 2),
        ),
      );
    }
    return { structure: floorAndCeiling, wallParts: placed };
  }, [apartment.finish, bounds, visible, walls, holes, cutIds, style, heights, focusRoom, low]);

  const objects = useMemo(() => {
    const ids = new Set(visible.map((r) => r.id));
    const own = apartment.objects.filter((object) => ids.has(object.room));
    const bought = (extras ?? []).filter((object) => ids.has(object.room));
    const placed = bought.length === 0 ? own : [...own, ...bought];
    // With no ceiling drawn, a light or a fan hung from one floats in the air.
    const all =
      cutFrom === undefined ? placed : placed.filter((object) => !CEILING_HUNG.has(object.kind));
    // A picture screwed to a wall the camera looks over goes when the wall
    // does. Without this it hangs in mid-air: SUGGESTIONS #26.
    const hidden = hiddenOnCutWalls(all, cutWalls);
    return hidden.size === 0 ? all : all.filter((object) => !hidden.has(object.id));
  }, [apartment.objects, cutFrom, cutWalls, extras, visible]);

  /*
   * A `staff` object marks a post, not a person: who stands there is the
   * rota's answer at this minute (Lane 22, `sim/atwork/staffing.ts`), drawn
   * by the place's people. Drawing a figure here too put the day nurse at
   * the desk at three in the morning.
   */
  const props = useMemo(() => objects.filter((o) => o.kind !== 'staff'), [objects]);
  /*
   * What he brought in and what neglect left lying about is merged by itself.
   * One heap of dishes used to have every wall and cupboard of the flat
   * merged and sent to the card again, in the middle of whatever he was doing.
   */
  const { fitted, brought } = useMemo(() => {
    const came = new Set((extras ?? []).map((object) => object.id));
    return {
      fitted: props.filter((object) => !came.has(object.id)),
      brought: props.filter((object) => came.has(object.id)),
    };
  }, [props, extras]);
  const standingHere = useSame(fitted);

  /* What stands behind one of these is not drawn across the room he is in. */
  useEffect(
    () => (low ? seeThroughWalls(walls.filter((wall) => wall.kind !== 'low')) : undefined),
    [low, walls],
  );

  /* Read as the home mounts: the camera is told where he stands before that (`openViewAt`). */
  const behindDoors = useMemo(() => {
    const [x, , z] = focusRef?.current ?? [];
    if (x === undefined || z === undefined) return undefined;
    const hidden = apartment.objects.filter((object) => !seenFrom(apartment, { x, z }, object));
    return {
      ids: new Set(hidden.map(({ id }) => id)),
      inSight: (object: InteriorObjectDef, camera: Camera) => inHisSight(apartment, object, camera),
    };
  }, [apartment, focusRef]);

  return (
    <>
      <Scenery
        objects={standingHere}
        structure={structure}
        behindDoors={behindDoors}
        walls={wallPlaced}
        swap={swap}
        shaded={apartment.light !== undefined}
      />
      {brought.length > 0 && (
        <Scenery
          objects={brought}
          among={props}
          behindDoors={behindDoors}
          structure={NOTHING}
          swap={swap}
          shaded={apartment.light !== undefined}
        />
      )}
      {style === undefined ? null : (
        <InteriorFloors
          rooms={visible}
          style={style}
          lamplit={apartment.light !== undefined}
          past={low ? LENS_OUT : 0}
        />
      )}
      <KitLife objects={objects} />
      <WallArt objects={objects} />
      <DevHide />
      {focusRef === undefined ? null : (
        <AutoDoors
          walls={walls}
          cut={cutIds}
          objects={apartment.objects}
          doorHead={heights.doorHead}
          focusRef={focusRef}
        />
      )}
    </>
  );
});
