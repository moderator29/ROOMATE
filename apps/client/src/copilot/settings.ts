/**
 * Nosy's privacy switches, as this player set them on this device.
 *
 * Per-viewer conveniences, so localStorage is the right home; every read and
 * write is guarded, because a private window or blocked storage must leave
 * Nosy working with its defaults rather than broken.
 */

import { create } from 'zustand';
import { z } from 'zod';

const STORAGE_KEY = 'roomate.nosy.v1';

const schema = z.object({
  hints: z.boolean().catch(true),
  where: z.boolean().catch(true),
  money: z.boolean().catch(true),
  work: z.boolean().catch(true),
  keepHistory: z.boolean().catch(true),
  /** Off until the player turns it on: only then does a question leave the device. */
  smarter: z.boolean().catch(false),
});

export type NosySettings = z.infer<typeof schema>;

export const NOSY_DEFAULTS: NosySettings = {
  hints: true,
  where: true,
  money: true,
  work: true,
  keepHistory: true,
  smarter: false,
};

/** Reads stored switches, falling back to the defaults on anything odd. */
export function parseNosySettings(stored: unknown): NosySettings {
  const parsed = schema.safeParse(stored);
  return parsed.success ? parsed.data : NOSY_DEFAULTS;
}

function read(): NosySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? NOSY_DEFAULTS : parseNosySettings(JSON.parse(raw));
  } catch {
    return NOSY_DEFAULTS;
  }
}

function write(settings: NosySettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* Storage blocked: the switch still holds for this session. */
  }
}

export interface NosySettingsStore extends NosySettings {
  readonly set: (key: keyof NosySettings, value: boolean) => void;
}

export const useNosySettings = create<NosySettingsStore>((set, get) => ({
  ...read(),
  set: (key, value) => {
    set({ [key]: value });
    const now = get();
    write({
      hints: now.hints,
      where: now.where,
      money: now.money,
      work: now.work,
      keepHistory: now.keepHistory,
      smarter: now.smarter,
    });
  },
}));
