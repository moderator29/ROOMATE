/**
 * The flatmates a room runs, as the wire carries them.
 *
 * Who is where and on what is in the room's state (`state.flatmates`, by
 * character id): targets and rest states, never a position per frame. This
 * file is the one message, a line a flatmate says.
 * `docs/team/flatmates-contract.md` is the readable version.
 */

import { z } from 'zod';

/**
 * One flatmate as the room's state carries them (`state.flatmates`).
 *
 * A leg to walk (`walking`, from `at` to `to`) or a thing to be on
 * (`activity: 'using'`, `objectId`, `verb`, `seat`), and since which sim
 * minute. `staged` means a comedy bit is directing them: the stage's own
 * directions move the body until it is false again.
 */
export const flatmateStateSchema = z.object({
  id: z.string().min(1).max(32),
  activity: z.enum(['idle', 'walking', 'using']),
  atX: z.number(),
  atZ: z.number(),
  walking: z.boolean(),
  toX: z.number(),
  toZ: z.number(),
  /** Empty for none. */
  objectId: z.string().max(48),
  verb: z.string().max(24),
  seat: z.number().int().nonnegative(),
  since: z.number(),
  staged: z.boolean(),
});
export type FlatmateState = z.infer<typeof flatmateStateSchema>;

/** Sent to everybody in the flat when a flatmate says something. A bubble, never a voice. */
export const flatmateSaidSchema = z.object({
  /** The flatmate's character id, as the content names them. */
  id: z.string().min(1).max(32),
  text: z.string().min(1).max(240),
});
export type FlatmateSaid = z.infer<typeof flatmateSaidSchema>;

/** Message names for the above. */
export const FLATMATE_MESSAGE = {
  said: 'flatmateSaid',
} as const;
