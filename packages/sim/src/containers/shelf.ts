/**
 * Where each thing stands inside a container.
 *
 * An open fridge has to show the lines that are really in it — three jars
 * are three jars, an empty fridge is empty — and it has to show them in the
 * same places every time the door opens, on every client, without sending a
 * byte about it. So this is a pure function of the lines and the cavity:
 * same lines in, same shelf out.
 *
 * It owns no art and no three.js. It is given the hollow in metres and the
 * size of each thing, and it answers with a position for every one that
 * fits and a count of the ones that did not. A shelf is finite on purpose —
 * the Chiller holds ten — so overflow is a fact to report, not a rule to
 * bend.
 */

/** The hollow inside a container, in the object's own space, in metres. */
export interface Cavity {
  readonly width: number;
  readonly depth: number;
  /** Underside of the lowest standing surface, above the object's own floor. */
  readonly floorY: number;
  /** The top of the hollow. */
  readonly ceilingY: number;
  /** How many boards divide it. Zero is one open bay. */
  readonly shelves: number;
  readonly boardThickness: number;
}

/** One board inside a container: its top surface and how deep it runs. */
export interface ShelfBoard {
  /** Height of the board's own middle, above the object's floor. */
  readonly y: number;
  readonly width: number;
  readonly depth: number;
  readonly thickness: number;
}

/** A thing waiting to be put on a shelf. */
export interface ShelvableThing {
  /** The owned line it belongs to, so taking it away can find it again. */
  readonly lineId: number;
  readonly itemId: string;
  /** How many of it there are. Each one is stood up separately. */
  readonly count: number;
  /** Width, height and depth of one of them, in metres. */
  readonly size: readonly [number, number, number];
}

/** One thing standing on a shelf, in the container's own space. */
export interface ShelvedThing {
  /** Unique within the container, and stable: line id and which of the stack. */
  readonly key: string;
  readonly lineId: number;
  readonly itemId: string;
  readonly x: number;
  /** The underside of the thing, above the object's floor. */
  readonly y: number;
  readonly z: number;
  /** A small turn, in radians, so a row does not read as a parade. */
  readonly turn: number;
}

export interface ShelfPlan {
  readonly boards: readonly ShelfBoard[];
  readonly things: readonly ShelvedThing[];
  /** How many did not fit. The screens are where a player is told why. */
  readonly leftOut: number;
}

/** Gap kept between two things on a shelf, and at the ends of a row. */
const GAP = 0.018;

/**
 * A small deterministic spread from a string.
 *
 * Not a random number: the same line is turned the same way on every client
 * and in every session, which is what lets the shelf be drawn without the
 * server saying a word about it.
 */
function spread(key: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  // Unsigned, then into -1..1.
  return ((hash >>> 0) / 0xffff_ffff) * 2 - 1;
}

/** The boards that divide a cavity, evenly spaced between floor and ceiling. */
export function boardsIn(cavity: Cavity): readonly ShelfBoard[] {
  const bays = cavity.shelves + 1;
  const height = cavity.ceilingY - cavity.floorY;
  if (bays < 2 || height <= 0) return [];
  const boards: ShelfBoard[] = [];
  for (let i = 1; i < bays; i += 1) {
    boards.push({
      y: cavity.floorY + (height * i) / bays,
      width: cavity.width,
      depth: cavity.depth,
      thickness: cavity.boardThickness,
    });
  }
  return boards;
}

/**
 * Lay things out inside a container.
 *
 * Bottom bay first, left to right, one row deep, rolling up to the next bay
 * when a row runs out of width. Oldest first is the caller's business: the
 * order the lines arrive in is the order they are stood up, so the kitchen's
 * use-it-first ordering survives into what you see.
 */
export function shelve(things: readonly ShelvableThing[], cavity: Cavity): ShelfPlan {
  const boards = boardsIn(cavity);
  const bays = cavity.shelves + 1;
  const height = cavity.ceilingY - cavity.floorY;
  const bayHeight = height / bays;
  if (height <= 0 || cavity.width <= 0) return { boards, things: [], leftOut: 0 };

  const placed: ShelvedThing[] = [];
  let bay = 0;
  let cursor = -cavity.width / 2 + GAP;
  let leftOut = 0;

  for (const thing of things) {
    const [w, h, d] = thing.size;
    // A bay is a fixed height, so a bottle too tall for one is too tall for
    // all of them. Leaving it out is honest; standing it through the board
    // above it is not.
    const tooTall = h > bayHeight - cavity.boardThickness;
    for (let n = 0; n < thing.count; n += 1) {
      // Too big for a bay, or there are no bays left: it does not go in.
      if (tooTall || w + GAP * 2 > cavity.width || bay >= bays) {
        leftOut += 1;
        continue;
      }
      if (cursor + w > cavity.width / 2 - GAP) {
        bay += 1;
        cursor = -cavity.width / 2 + GAP;
        if (bay >= bays) {
          leftOut += 1;
          continue;
        }
      }
      const key = `${thing.lineId}-${n}`;
      // Standing on the board under this bay, not floating in the middle of it.
      const standsOn =
        bay === 0 ? cavity.floorY : cavity.floorY + bayHeight * bay + cavity.boardThickness / 2;
      placed.push({
        key,
        lineId: thing.lineId,
        itemId: thing.itemId,
        x: cursor + w / 2,
        y: standsOn,
        // Towards the front of the shelf, the way a fridge is stocked: the
        // camera looks down into the bay, so a row stood at the back is hidden
        // under the board above it. A little depth to the row, so the front
        // edge is not a straight line of identical faces.
        z: -(cavity.depth - d) / 2 + d * 0.6 + spread(`${key}z`) * d * 0.18,
        turn: spread(key) * 0.3,
      });
      cursor += w + GAP;
    }
  }

  return { boards, things: placed, leftOut };
}
