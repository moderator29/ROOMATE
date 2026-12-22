/**
 * Which home a shared flat is.
 *
 * A flat's room is one home from the moment it opens until it closes, and
 * the server says which. A client asks for the home it would like to open;
 * the answer names the home the room is, and that is the one everybody in
 * it draws, whatever their own settings say. A home the server does not
 * serve is never opened half working: the flat opens as the present one,
 * and the answer says so.
 */

import { z } from 'zod';

/** A home by its interior's id: `flat-3b`, `loft-3b`. */
export const homePlaceIdSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** The body of `POST /rooms`. An older client sends none. */
export const openHouseSchema = z.object({ home: homePlaceIdSchema.optional() });
export type OpenHouseAsk = z.infer<typeof openHouseSchema>;

/** Why a flat is not the home that was asked for. */
export const HOME_ANSWERS = [
  /** This server does not serve that home. Everybody is in the present flat. */
  'not-served',
  /** The flat was already open as another home, and stays it. */
  'already-open',
] as const;
export const homeAnswerCodeSchema = z.enum(HOME_ANSWERS);

/** What `POST /rooms` answers. */
export const houseOpenedSchema = z.object({
  code: z.string().min(1),
  roomId: z.string().min(1),
  /** The home the flat is. Absent from a server older than this. */
  home: homePlaceIdSchema.optional(),
  /** Set when that is not the home asked for. A reason from a later server is no reason to refuse the flat. */
  why: homeAnswerCodeSchema.optional().catch(undefined),
});

/**
 * Sent to one player as they walk in, when the home they asked for is not
 * the home they are in. `home` is what to draw; it is in the room's state
 * (`state.home`) for everybody as well.
 */
export const homeInsteadSchema = z.object({
  asked: homePlaceIdSchema,
  home: homePlaceIdSchema,
  why: homeAnswerCodeSchema,
});
export type HomeInstead = z.infer<typeof homeInsteadSchema>;

export const HOME_MESSAGE = { instead: 'homeInstead' } as const;
