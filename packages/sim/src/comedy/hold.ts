/**
 * The flat a bit reads, held where nobody is drawing it: the game server's
 * copy of the household (`FLAT_HOLD` in content).
 *
 * The same rules as the solo game, from the same modules: the household gets
 * dirtier per occupant-hour (`stepHousehold`), needs decay (`stepNeeds`), the
 * kitchen is a real larder (`putAway`, `cook`), the landlord's patience is
 * the eviction model's, and a ripple goes through `applyComedyRipple`. The
 * flatmates nobody is playing keep a routine read off their own schedules:
 * asleep in their sleeping band, a meal at the start of each meal band, some
 * tidying in their tidy bands.
 *
 * The players in the flat are held too, where bits read them: their needs
 * run down while they are here (a connected raccoon is awake), and a verb
 * the room has checked lands its needs on them (`playerUsed`). Without that
 * a player's hunger stood at move-in forever, and the bits that want a
 * hungry or tired culprit could never cast one.
 *
 * Rent and the jar are not held here: they are the players' own (the jar is
 * theirs, and the server never charges or announces money it did not move).
 * The rent day itself is still a critical moment, so no bit fires on it.
 *
 * Pure: the caller keeps what these return.
 */

import {
  ECONOMY,
  FITTING_OF_BUY,
  FLAT_HOLD,
  ROOMMATES,
  type CharacterId,
  type FlatFact,
  type FlatFitting,
  type InteractionTargetKind,
  type RoommateDef,
  type ScheduleBand,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { createHousehold, isRentDay, stepHousehold } from '../economy/household.js';
import type { HouseholdState } from '../interact/interact.js';
import { createLandlord, type LandlordState } from '../journey/eviction.js';
import { contentsOf, emptyLarder, putAway, type Larder } from '../larder/larder.js';
import { applyNeedDeltas, createNeeds, stepNeeds, type Needs } from '../needs/needs.js';
import { interactionsForKind } from '../interact/catalogue.js';
import { gateRefusal } from '../interact/interact.js';
import { weatherOnDay } from '../ai/crowd/weather.js';
import type { Fondness, Grievance, Relationship } from '../ai/types.js';
import { applyComedyRipple, settleComedyCooking, type FlatLife } from './apply.js';
import { flatScene, inBand } from './flatScene.js';
import type { ComedyScene, ResolvedRipple } from './scene.js';

export interface FlatHold {
  readonly household: HouseholdState;
  readonly larder: Larder;
  readonly landlord: LandlordState;
  /**
   * Needs by actor id: flatmates by character id, kept by their routine;
   * players by session id, run down while they are in the flat and changed
   * by what they use (`playerUsed`) and by bits.
   */
  readonly needs: Readonly<Record<string, Needs>>;
  readonly relationships: Readonly<Record<string, readonly Relationship[]>>;
  readonly grievances: Readonly<Record<string, readonly Grievance[]>>;
  readonly fondness: Readonly<Record<string, readonly Fondness[]>>;
  /** Occupant-hours of living since the bin last went out. */
  readonly binHours: number;
  readonly fittings: readonly FlatFitting[];
  /** The last meal band each flatmate ate at, as `day:band`. */
  readonly meals: Readonly<Record<string, string>>;
}

export function createFlatHold(day: number, mates: readonly RoommateDef[] = ROOMMATES): FlatHold {
  let larder = emptyLarder();
  for (const stock of FLAT_HOLD.starterStock) {
    const done = putAway(
      larder,
      { itemId: stock.itemId, count: stock.count, place: stock.place, paidMinor: 0 },
      day,
    );
    if (done.ok) larder = done.larder;
  }
  return {
    household: createHousehold(),
    larder,
    landlord: createLandlord(),
    needs: Object.fromEntries(mates.map((mate) => [mate.id, createNeeds()])),
    relationships: {},
    grievances: {},
    fondness: {},
    binHours: 0,
    fittings: [],
    meals: {},
  };
}

function bandAt(mate: RoommateDef, hour: number): { band: ScheduleBand; index: number } | null {
  const index = mate.schedule.findIndex((band) => inBand(hour, band.fromHour, band.toHour));
  const band = mate.schedule[index];
  return band === undefined ? null : { band, index };
}

/** A meal band's day: a band that wraps past midnight belongs to the day it began. */
function bandDay(clock: SimClock, band: ScheduleBand): number {
  const hour = clock.minuteOfDay / 60;
  return band.fromHour > band.toHour && hour < band.toHour ? clock.day - 1 : clock.day;
}

/** One flatmate's routine for one short step. */
function stepMate(
  hold: FlatHold,
  mate: RoommateDef,
  clock: SimClock,
  dtHours: number,
): { needs: Needs; meal: string | undefined; tidying: boolean } {
  const before = hold.needs[mate.id] ?? createNeeds();
  const now = bandAt(mate, clock.minuteOfDay / 60);
  const asleep = (now?.band.bias.sleep ?? 1) >= FLAT_HOLD.sleepBias;
  let needs = stepNeeds(before, dtHours, {
    gainPerHour: asleep ? { energy: FLAT_HOLD.sleepEnergyPerHour } : {},
  });
  let meal = hold.meals[mate.id];
  if (now !== null && !asleep && (now.band.bias.eat ?? 1) >= FLAT_HOLD.mealBias) {
    const key = `${String(bandDay(clock, now.band))}:${String(now.index)}`;
    if (meal !== key) {
      needs = { ...needs, hunger: Math.max(needs.hunger, FLAT_HOLD.mealFillsTo) };
      meal = key;
    }
  }
  const tidying = now !== null && !asleep && (now.band.bias.tidy ?? 1) >= FLAT_HOLD.tidyBias;
  return { needs, meal, tidying };
}

/**
 * The bin from one moment to the next: it fills with every occupant-hour of
 * living and goes out on the morning of bin day.
 */
export function stepBin(binHours: number, from: SimClock, to: SimClock, occupants: number): number {
  const hours = (to.day - from.day) * 24 + (to.minuteOfDay - from.minuteOfDay) / 60;
  return binOut(from, to) ? 0 : binHours + occupants * Math.max(0, hours);
}

/** Whether this step crosses the bin going out on bin day. */
function binOut(before: SimClock, after: SimClock): boolean {
  if (after.day % 7 !== FLAT_HOLD.binDay) return false;
  const at = FLAT_HOLD.binHour * 60;
  return (before.day < after.day || before.minuteOfDay < at) && after.minuteOfDay >= at;
}

/** The longest step the routine takes at once, so a long gap still crosses every band. */
const STEP_MINUTES = 15;

/**
 * Runs the flat from one moment to the next. `players` are the actor ids of
 * the players in it: each one's needs run down, awake, as the step goes.
 */
export function stepFlatHold(
  hold: FlatHold,
  from: SimClock,
  to: SimClock,
  players: readonly string[],
  mates: readonly RoommateDef[] = ROOMMATES,
): FlatHold {
  let next = hold;
  let clock = from;
  const end = to.day * 1440 + to.minuteOfDay;
  while (clock.day * 1440 + clock.minuteOfDay < end) {
    const left = end - (clock.day * 1440 + clock.minuteOfDay);
    const minutes = Math.min(STEP_MINUTES, left);
    const total = clock.minuteOfDay + minutes;
    const after: SimClock = {
      day: clock.day + Math.floor(total / 1440),
      minuteOfDay: total % 1440,
    };
    const dtHours = minutes / 60;
    const needs: Record<string, Needs> = { ...next.needs };
    const meals: Record<string, string> = { ...next.meals };
    let tidiers = 0;
    for (const mate of mates) {
      const stepped = stepMate(next, mate, after, dtHours);
      needs[mate.id] = stepped.needs;
      if (stepped.meal !== undefined) meals[mate.id] = stepped.meal;
      if (stepped.tidying) tidiers += 1;
    }
    for (const id of players) needs[id] = stepNeeds(needs[id] ?? createNeeds(), dtHours);
    const occupants = mates.length + players.length;
    // `previousDay` is today: the jar is the players', so no rent is charged here.
    const lived = stepHousehold(next.household, dtHours, occupants, after, after.day).household;
    const tidied = Math.min(
      ECONOMY.cleanlinessMax,
      lived.cleanliness + FLAT_HOLD.tidyPerHour * tidiers * dtHours,
    );
    next = {
      ...next,
      household: { ...lived, cleanliness: tidied },
      needs,
      meals,
      binHours: stepBin(next.binHours, clock, after, occupants),
    };
    clock = after;
  }
  return next;
}

/**
 * A player used something in the flat: the verb's needs land on them, the
 * way the solo game lands them, unless a gate on the verb refuses it (too
 * awake to sleep). The caller has already checked the object offers the
 * verb and that the player is standing at it. Money is not touched: the
 * purse and the jar are the players' own. Cleanliness is: the desk reads it.
 */
export function playerUsed(
  hold: FlatHold,
  playerId: string,
  kind: InteractionTargetKind,
  verb: string,
): FlatHold {
  // A verb on the wire with no interaction behind it (the fridge's `close`) changes nothing.
  const def = interactionsForKind(kind).find((d) => d.verb === verb);
  if (def === undefined) return hold;
  const before = hold.needs[playerId] ?? createNeeds();
  if (gateRefusal(def, before) !== undefined) return hold;
  /* A chore cleans the flat the desk reads, and a mess dirties it (COM-152). */
  const cleanliness = Math.min(
    ECONOMY.cleanlinessMax,
    Math.max(0, hold.household.cleanliness + def.cleanlinessDelta),
  );
  return {
    ...hold,
    household: { ...hold.household, cleanliness },
    needs: { ...hold.needs, [playerId]: applyNeedDeltas(before, def.needDeltas) },
    /* Taking the bins down by hand empties the bin the comedy smells (COM-153). */
    binHours: emptiesBin(def.id) ? 0 : hold.binHours,
  };
}

/** Whether an interaction takes the bins out. */
export function emptiesBin(interactionId: string): boolean {
  return interactionId === FLAT_HOLD.binsOutInteraction;
}

/** A player has left the flat: nothing of them is held any more. */
export function playerLeft(hold: FlatHold, playerId: string): FlatHold {
  if (hold.needs[playerId] === undefined) return hold;
  const { [playerId]: _gone, ...needs } = hold.needs;
  return { ...hold, needs };
}

/** The parts of a flat its facts are read from, held online or played alone. */
export interface FactSource {
  readonly larder: Larder;
  readonly cleanliness: number;
  readonly binHours: number;
  readonly fittings: readonly FlatFitting[];
}

/** What is true of the flat right now, as bits ask it. */
export function flatFacts(
  hold: FlatHold,
  clock: SimClock,
  seed: string,
  extra: { readonly deliveryDue?: boolean } = {},
): readonly FlatFact[] {
  return factsOf(
    {
      larder: hold.larder,
      cleanliness: hold.household.cleanliness,
      binHours: hold.binHours,
      fittings: hold.fittings,
    },
    clock,
    seed,
    extra,
  );
}

/** The same facts from any flat: the solo game reads its own kitchen and household. */
export function factsOf(
  flat: FactSource,
  clock: SimClock,
  seed: string,
  extra: { readonly deliveryDue?: boolean } = {},
): readonly FlatFact[] {
  const facts: FlatFact[] = [];
  const chiller = contentsOf(flat.larder, 'chiller');
  if (chiller.length > 0) facts.push('labelled-food');
  if (chiller.some((line) => line.itemId === FLAT_HOLD.milkItemId)) facts.push('milk-in');
  const leftovers = FLAT_HOLD.leftoverItemIds as readonly string[];
  if (chiller.some((line) => leftovers.includes(line.itemId))) facts.push('pizza-in');
  if (flat.cleanliness < ECONOMY.messyBelow) facts.push('chores-due');
  if (flat.binHours >= FLAT_HOLD.binFullAfterHours) facts.push('bin-full');
  const hour = clock.minuteOfDay / 60;
  const cold = FLAT_HOLD.coldWeathers as readonly string[];
  if (
    inBand(hour, FLAT_HOLD.coldHours.from, FLAT_HOLD.coldHours.to) ||
    cold.includes(weatherOnDay(seed, clock.day).id)
  ) {
    facts.push('cold-out');
  }
  if (extra.deliveryDue === true) facts.push('delivery-due');
  if (flat.fittings.includes('fridge-lock')) facts.push('fridge-locked');
  return facts;
}

/** Rent day, or the day the landlord served his notice: nobody is joking. */
export function flatCritical(hold: FlatHold, clock: SimClock): boolean {
  return isRentDay(clock.day) || hold.landlord.servedDay === clock.day;
}

/** The scene the comedy desk reads, from the held flat and the players in it. */
export function holdScene(
  hold: FlatHold,
  clock: SimClock,
  players: readonly {
    readonly id: string;
    readonly character: CharacterId;
    readonly busy?: boolean;
  }[],
  facts: readonly FlatFact[],
  mates: readonly RoommateDef[] = ROOMMATES,
): ComedyScene {
  const mateNeeds: Partial<Record<CharacterId, Needs>> = {};
  for (const mate of mates) {
    const needs = hold.needs[mate.id];
    if (needs !== undefined) mateNeeds[mate.id] = needs;
  }
  return flatScene({
    day: clock.day,
    minute: Math.floor(clock.minuteOfDay),
    players: players.map((p) => {
      const needs = hold.needs[p.id];
      return needs === undefined ? p : { ...p, needs };
    }),
    mates,
    mateNeeds,
    facts,
    cleanliness: hold.household.cleanliness,
    critical: flatCritical(hold, clock),
  });
}

/**
 * The whole ripple, through the held flat: needs, bonds, grudges, good
 * moments, cleanliness, the landlord's patience and the cooking. A ripple
 * that tidies takes the bin out with it. Purchases are not here: they go
 * through the purse (`settleAnswered`), then `fitBought`.
 */
export function applyToHold(
  hold: FlatHold,
  ripple: ResolvedRipple,
  day: number,
  runId: string,
): FlatHold {
  const needs: Record<string, Needs> = { ...hold.needs };
  for (const change of ripple.needs) needs[change.who] ??= createNeeds();
  const life: FlatLife = {
    needs,
    relationships: hold.relationships,
    grievances: hold.grievances,
    fondness: hold.fondness,
    cleanliness: hold.household.cleanliness,
    landlord: hold.landlord,
  };
  const after = applyComedyRipple(life, ripple, day, runId);
  return {
    ...hold,
    needs: after.needs,
    relationships: after.relationships,
    grievances: after.grievances,
    fondness: after.fondness,
    household: { ...hold.household, cleanliness: after.cleanliness },
    landlord: after.landlord,
    larder: settleComedyCooking(hold.larder, ripple, day),
    binHours: ripple.cleanliness > 0 ? 0 : hold.binHours,
  };
}

/** What the purse really bought that stays on the flat: the lock on the fridge. */
export function fitBought(hold: FlatHold, bought: readonly string[]): FlatHold {
  const fittings = fittingsAfter(hold.fittings, bought);
  return fittings === hold.fittings ? hold : { ...hold, fittings };
}

/** The flat's fittings once these purchases are in: each fitting once. */
export function fittingsAfter(
  fittings: readonly FlatFitting[],
  bought: readonly string[],
): readonly FlatFitting[] {
  const fitted = bought.flatMap((id) => {
    const fitting = FITTING_OF_BUY[id];
    return fitting === undefined || fittings.includes(fitting) ? [] : [fitting];
  });
  return fitted.length === 0 ? fittings : [...fittings, ...new Set(fitted)];
}
