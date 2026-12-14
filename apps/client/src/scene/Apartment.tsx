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

import { useMemo } from 'react';
import { Matrix4 } from 'three';
import {
  AIRPORT_COLOURS,
  FLOOR,
  MEND_STAFF,
  PALETTE,
  PROPS,
  WALL_TRIM,
  type InteriorDef,
  type InteriorObjectDef,
  type InteriorRoomDef,
  type WallDef,
  type WallFinish,
} from '@roomate/content';
import type { CharacterId } from '@roomate/shared';
import { Scenery } from './props/Prop.tsx';
import { CharacterRig, useStaticMotion } from './CharacterRig.tsx';
import { hiddenOnCutWalls } from './props/wallMounts.ts';
import { WASH_OPACITY, warmthOf } from './props/warmth.ts';
import { box, decal, placeParts, type Part, type PlacedPart } from './props/shapes.tsx';

const EXTERIOR_HEIGHT = 2.6;
const LOW_HEIGHT = 1.1;
/** Where the green wainscot stops, from docs/VISUAL_TARGET.md. */
const RAIL_HEIGHT = 1.6;
const RAIL_THICKNESS = 0.05;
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
    .filter((o) => o.at + o.width > 0 && o.at < length);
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
function slab(bounds: Bounds): Part[] {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = bounds.minX + w / 2;
  const cz = bounds.minZ + d / 2;
  const line = 0.05;
  return [
    box(FLOOR.slabSide, [cx, -FLOOR.slab / 2, cz], [w + 0.1, FLOOR.slab, d + 0.1]),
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

/** One wall run, in its own space: length on X, height on Y. */
function wallParts(run: WallRun, finish: WallFinish): Part[] {
  const { length: l, thickness: t, height: h } = run;
  // A cut wall is a plain pale lip, like a skirting at the edge of the floor.
  if (h <= CUT_HEIGHT + 0.001) {
    return [
      box(PALETTE.trimWhite, [0, h / 2, 0], [l, h, t]),
      // A thin shadow line down the outer face, so the lip has an edge
      // without turning into a dark plank when seen from above.
      box(FLOOR.slabEdge, [0, 0.02, t / 2 + 0.004], [l, 0.04, 0.008]),
    ];
  }

  const full = h > LOW_HEIGHT + 0.001;
  const rail = full ? Math.min(finish.dado, h - 0.4) : h - WALL_TRIM.cornice - RAIL_THICKNESS;
  const upper = h - rail - RAIL_THICKNESS - WALL_TRIM.cornice;
  const parts: Part[] = [
    box(finish.lower, [0, rail / 2, 0], [l, rail, t]),
    box(finish.trim, [0, rail + RAIL_THICKNESS / 2, 0], [l, RAIL_THICKNESS, t + 0.03]),
    // Skirting at the floor and a cornice band at the top.
    box(finish.trim, [0, WALL_TRIM.skirting / 2, 0], [l, WALL_TRIM.skirting, t + 0.035]),
    box(finish.trim, [0, h - WALL_TRIM.cornice / 2, 0], [l, WALL_TRIM.cornice, t + 0.045]),
  ];
  if (upper > 0.01) {
    parts.push(box(finish.upper, [0, rail + RAIL_THICKNESS + upper / 2, 0], [l, upper, t]));
  }
  // A bumper rail stands proud of both faces, where a trolley would hit.
  if (finish.bumper !== undefined && finish.bumper.at < h - 0.1) {
    parts.push(box(finish.bumper.colour, [0, finish.bumper.at, 0], [l, 0.07, t + 0.07]));
  }
  // The wayfinding stripe, only on a wall tall enough to carry it.
  if (finish.stripe !== undefined && full) {
    const { at, height, colour } = finish.stripe;
    parts.push(box(colour, [0, at, 0], [l, height, t + 0.012]));
  }
  if (!finish.grooves) return parts;
  // Vertical panel grooves on the wainscot, as docs/VISUAL_TARGET.md asks:
  // a darker inset every half metre, cut through both faces.
  const grooveTop = rail - WALL_TRIM.skirting;
  const count = Math.floor(l / WALL_TRIM.grooveSpacing);
  for (let i = 1; i <= count; i += 1) {
    const x = -l / 2 + (i * l) / (count + 1);
    parts.push(
      box(
        WALL_TRIM.grooveColour,
        [x, WALL_TRIM.skirting + grooveTop / 2, 0],
        [WALL_TRIM.grooveWidth, grooveTop, t + WALL_TRIM.grooveDepth],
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
}

export function Apartment({ apartment, rooms, extras }: ApartmentProps): React.JSX.Element {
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

  /** The ones cut down to a lip, whose fixtures have to go with them. */
  const cutWalls = useMemo(() => walls.filter((wall) => occludes(wall, bounds)), [walls, bounds]);

  const structure = useMemo<PlacedPart[]>(() => {
    const world = new Matrix4();
    const flat: Part[] = [...slab(bounds), ...visible.flatMap(roomFloor)];
    const placed = placeParts(flat, world);
    const runs = walls.flatMap((wall) => wallRuns(wall, occludes(wall, bounds)));
    for (const run of runs) {
      placed.push(
        ...placeParts(
          wallParts(run, apartment.finish ?? PANELLED),
          new Matrix4().makeRotationY(run.angle).setPosition(run.centre[0], 0, run.centre[1]),
        ),
      );
    }
    return placed;
  }, [apartment.finish, bounds, visible, walls]);

  const objects = useMemo(() => {
    const ids = new Set(visible.map((r) => r.id));
    const own = apartment.objects.filter((object) => ids.has(object.room));
    const bought = (extras ?? []).filter((object) => ids.has(object.room));
    const all = bought.length === 0 ? own : [...own, ...bought];
    // A picture screwed to a wall the camera looks over goes when the wall
    // does. Without this it hangs in mid-air: SUGGESTIONS #26.
    const hidden = hiddenOnCutWalls(all, cutWalls);
    return hidden.size === 0 ? all : all.filter((object) => !hidden.has(object.id));
  }, [apartment.objects, cutWalls, extras, visible]);

  /* Somebody with a generated model stands there as themselves, not as a prop. */
  const props = useMemo(() => objects.filter((o) => standingRaccoon(o) === null), [objects]);
  const people = useMemo(
    () =>
      objects.flatMap((o) => {
        const who = standingRaccoon(o);
        return who === null ? [] : [{ object: o, characterId: who }];
      }),
    [objects],
  );

  return (
    <>
      <Scenery objects={props} structure={structure} />
      {people.map(({ object, characterId }) => (
        <StandingRaccoon key={object.id} object={object} characterId={characterId} />
      ))}
    </>
  );
}

/**
 * The member of staff an interior object stands for, when the cast has a
 * model of them. The Mend's nurse is the roster nurse, so the desk is kept
 * by the same raccoon a player can be, on the same clips; the pharmacist has
 * no model yet and is still built from the prop kit.
 */
function standingRaccoon(object: InteriorObjectDef): CharacterId | null {
  return object.kind === 'staff' && object.id === MEND_STAFF.nurse.objectId ? 'nurse' : null;
}

/** A raccoon on duty: standing where the object is, facing the way it does. */
function StandingRaccoon({
  object,
  characterId,
}: {
  readonly object: InteriorObjectDef;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const motion = useStaticMotion(object.x, object.z, object.rotation);
  return <CharacterRig characterId={characterId} motion={motion} />;
}
