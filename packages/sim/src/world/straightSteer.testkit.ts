/**
 * Walking a home the way a thumb does: from one door straight at the next,
 * the stick held, through the same movement the game uses. He may slide and
 * he may go round a corner; what is told is where he is stopped dead.
 */

import { MOVEMENT, type InteriorDef } from '@roomate/content';
import { clearLine, isWalkable, moveWithCollision, type Position } from './collision.js';
import { doorwaysOf, pieceOf } from './doorways.testkit.js';
import { buildObstacles } from './obstacles.js';

export interface Stop {
  readonly from: string;
  readonly to: string;
  readonly at: Position;
  readonly against: readonly string[];
}

const STEP_M = MOVEMENT.walkSpeed / 30;
/** A step inside the room, clear of the door's own jambs. */
const INSIDE_M = 0.45;
const THERE_M = 0.2;
/** Held for a second with less than this to show for it, he is stopped. */
const STOPPED_M = 0.06;
const HELD_STEPS = 30;
const MOST_STEPS = 1200;

const apart = (a: Position, b: Position): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Every straight steer between two doors with no wall between them, there and back, that stops him dead. */
export function stopsOf(home: InteriorDef): readonly Stop[] {
  const radius = MOVEMENT.radius;
  const all = buildObstacles(home);
  const walls = { ...all, boxes: all.boxes.filter((box) => pieceOf(home, box) === undefined) };
  const doors = doorwaysOf(home).flatMap((door) => {
    const wall = home.walls.find(({ id }) => id === door.wall);
    if (wall === undefined) return [];
    const alongX = Math.abs(wall.to[0] - wall.from[0]) > Math.abs(wall.to[1] - wall.from[1]);
    return [-INSIDE_M, INSIDE_M]
      .map((off) => ({
        id: `${door.wall}@${(alongX ? door.x : door.z).toFixed(2)}`,
        x: door.x + (alongX ? 0 : off),
        z: door.z + (alongX ? off : 0),
      }))
      .filter(({ x, z }) => isWalkable(x, z, radius, all));
  });
  const stops: Stop[] = [];
  for (const from of doors) {
    for (const to of doors) {
      if (from.id === to.id || !clearLine(from, to, radius, walls)) continue;
      let him: Position = { x: from.x, z: from.z };
      let mark = him;
      let held = 0;
      for (let step = 0; step < MOST_STEPS && apart(him, to) > THERE_M; step++) {
        const far = apart(him, to);
        const pace = STEP_M / far;
        him = moveWithCollision(him, (to.x - him.x) * pace, (to.z - him.z) * pace, radius, all);
        if (apart(him, mark) > STOPPED_M) [mark, held] = [him, 0];
        else held += 1;
        if (held < HELD_STEPS) continue;
        const against = all.boxes
          .filter(
            (box) =>
              Math.hypot(
                Math.max(box.minX - him.x, him.x - box.maxX, 0),
                Math.max(box.minZ - him.z, him.z - box.maxZ, 0),
              ) <
              radius + 0.08,
          )
          .map((box) => pieceOf(home, box)?.id ?? 'wall');
        stops.push({ from: from.id, to: to.id, at: him, against });
        break;
      }
    }
  }
  return stops;
}
