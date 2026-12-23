/**
 * Which rooms of a home the camera can see.
 *
 * A home three times the size of the old flat cannot be drawn whole every
 * frame. A wall hides what is behind it, so a room can only be seen through
 * a doorway: the view starts as the camera's own width in the room it stands
 * in, and each doorway inside it opens the next room to what is left of the
 * view after passing through. The room he is in is always drawn, and looked
 * out of as well, because the walls between the lens and him are faded.
 *
 * Plan geometry only, and pure, so it is tested without a renderer.
 */

import type { InteriorRoomDef, RoomWay } from '@roomate/content';

export type Spot = readonly [number, number];

export interface PlanView {
  readonly eye: Spot;
  /** Which way the camera looks along the floor. Need not be a unit. */
  readonly towards: Spot;
  /** Half the width of the view, in radians. */
  readonly half: number;
}

/** Closer to a doorway than this, the lens may see through all of it. Metres. */
const AT_THE_DOOR = 0.6;
/** What the edge of the frame is widened by, so a room is there before it is seen. Radians. */
const MARGIN = 0.06;

type Span = readonly [number, number];

const inside = (room: InteriorRoomDef, [x, z]: Spot): boolean =>
  x >= room.x[0] && x <= room.x[1] && z >= room.z[0] && z <= room.z[1];

/** The span of the view a doorway takes up, as angles off its middle, or null behind the lens. */
function spanOf(way: RoomWay, { eye, towards }: PlanView): Span | null {
  const long = Math.hypot(towards[0], towards[1]) || 1;
  const fx = towards[0] / long;
  const fz = towards[1] / long;
  const local = ([x, z]: Spot): { ahead: number; across: number } => {
    const dx = x - eye[0];
    const dz = z - eye[1];
    return { ahead: dx * fx + dz * fz, across: dz * fx - dx * fz };
  };
  let a = local(way.from);
  let b = local(way.to);
  const near = 0.05;
  if (a.ahead < near && b.ahead < near) return null;
  /* Keep only the part in front of the lens. */
  const trim = (behind: typeof a, ahead: typeof a): typeof a => {
    const k = (near - behind.ahead) / (ahead.ahead - behind.ahead);
    return { ahead: near, across: behind.across + (ahead.across - behind.across) * k };
  };
  if (a.ahead < near) a = trim(a, b);
  else if (b.ahead < near) b = trim(b, a);
  const angles = [Math.atan2(a.across, a.ahead), Math.atan2(b.across, b.ahead)] as const;
  return [Math.min(...angles), Math.max(...angles)];
}

function distanceTo(way: RoomWay, [x, z]: Spot): number {
  const ex = way.to[0] - way.from[0];
  const ez = way.to[1] - way.from[1];
  const long = ex * ex + ez * ez;
  const k =
    long === 0
      ? 0
      : Math.min(1, Math.max(0, ((x - way.from[0]) * ex + (z - way.from[1]) * ez) / long));
  return Math.hypot(x - way.from[0] - ex * k, z - way.from[1] - ez * k);
}

/** The ids of every room some of which may be in view, the room he is in among them. */
export function roomsInView(
  rooms: readonly InteriorRoomDef[],
  ways: readonly RoomWay[],
  view: PlanView,
  focus: Spot,
): ReadonlySet<string> {
  const seen = new Set<string>();
  const whole: Span = [-view.half - MARGIN, view.half + MARGIN];
  const visit = (id: string, span: Span, path: readonly string[]): void => {
    seen.add(id);
    for (const way of ways) {
      const next = way.rooms[0] === id ? way.rooms[1] : way.rooms[1] === id ? way.rooms[0] : null;
      if (next === null || path.includes(next)) continue;
      let open: Span | null = whole;
      if (distanceTo(way, view.eye) > AT_THE_DOOR) open = spanOf(way, view);
      if (open === null) continue;
      const left: Span = [Math.max(span[0], open[0]), Math.min(span[1], open[1])];
      if (left[0] < left[1]) visit(next, left, [...path, next]);
    }
  };
  for (const start of [view.eye, focus]) {
    const room = rooms.find((r) => inside(r, start));
    if (room !== undefined) visit(room.id, whole, [room.id]);
  }
  return seen;
}
