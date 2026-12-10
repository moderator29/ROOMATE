/**
 * The cat, as a loop the simulation can run.
 *
 * It is an animal, not a person: two meters, a place it is, a thing it is
 * doing, and nothing else. No needs panel, no speech, no goals, no schedule.
 * What makes it worth building is the last line of every behaviour — the
 * consequence, which lands on the household's real numbers: the flat's
 * cleanliness, everybody's needs, the jar, and a job somebody has to do.
 *
 * Deterministic, and that is not decoration: no wall clock is read, no
 * unseeded number is drawn, and nothing here knows that a screen or a
 * server exists. The same flat, replayed from the same seed, has the same
 * mug broken on the same morning.
 *
 * **Cheap to sync.** The whole of `CatState` is five small numbers, a flag,
 * two short ids and a seed. There is no list in it and nothing that grows:
 * the jobs it leaves live in `CatLedger` next door, which moves when
 * something happens rather than every tick.
 */

import {
  CAT,
  CAT_BEHAVIOURS,
  CAT_POORLY_BEHAVIOUR,
  catBehaviour,
  catSpot,
  type CatBehaviourDef,
  type CatBehaviourId,
  type CatCopyId,
  type CatJobKind,
  type CatSpotId,
  type CharacterId,
  type NeedKey,
  THE_CAT,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { createRng, nextRandom, type RngState } from '../core/rng.js';
import { addCatGrievance, addCatJob, type CatLedger } from './jobs.js';
import { chooseBehaviour, triggerPasses } from './behaviour.js';

/* ---------------------------------------------------------------- state */

export interface CatState {
  /** The roommate it belongs to. Everything it does is answered for here. */
  readonly ownerId: CharacterId;
  /** 0 to 100, higher is fed. Asks at `CAT.askBelow`, raids at `raidBelow`. */
  readonly fed: number;
  /** 0 to 100, higher is settled. Low is where the mischief comes from. */
  readonly content: number;
  readonly spot: CatSpotId;
  readonly doing: CatBehaviourId;
  /** Sim minutes spent in the current behaviour. */
  readonly doingMinutes: number;
  /** Sim minutes since the tray was last used. */
  readonly sinceTrayMinutes: number;
  /** Tray uses since somebody last emptied it. */
  readonly trayUses: number;
  /**
   * Cumulative sim hours of being properly neglected.
   *
   * Counts up while the cat is below `CAT.poorly.fedBelow` and counts back
   * down while somebody is looking after it, so one bad afternoon is
   * forgiven and a fortnight of nothing is not.
   */
  readonly starvedHours: number;
  /** Off its food and under a bed. Set by the gate, cleared by care. */
  readonly poorly: boolean;
  readonly rng: RngState;
}

/** What the cat needs to know about the flat. Three readings, no more. */
export interface CatView {
  readonly clock: SimClock;
  /** Raccoons in the flat. Nobody to trip over, no tripping. */
  readonly occupantsHome: number;
  /** Raccoons asleep in the flat. Nobody asleep, nobody to wake. */
  readonly sleepersHome: number;
  /**
   * Portions of the household's own food on the shelf.
   *
   * The cat raids this and nothing else: it is what the kitchen already
   * holds, so a flat with food in has an expensive cat and a flat with
   * nothing in has a hungry one. The caller takes `larderPortions` off its
   * own larder when an event reports one.
   */
  readonly larderPortions: number;
}

/** One thing the cat finished doing, and what it cost the household. */
export interface CatEvent {
  readonly behaviour: CatBehaviourId;
  /** The line to show. Resolved through `catText`, never built in a screen. */
  readonly copyId: CatCopyId;
  /** Points off the flat's cleanliness. Negative dirties it. */
  readonly cleanlinessDelta: number;
  /** Applied once to every raccoon at home. */
  readonly needDeltas: Readonly<Partial<Record<NeedKey, number>>>;
  /** Coins in minor units. Negative: the flat is out of pocket. */
  readonly moneyDelta: number;
  /** The job it left for somebody, already added to the ledger. */
  readonly job: CatJobKind | null;
  /** Whether the owner answers for this one when bonds are scored. */
  readonly ownerAnswersFor: boolean;
  /** Portions of the household's own food it got through. */
  readonly larderPortions: number;
}

export interface CatStep {
  readonly cat: CatState;
  readonly ledger: CatLedger;
  /**
   * Needs lost over this step to whatever the cat is doing, for every
   * raccoon at home: a yowling cat costs you your temper by the hour, not
   * in one lump. Already multiplied by the step, so the caller adds it.
   */
  readonly drain: Readonly<Partial<Record<NeedKey, number>>>;
  readonly events: readonly CatEvent[];
}

const NO_DELTAS: Readonly<Partial<Record<NeedKey, number>>> = {};

/** The shortest behaviour in the table. Bounds the step's loop, read not guessed. */
const SHORTEST_MINUTES: number = CAT_BEHAVIOURS.reduce(
  (least, def) => Math.min(least, def.minutes),
  Number.POSITIVE_INFINITY,
);

function clampMeter(value: number): number {
  return Math.min(CAT.max, Math.max(CAT.min, value));
}

/**
 * A cat on the day it turned up.
 *
 * The seed is the cat's own, taken from the flat's: a flat replayed from the
 * same room code gets the same cat having the same week.
 */
export function createCat(seed: number, ownerId: CharacterId = THE_CAT.ownerId): CatState {
  return {
    ownerId,
    fed: CAT.start.fed,
    content: CAT.start.content,
    spot: 'sofa-back',
    doing: 'sleeping',
    doingMinutes: 0,
    sinceTrayMinutes: 0,
    trayUses: 0,
    starvedHours: 0,
    poorly: false,
    rng: createRng(seed),
  };
}

/** Where the renderer puts it: the prop the current spot names. */
export function catSpotObjectId(cat: CatState): string {
  return catSpot(cat.spot).objectId;
}

/** What it is doing, for the household panel. */
export function catDoing(cat: CatState): CatBehaviourDef {
  return catBehaviour(cat.doing);
}

/**
 * What an unemptied tray takes off how clean the flat reads.
 *
 * Nothing until the tray is full, then `penaltyPerUse` per use beyond that,
 * capped. It is a standing penalty rather than a mess because emptying the
 * tray does not clean the flat — it stops the tray making the flat worse.
 */
export function catTrayPenalty(cat: CatState): number {
  const over = cat.trayUses - CAT.tray.fullAt;
  if (over <= 0) return 0;
  return Math.min(CAT.tray.penaltyMax, over * CAT.tray.penaltyPerUse);
}

/**
 * The flat's cleanliness with the cat's tray counted in.
 *
 * This is the honest way the cat reaches `illnessRisk`: a tray nobody empties
 * makes the flat worse, the flat is already one of the four causes that
 * function counts, and it already hands the cause back by name. So a player
 * who goes down with something after a week of walking past the tray is
 * shown the state of the flat as the reason, which is true. No fifth cause
 * and no hidden roll — see `docs/design/PET.md`.
 */
export function catFlatCleanliness(cleanliness: number, cat: CatState): number {
  return Math.max(0, cleanliness - catTrayPenalty(cat));
}

/* ----------------------------------------------------------------- step */

function addInto(
  into: Partial<Record<NeedKey, number>>,
  from: Readonly<Partial<Record<NeedKey, number>>> | undefined,
  scale: number,
): void {
  if (from === undefined || scale === 0) return;
  for (const [key, value] of Object.entries(from) as [NeedKey, number][]) {
    into[key] = (into[key] ?? 0) + value * scale;
  }
}

/** Whether the quiet state has been earned. Two ways in, both long-warned. */
function poorlyDue(cat: CatState): boolean {
  if (cat.trayUses >= CAT.poorly.trayUsesAt) return true;
  return cat.starvedHours >= CAT.poorly.afterHours;
}

/** Whether a poorly cat has been looked after long enough to be out of it. */
function poorlyOver(cat: CatState): boolean {
  return cat.starvedHours <= 0 && cat.trayUses < CAT.poorly.trayUsesAt;
}

/**
 * How `starvedHours` moves over one step.
 *
 * Up at one hour per hour while the cat is below the poorly line, down at
 * the rate that takes a full count back to nothing in `recoverHours` once
 * it is properly fed again, and still in between. Only food moves this
 * counter: the tray has its own way in and out, and conflating the two
 * meant a flat with a full tray could never get a cat back on its feet
 * however much it fed it.
 */
function starvedAfter(cat: CatState, dtHours: number): number {
  if (cat.fed < CAT.poorly.fedBelow) return cat.starvedHours + dtHours;
  if (cat.fed < CAT.askBelow) return cat.starvedHours;
  const perHour = CAT.poorly.afterHours / CAT.poorly.recoverHours;
  return Math.max(0, cat.starvedHours - perHour * dtHours);
}

/** The consequence of a finished behaviour, landed on the household. */
function finish(
  cat: CatState,
  def: CatBehaviourDef,
  ledger: CatLedger,
  day: number,
): { readonly cat: CatState; readonly ledger: CatLedger; readonly event: CatEvent | null } {
  const result = def.onFinish;
  let rng = cat.rng;
  let moneyDelta = 0;
  if (result?.moneyDelta !== undefined) {
    if (result.moneyChance === undefined) {
      moneyDelta = result.moneyDelta;
    } else {
      const roll = nextRandom(rng);
      rng = roll.state;
      if (roll.value < result.moneyChance) moneyDelta = result.moneyDelta;
    }
  }

  const trayUses = cat.trayUses + (result?.trayUse === true ? 1 : 0);
  const trayJustFilled = cat.trayUses < CAT.tray.fullAt && trayUses >= CAT.tray.fullAt;

  let nextLedger = ledger;
  if (result?.job !== undefined) nextLedger = addCatJob(nextLedger, result.job, day);
  if (trayJustFilled) nextLedger = addCatJob(nextLedger, 'tray', day);
  if (result?.ownerAnswersFor === true) nextLedger = addCatGrievance(nextLedger);

  const next: CatState = {
    ...cat,
    rng,
    trayUses,
    sinceTrayMinutes: result?.trayUse === true ? 0 : cat.sinceTrayMinutes,
    fed: clampMeter(cat.fed + (def.fedDelta ?? 0)),
    content: clampMeter(cat.content + (def.contentDelta ?? 0)),
  };

  /* A cat asleep on the sofa is not an event and never puts a line up. */
  if (result === undefined) return { cat: next, ledger: nextLedger, event: null };

  return {
    cat: next,
    ledger: nextLedger,
    event: {
      behaviour: def.id,
      copyId: moneyDelta !== 0 ? (result.lineIfCost ?? result.lineId) : result.lineId,
      cleanlinessDelta: result.cleanlinessDelta ?? 0,
      needDeltas: result.needDeltas ?? NO_DELTAS,
      moneyDelta,
      job: result.job ?? null,
      ownerAnswersFor: result.ownerAnswersFor === true,
      larderPortions: result.larderPortions ?? 0,
    },
  };
}

/** Puts the cat under a bed, where it does nothing to anybody. */
function intoHiding(cat: CatState): CatState {
  const def = catBehaviour(CAT_POORLY_BEHAVIOUR);
  return {
    ...cat,
    poorly: true,
    doing: def.id,
    spot: def.spots?.[0] ?? cat.spot,
    doingMinutes: 0,
  };
}

/** A weighted roll over whatever is eligible, on the cat's own generator. */
function intoNext(cat: CatState, view: CatView): CatState {
  const picked = chooseBehaviour(cat, view);
  return { ...cat, rng: picked.rng, doing: picked.behaviour.id, spot: picked.spot };
}

/**
 * What a cat that has gone quiet does.
 *
 * Under a bed, and nothing to anybody — except that it will still drag
 * itself to the larder if there is anything in it. That exception is the
 * whole reason the quiet state is reachable at all and not a trap: a cat
 * that cannot feed itself is a cat in a flat with no food in it, and the
 * way out is to put food in the flat. Without it, the first bad day became
 * permanent, because a hiding cat could not raid and a raid was the only
 * thing that would have fed it.
 */
function nextWhilePoorly(cat: CatState, view: CatView): CatState {
  const raid = catBehaviour('raiding');
  if (triggerPasses(raid.trigger, cat, view)) {
    return { ...cat, doing: raid.id, spot: raid.spots?.[0] ?? cat.spot };
  }
  return intoHiding(cat);
}

/**
 * One step of cat time.
 *
 * Meters fall, the current behaviour accrues its drain on everybody at home,
 * and a behaviour that has run its length lands its consequence and hands
 * over to the next. A step longer than one behaviour resolves every one of
 * them in order, which is what keeps a fast-forwarded hour honest; the bound
 * on that loop is worked out from the step and the table, so it can never
 * cut a long step short or spin.
 */
export function stepCat(cat: CatState, ledger: CatLedger, dtHours: number, view: CatView): CatStep {
  if (dtHours <= 0) return { cat, ledger, drain: NO_DELTAS, events: [] };

  const stepMinutes = dtHours * 60;
  const drain: Partial<Record<NeedKey, number>> = {};
  const events: CatEvent[] = [];

  /* The drain belongs to the behaviour that was actually running, and only
     lands if there is somebody in the flat to hear it. */
  addInto(drain, catBehaviour(cat.doing).needRate, view.occupantsHome > 0 ? dtHours : 0);

  let openLedger = ledger;
  let next: CatState = {
    ...cat,
    fed: clampMeter(cat.fed - CAT.decay.fedPerHour * dtHours),
    content: clampMeter(cat.content - CAT.decay.contentPerHour * dtHours),
    sinceTrayMinutes: cat.sinceTrayMinutes + stepMinutes,
    doingMinutes: cat.doingMinutes + stepMinutes,
  };
  next = { ...next, starvedHours: starvedAfter(next, dtHours) };

  if (next.poorly && poorlyOver(next)) {
    next = intoNext({ ...next, poorly: false, doingMinutes: 0 }, view);
    events.push({
      behaviour: next.doing,
      copyId: 'cat.poorly.mended',
      cleanlinessDelta: 0,
      needDeltas: NO_DELTAS,
      moneyDelta: 0,
      job: null,
      ownerAnswersFor: false,
      larderPortions: 0,
    });
  } else if (!next.poorly && poorlyDue(next)) {
    next = { ...nextWhilePoorly(next, view), poorly: true, doingMinutes: 0 };
    openLedger = addCatGrievance(openLedger);
    events.push({
      behaviour: next.doing,
      copyId: 'cat.poorly.line',
      cleanlinessDelta: 0,
      needDeltas: NO_DELTAS,
      moneyDelta: 0,
      job: null,
      ownerAnswersFor: true,
      larderPortions: 0,
    });
  }

  /* A cat that has gone quiet is checked every step, not only when its
     current behaviour runs out: hiding is four hours long, and a cat that
     had to wait four hours before noticing there was food in the flat
     could never climb out of the state it was in. */
  if (next.poorly) {
    const want = nextWhilePoorly(next, view);
    if (want.doing !== next.doing) next = { ...want, doingMinutes: 0 };
  }

  const maxFinishes = Math.ceil(stepMinutes / SHORTEST_MINUTES) + 1;
  for (let i = 0; i < maxFinishes; i += 1) {
    const running = catBehaviour(next.doing);
    if (next.doingMinutes < running.minutes) break;

    const landed = finish(next, running, openLedger, view.clock.day);
    openLedger = landed.ledger;
    if (landed.event !== null) events.push(landed.event);

    const overflow = landed.cat.doingMinutes - running.minutes;
    const chosen = landed.cat.poorly
      ? nextWhilePoorly(landed.cat, view)
      : intoNext(landed.cat, view);
    next = { ...chosen, doingMinutes: overflow };
  }

  return { cat: next, ledger: openLedger, drain, events };
}
