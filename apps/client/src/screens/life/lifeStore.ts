/**
 * The Spell the flat is living through, as the shell holds it.
 *
 * Every rule is in `packages/sim/src/life`: whether a Spell may start, when
 * a stage turns, what an action costs, what an ending leaves behind. This
 * store owns none of them. It holds the state those functions take and give
 * back, writes it to localStorage with a fallback on every field, and calls
 * into the simulation for every movement.
 *
 * Three rules it keeps, and they are the ones worth saying out loud:
 *
 * - **Nothing here prices anything.** A remedy, a bill and a night out are
 *   all read off the definition by the sim. The store hands over what is in
 *   the purse and is told whether that was enough.
 * - **It advances on the sim clock.** `advanceSpell` is called with the
 *   flat's own `{day, minuteOfDay}`, so a Spell moves while the game runs
 *   and not while a browser tab sits open.
 * - **Looking after somebody is recorded against the raccoon who did it.**
 *   The bond points land in `bonds`, keyed by character, which is what the
 *   roommate screens read.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { z } from 'zod';
import {
  CHARACTERS,
  ECONOMY,
  ILLNESS,
  NIGHT_OUT,
  spellById,
  type CharacterId,
  type Spell,
  type SpellDef,
} from '@roomate/content';
import {
  actOnSpell,
  advanceSpell,
  applyNeedDeltas,
  beginSpell,
  bondPerGuest,
  canAffordNight,
  createNeeds,
  hoursBetween,
  illnessDue,
  illnessRisk,
  outcomeOf,
  quoteNight,
  splitBill,
  spellNeedDrift,
  type SpellOutcome,
  type SpellRefusalId,
} from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';

const STORAGE_KEY = 'roomate.life.v1';

/** The raccoon the player drives, as the life rules name them. */
export const PLAYER: CharacterId | 'player' = 'player';

/** The three raccoons who live in Flat 3B. One of them is the player. */
const HOUSEHOLD: readonly CharacterId[] = ['boss', 'billpayer', 'freeloader'];

/**
 * Who can look after somebody, and who can be taken out.
 *
 * The player drives one of the three, so the flat is the other two. Without
 * this the picker offered the player their own raccoon: The Boss bringing
 * The Boss soup, and taking yourself out for a drink.
 */
export function carersFor(mine: CharacterId | null): readonly CharacterId[] {
  return HOUSEHOLD.filter((who) => who !== mine);
}

/** The flat around the player right now, read off the profile. */
export function useCarers(): readonly CharacterId[] {
  const mine = useProfile((state) => state.characterId);
  return carersFor(mine);
}

const spellSchema = z
  .object({
    defId: z.string().min(1),
    who: z.string().min(1),
    startedDay: z.number().int().nonnegative(),
    stageId: z.string().min(1),
    stageStarted: z.object({
      day: z.number().int().nonnegative(),
      minuteOfDay: z.number().nonnegative(),
    }),
    care: z.number().nonnegative(),
    spentMinor: z.number().int().nonnegative(),
    done: z.array(z.string()),
    helpers: z.array(z.string()),
    ending: z.string().nullable(),
  })
  .nullable();

/**
 * Every field carries its own fallback, the rule the profile, the Jar and
 * work all keep: one unreadable number costs that number alone, never the
 * week a player has lived.
 */
const persistedSchema = z.object({
  spell: spellSchema.catch(null),
  /** Bond points this lane has moved, by raccoon. */
  bonds: z.record(z.string(), z.number()).catch({}),
  /** The last day the illness roll was taken, so it is taken once a day. */
  checkedDay: z.number().int().nonnegative().catch(0),
  illnesses: z.number().int().nonnegative().catch(0),
  nights: z.number().int().nonnegative().catch(0),
  /** Coins this lane has spent, for the Den's counters later. */
  spentMinor: z.number().int().nonnegative().catch(0),
  /** The sim minute the Spell was last moved on, so drift is never doubled. */
  seen: z
    .object({
      day: z.number().int().nonnegative(),
      minuteOfDay: z.number().nonnegative(),
    })
    .nullable()
    .catch(null),
});

/**
 * The stored shape, with the Spell itself typed as the simulation types it.
 * Zod's inferred arrays are mutable; `Spell` holds readonly ones, and a
 * readonly array is what every rule in `packages/sim/src/life` takes.
 */
export type PersistedLife = Omit<z.infer<typeof persistedSchema>, 'spell'> & {
  readonly spell: Spell | null;
};

const DEFAULTS: PersistedLife = {
  spell: null,
  bonds: {},
  checkedDay: 0,
  illnesses: 0,
  nights: 0,
  spentMinor: 0,
  seen: null,
};

/** Read one stored Spell. Exported so the save rules are testable. */
export function parseLife(stored: unknown): PersistedLife {
  const result = persistedSchema.safeParse(stored);
  return result.success ? result.data : DEFAULTS;
}

function read(): PersistedLife {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULTS;
    return parseLife(JSON.parse(raw) as unknown);
  } catch {
    return DEFAULTS;
  }
}

function write(life: PersistedLife): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(life));
  } catch {
    // A blocked store costs the player this week's history, not their night.
  }
}

/** What the last Spell left behind, kept on screen until it is read. */
export interface LifeEnding {
  readonly defId: string;
  readonly outcome: SpellOutcome;
  /** What the flat had to find because the purse would not cover the bill. */
  readonly coveredMinor: number;
}

export type LifeResult =
  | { readonly ok: true; readonly line: string }
  | { readonly ok: false; readonly reason: SpellRefusalId };

export interface LifeStore extends PersistedLife {
  /** The ending waiting to be read, or null. */
  readonly ending: LifeEnding | null;
  /** Roommates coming out tonight, chosen before the night is bought. */
  readonly guests: number;
  readonly setGuests: (guests: number) => void;
  /** Move the Spell on to wherever the sim clock says it should be. */
  readonly tick: () => void;
  readonly goOut: () => LifeResult;
  readonly act: (actionId: string, by: string) => LifeResult;
  readonly clearEnding: () => void;
  /** Start an illness without waiting for a week of bad decisions. */
  readonly fallIll: () => LifeResult;
  readonly reset: () => void;
}

function clockNow(): { day: number; minuteOfDay: number } {
  const clock = useGameStore.getState().clock;
  return { day: clock.day, minuteOfDay: clock.minuteOfDay };
}

/**
 * The flat's needs, with the model's own opening figures before the flat
 * has ever run. The game store starts every meter at zero, which is the
 * store's opening value and not a starving raccoon.
 */
function needsNow(): ReturnType<typeof createNeeds> {
  const needs = useGameStore.getState().needs;
  const blank = Object.values(needs).every((value) => value === 0);
  return blank ? createNeeds() : needs;
}

function defOf(spell: Spell | null): SpellDef | undefined {
  return spell === null ? undefined : spellById(spell.defId);
}

export const useLife = create<LifeStore>((set, get) => {
  const stored = read();

  const keep = (): void => {
    const store = get();
    write({
      spell: store.spell,
      bonds: store.bonds,
      checkedDay: store.checkedDay,
      illnesses: store.illnesses,
      nights: store.nights,
      spentMinor: store.spentMinor,
      seen: store.seen,
    });
  };

  /** Coins out of the purse, and counted. Never a price worked out here. */
  const spend = (amountMinor: number): void => {
    if (amountMinor <= 0) return;
    useProfile.getState().addCoins(-amountMinor);
    set({ spentMinor: get().spentMinor + amountMinor });
  };

  const moveNeeds = (deltas: Parameters<typeof applyNeedDeltas>[1]): void => {
    if (Object.keys(deltas).length === 0) return;
    useGameStore.getState().patch({ needs: applyNeedDeltas(needsNow(), deltas) });
  };

  const moveBonds = (by: Readonly<Record<string, number>>): void => {
    const next = { ...get().bonds };
    for (const [who, points] of Object.entries(by)) next[who] = (next[who] ?? 0) + points;
    set({ bonds: next });
  };

  /**
   * Settle an ending: its needs, its bill, and what it did to the bonds.
   *
   * A bill bigger than the purse is not forgiven and never clamped away.
   * `splitBill` says what the raccoon could pay and what the flat had to
   * find, the difference is shown on the ending card, and it costs every
   * roommate a little bond. Coins never vanish unrecorded.
   */
  const settle = (def: SpellDef, spell: Spell): void => {
    const outcome = outcomeOf(def, spell);
    if (outcome === null) return;
    const flat = carersFor(useProfile.getState().characterId);
    moveNeeds(outcome.needDeltas);

    let coveredMinor = 0;
    if (outcome.moneyDeltaMinor < 0) {
      const split = splitBill(-outcome.moneyDeltaMinor, useProfile.getState().coinsMinor);
      spend(split.paidMinor);
      coveredMinor = split.coveredMinor;
      if (split.bondEach !== 0) {
        moveBonds(Object.fromEntries(flat.map((who) => [who, split.bondEach])));
      }
    }
    if (outcome.moneyDeltaMinor > 0) useProfile.getState().addCoins(outcome.moneyDeltaMinor);

    moveBonds(outcome.bondByWho);
    if (outcome.bondIfAlone !== 0) {
      moveBonds(Object.fromEntries(flat.map((who) => [who, outcome.bondIfAlone])));
    }
    set({ spell: null, ending: { defId: def.id, outcome, coveredMinor } });
  };

  return {
    ...stored,
    ending: null,
    guests: 0,

    setGuests: (guests) => {
      set({ guests });
    },

    tick: () => {
      const now = clockNow();
      const spell = get().spell;
      const def = defOf(spell);
      const seen = get().seen;

      if (spell !== null && def !== undefined) {
        /*
         * What the stage is doing to the needs, over the sim hours since
         * this was last looked at. Only the difference a Spell makes, so it
         * never double-counts the ordinary decay the flat already runs, and
         * capped at a day so a save reopened a week later does not empty
         * every meter in one step.
         */
        if (seen !== null) {
          const hours = Math.min(24, hoursBetween(seen, now));
          if (hours > 0) moveNeeds(spellNeedDrift(def, spell, hours));
        }
        set({ seen: now });
        const step = advanceSpell(def, spell, now);
        if (step.ended !== null) settle(def, step.spell);
        else if (step.turned) set({ spell: step.spell });
        keep();
        return;
      }

      set({ seen: now });

      // Nothing running: see whether the week has caught up with them.
      if (now.day <= get().checkedDay) return;
      set({ checkedDay: now.day });
      const risk = illnessRisk(needsNow(), cleanlinessNow()).risk;
      if (illnessDue(risk, true)) {
        const begun = beginSpell(ILLNESS, PLAYER, now, null);
        if (begun.ok) set({ spell: begun.value, illnesses: get().illnesses + 1 });
      }
      keep();
    },

    goOut: () => {
      const now = clockNow();
      const quote = quoteNight(get().guests);
      if (!canAffordNight(quote, useProfile.getState().coinsMinor)) {
        return { ok: false, reason: 'no-money' };
      }
      const begun = beginSpell(NIGHT_OUT, PLAYER, now, get().spell);
      if (!begun.ok) return { ok: false, reason: begun.reason };
      spend(quote.totalMinor);
      const each = bondPerGuest(quote);
      const coming = carersFor(useProfile.getState().characterId).slice(0, quote.guests);
      if (each > 0) moveBonds(Object.fromEntries(coming.map((who) => [who, each])));
      set({
        spell: { ...begun.value, spentMinor: quote.totalMinor, helpers: [] },
        nights: get().nights + 1,
        ending: null,
      });
      keep();
      return { ok: true, line: NIGHT_OUT.stages[0]?.line ?? NIGHT_OUT.line };
    },

    act: (actionId, by) => {
      const spell = get().spell;
      const def = defOf(spell);
      if (spell === null || def === undefined) return { ok: false, reason: 'finished' };
      const done = actOnSpell(def, spell, actionId, by, {
        purseMinor: useProfile.getState().coinsMinor,
        now: clockNow(),
      });
      if (!done.ok) return { ok: false, reason: done.reason };

      spend(done.value.spentMinor);
      moveNeeds(done.value.needDeltas);
      if (done.value.bond !== null) moveBonds({ [done.value.bond.who]: done.value.bond.points });
      if (done.value.ended !== null) settle(def, done.value.spell);
      else set({ spell: done.value.spell });
      keep();
      return { ok: true, line: done.value.action.outcome };
    },

    clearEnding: () => {
      set({ ending: null });
    },

    fallIll: () => {
      const begun = beginSpell(ILLNESS, PLAYER, clockNow(), get().spell);
      if (!begun.ok) return { ok: false, reason: begun.reason };
      set({ spell: begun.value, illnesses: get().illnesses + 1, ending: null });
      keep();
      return { ok: true, line: ILLNESS.stages[0]?.line ?? ILLNESS.line };
    },

    reset: () => {
      set({ ...DEFAULTS, ending: null, guests: 0 });
      write(DEFAULTS);
    },
  };
});

/**
 * The flat's clock before it has ever run reads midnight on day one, which
 * is nobody's day. The Life screen is reachable from the shell, so it seeds
 * the same opening hour the flat will show when a player walks in.
 */
export function useLifeInStep(): void {
  useEffect(() => followClock(), []);
}

/**
 * Step a Spell once a sim minute, outside React.
 *
 * It runs from the shell, the root of everything on screen. Subscribed as
 * state it drew the whole app again, scene and all, on every tick of the
 * clock, and with a Spell running it saved the game as often. A Spell works
 * from the hours that have passed, so a minute's step loses nothing.
 */
export function followClock(): () => void {
  let stepped = '';
  const step = (): void => {
    const { day, minuteOfDay } = useGameStore.getState().clock;
    const minute = `${day}:${Math.floor(minuteOfDay)}`;
    if (minute === stepped) return;
    stepped = minute;
    useLife.getState().tick();
  };
  step();
  return useGameStore.subscribe(step);
}

/**
 * A raccoon's name with the article off: "Bill-Payer", not "The Bill-Payer".
 *
 * Three names side by side in a segmented control are three truncated names
 * at 360 pixels wide, and a name cut to "The Bill-Pa…" tells a player
 * nothing. The full name is still what every other screen uses.
 */
export function shortName(id: string): string {
  const full = CHARACTERS.find((one) => one.id === id)?.name ?? id;
  return full.replace(/^The\s+/, '');
}

/** The full name, for a sentence. */
export function fullName(id: string): string {
  return CHARACTERS.find((one) => one.id === id)?.name ?? id;
}

/** How clean the flat is, with the opening figure before it has ever run. */
export function cleanlinessNow(): number {
  const flat = useGameStore.getState().household.cleanliness;
  return flat === 0 ? ECONOMY.startCleanliness : flat;
}
