/**
 * The saved sim clock on the wire and on disk (W-09). The rules that read it
 * are in `packages/sim/src/clock/saved.ts`.
 */

import { z } from 'zod';

export const savedClockSchema = z.object({
  day: z.number().int().min(1).max(100_000),
  minuteOfDay: z.number().min(0).lt(1440),
  savedAtMs: z.number().min(0),
});

export const clockHoldSchema = z
  .object({
    id: z.string().min(1).max(64),
    kind: z.string().min(1).max(32),
    fromMinute: z.number().int().min(0),
    untilMinute: z.number().int().min(0),
  })
  .refine((hold) => hold.untilMinute > hold.fromMinute);

export const simClockSaveSchema = z.object({
  clock: savedClockSchema,
  holds: z.array(clockHoldSchema).max(24),
});

export type SimClockSave = z.infer<typeof simClockSaveSchema>;
