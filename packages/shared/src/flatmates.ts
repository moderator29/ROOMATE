/**
 * The flatmates a room runs, as the wire carries them.
 *
 * Who is where and on what is in the room's state (`state.flatmates`, by
 * character id): targets and rest states, never a position per frame. This
 * file is the one message, a line a flatmate says.
 * `docs/team/flatmates-contract.md` is the readable version.
 */

import { z } from 'zod';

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
