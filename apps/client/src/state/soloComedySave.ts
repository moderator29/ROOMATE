/**
 * The solo flat's comedy memory, as it goes into the flat's save.
 *
 * What the flat remembers about itself has to outlast a reload, or the
 * second three o'clock raid is the first again: which bits happened and who
 * was caught, the nicknames, the scars, the lock bought for the fridge and
 * how long the bin has stood. The director goes too, so a reload cannot
 * buy the flat another three bits today.
 *
 * Two things are left out on purpose. The clip log is a replay record that
 * nothing reads back. A bit still waiting on its answer is dropped: its
 * setup was on a screen that no longer exists, and nobody's purse moved, so
 * it simply did not happen. Everything else comes back exactly.
 */

import { z } from 'zod';
import { BIT_ROLES, FLAT_FITTINGS, FLAT_SCARS } from '@roomate/content';
import { comedyChoiceSchema } from '@roomate/shared';
import { NO_SHOWCASE } from '@roomate/sim';
import type { SoloComedy } from '../game/soloComedy.ts';

const day = z.number().int().min(-1);
const minute = z.number().int().min(0);
const id = z.string().min(1).max(64);

const castSchema = z.partialRecord(z.enum(BIT_ROLES), id);

export const soloComedySchema = z.object({
  director: z.object({
    seed: z.number().int(),
    rng: z.object({ seed: z.number().int().min(0) }),
    day,
    firedToday: z.number().int().min(0),
    quietUntil: minute,
    nextCheckAt: minute,
    lastFiredDay: z.record(id, day),
  }),
  memory: z.object({
    bits: z
      .array(
        z.object({
          runId: id,
          bitId: id,
          day,
          cast: castSchema,
          choice: comedyChoiceSchema,
          landed: z.boolean(),
        }),
      )
      .max(500)
      .readonly(),
    nicknames: z
      .array(z.object({ who: id, name: z.string().min(1).max(80), day }))
      .max(100)
      .readonly(),
    scars: z
      .array(z.object({ scar: z.enum(FLAT_SCARS), day, untilDay: day }))
      .max(100)
      .readonly(),
  }),
  calledBackDay: day,
  binHours: z.number().finite().min(0),
  fittings: z.array(z.enum(FLAT_FITTINGS)).max(FLAT_FITTINGS.length).readonly(),
  at: z
    .object({
      day: z.number().int().min(1),
      minuteOfDay: z
        .number()
        .finite()
        .min(0)
        .lt(24 * 60),
    })
    .nullable(),
  /* Older saves have none: the flat has had no showcase yet. */
  showcase: z.object({ nightDay: z.number().int().min(-1), opened: z.boolean() }).optional(),
  /* A flat that began before there was a first morning never gets one. */
  breakfast: z.enum(['owed', 'asked', 'errand', 'home']).nullish(),
});

export type SoloComedySave = z.infer<typeof soloComedySchema>;

/** What of the solo comedy goes into the save. */
export function toComedySave(solo: SoloComedy): SoloComedySave {
  const { running: _waiting, ...director } = solo.desk.director;
  return {
    director,
    memory: solo.desk.memory,
    calledBackDay: solo.desk.calledBackDay,
    binHours: solo.binHours,
    fittings: solo.fittings,
    at: solo.at,
    showcase: solo.showcase,
    breakfast: solo.breakfast,
  };
}

/** The solo comedy back from a save, with nothing waiting and no clips. */
export function fromComedySave(saved: SoloComedySave): SoloComedy {
  return {
    desk: {
      director: { ...saved.director, running: null },
      memory: saved.memory,
      calledBackDay: saved.calledBackDay,
      clips: [],
    },
    binHours: saved.binHours,
    fittings: saved.fittings,
    at: saved.at,
    showcase: saved.showcase ?? NO_SHOWCASE,
    breakfast: saved.breakfast ?? null,
  };
}

/** A saved comedy read back, or null for anything that is not one. */
export function parseComedySave(stored: unknown): SoloComedy | null {
  const result = soloComedySchema.safeParse(stored);
  return result.success ? fromComedySave(result.data) : null;
}
