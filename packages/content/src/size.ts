/**
 * How big people are, against the world they live in.
 *
 * The founder, 14 December: *"make characters a bit smaller … some looks a
 * bit bigger but not big as it currently looks … some look like young
 * version"*. Three numbers answer him, and every other height in the game is
 * worked out from them:
 *
 * - `everyone` shrinks every person, the player, the roommates and the
 *   crowd alike, against a world that does not move. A door is still 2.1 m,
 *   a counter 0.92, a storey 3 m: the people got smaller, not the rooms.
 * - `adult` is the spread a grown-up may stand at, as a fraction of that.
 *   Narrow on purpose: some a little bigger, some a little smaller, nobody
 *   a giant.
 * - `young` is a child, about seven tenths of an adult. A child is not a
 *   scaled adult, so `youngBones` changes the proportions as well: a bigger
 *   head on a shorter body, by scaling bones rather than by a second model.
 *
 * `docs/DECISIONS.md`, 14 December, "Character size".
 */

export const CHARACTER_SIZE = {
  /**
   * Everyone, against the 1.6 m ruler the world was drawn for. 0.88 on
   * 14 December; 0.82 the same night, when he said they were still too big.
   * 0.76 on 23 December, "smaller and slimmer … small but noticeable":
   * 1.22 m, with `slim` below.
   */
  everyone: 0.76,
  /** What an adult's own height may be, times `everyone`. */
  adult: { min: 0.9, max: 1.05 },
  /** The people in the background: this much smaller or bigger than the cast, the same every way. */
  folk: { min: 0.95, max: 1.05 },
  /** A young person's height, times `everyone`, and the band round it. */
  young: { height: 0.72, min: 0.68, max: 0.76 },
  /**
   * The young body's proportions, as bone scales over whatever the clip
   * wrote. `torso` scales the spine from the waist up — and with it the
   * arms, which hang off it — so the body is shorter for its legs; `head`
   * is on top of that, so the head ends up `torso * head` of an adult's,
   * which is the bigger head of a child. The hips and legs are never
   * scaled: the clip puts the hips at a height, and shorter legs under
   * them would leave the feet in the air.
   */
  youngBones: { torso: 0.9, head: 1.3 },
  /**
   * How much of a body's thickness is left, about its own bones. The
   * founder, 23 December: "smaller and slimmer, not too slimmer", the Boss
   * most. The trunk's width against his height decides it: a body as broad
   * as `broad.atWidth` keeps `broad.keeps`, a lean one `lean.keeps`. Heads,
   * hands, feet and tails keep their size, so no face changes. Past `reach`
   * of his height from the bone a point only moves over, never closer.
   */
  slim: {
    lean: { atWidth: 0.1, keeps: 0.89 },
    broad: { atWidth: 0.18, keeps: 0.78 },
    reach: 0.17,
  },
} as const;

/**
 * The height the world was drawn for, in metres: a door, a counter, a seat
 * and a storey are all sized for a person this tall. The flat's fittings
 * and the street's furniture both answer to it.
 */
export const WORLD_RULER_M = 1.6;

/** How tall a person of build 1 is drawn, in metres. */
export const PERSON_HEIGHT_M = WORLD_RULER_M * CHARACTER_SIZE.everyone;
