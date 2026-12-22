/**
 * The wire contract for the devices in a flat: a fan, the AC, the
 * television. `docs/team/devices-contract.md` is the readable version.
 *
 * A client asks to set a device; the room decides with the sim's own rule
 * and writes what each device is set to into the room's state
 * (`state.devices`), where everybody reads the same one.
 */

import { z } from 'zod';
import { holdObjectIdSchema } from './holds.js';

/**
 * Ask to set a device. `setting` is an index into the device's own
 * settings, 0 is off; `targetC` is whole degrees and only an AC takes it.
 */
export const deviceSetIntentSchema = z
  .object({
    objectId: holdObjectIdSchema,
    setting: z.number().int().min(0).max(15),
    targetC: z.number().int().min(-40).max(60).optional(),
  })
  .strict();
export type DeviceSetIntent = z.infer<typeof deviceSetIntentSchema>;

/** Why a device was not set. */
export const DEVICE_REFUSALS = [
  /** This room does not keep the devices: each device still keeps its own. */
  'not-live',
  'no-such-device',
  'no-such-setting',
  /** Degrees outside the unit's range, or degrees for a thing that is not an AC. */
  'out-of-range',
  /** Not in the room of the flat the device is in. */
  'too-far',
] as const;
export const deviceRefusalSchema = z.enum(DEVICE_REFUSALS);
export type DeviceRefusal = z.infer<typeof deviceRefusalSchema>;

/** The asker's answer. Everybody else reads the new setting from the state. */
export const deviceAnswerSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    objectId: z.string(),
    setting: z.number().int().nonnegative(),
    targetC: z.number().int(),
  }),
  z.object({ ok: z.literal(false), objectId: z.string(), code: deviceRefusalSchema }),
]);
export type DeviceAnswer = z.infer<typeof deviceAnswerSchema>;

/** One device as the room's state carries it (`state.devices`, by object id). */
export const deviceStateSchema = z.object({
  objectId: z.string(),
  kind: z.string(),
  /** Index into the device's settings; 0 is off. */
  setting: z.number().int().nonnegative(),
  /** An AC's degrees. Kept while it is off, as a unit does. */
  targetC: z.number().int(),
});
export type DeviceView = z.infer<typeof deviceStateSchema>;

/** Message names for the above. */
export const DEVICE_MESSAGE = {
  set: 'deviceSet',
  answer: 'deviceAnswer',
} as const;
