/**
 * What is drawn after what, indoors.
 *
 * A graphics chip works out a point again for each solid thing drawn there,
 * unless something nearer is there already. Left alone, solid things are
 * drawn by material, not by nearness, so the view outside and the painted air
 * behind it were worked out in full and then covered by the walls. These come
 * in the order that covers most first. The picture is the same whichever is drawn first; only
 * the work is not. See-through things are drawn after all of these.
 *
 * People and furniture keep 0, and are drawn first.
 */
export const DRAWN = {
  /** The room itself: its walls, and everything built in with them. */
  room: 1,
  /** Covered by all that stands on it. */
  floor: 2,
  /** The painted air behind everything. */
  backdrop: 3,
  /** The far view hangs in front of the painted air, and leaves no depth of its own. */
  horizon: 4,
  /** What the windows look out on. Some of it lies farther off than the far view, and is seen over it. */
  outside: 5,
} as const;
