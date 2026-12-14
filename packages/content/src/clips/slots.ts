/**
 * The poses a place can ask a raccoon for (W-07, W-08).
 *
 * A slot is what the world asks for; which clip plays in it, and what stands
 * in until that clip exists, is decided in `manifest.ts`. Furniture and places
 * name slots, never clip files, so a new clip lands in one table.
 */

export type ClipSlot =
  /* Held on furniture. */
  | 'sit'
  | 'sit-stool'
  | 'sit-step'
  | 'lie'
  | 'lie-lounger'
  /* Standing at something. */
  | 'lean-rail'
  | 'cook'
  | 'wash'
  | 'watch'
  /* Moving through a place. */
  | 'swim'
  | 'climb-stairs'
  | 'stand-lift';
