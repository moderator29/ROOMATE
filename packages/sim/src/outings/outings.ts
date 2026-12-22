/**
 * Who is out, where, and when he is back: one timetable that the flat, the
 * street, the shops and the map all read.
 *
 * A pure function of the day, who lives in the flat and the flat's seed, like
 * the rota it reads (`atwork/rota.ts`): nothing is stepped. The only thing
 * remembered is which outings were called off because he was needed, and that
 * list is the caller's to keep.
 *
 * One of them is out at a time, and all of them are in for the evening hour
 * (`OUTINGS.allHome`). A shift the rota wrote comes first, then the day's
 * errands in order; what does not fit round them is left out.
 */

import {
  CLOCK,
  ERRANDS,
  OUTINGS,
  SHIFT_OUTINGS,
  WORKERS,
  WORKPLACES,
  WRITTEN_DAYS,
  type CharacterId,
  type ErrandDef,
  type OutingBring,
  type OutingLines,
  type Weekday,
} from '@roomate/content';
import { hourToMinute, spanMinutes, weekdayOf } from '../atwork/rota.js';
import { createRng, nextInt, seedFromString, type RngState } from '../core/rng.js';

const DAY = CLOCK.minutesPerDay;

export interface OutingWorld {
  /** Who the flat runs: the player's own raccoon is never among them. */
  readonly cast: readonly CharacterId[];
  /** The flat's own seed: the same week on every device. */
  readonly seed: string;
  /** Minutes from the building's door to a place's door, or null with no pavement between. */
  readonly walk: (place: string) => number | null;
  /** Whether a place is open at a minute of the day. */
  readonly open: (place: string, minuteOfDay: number) => boolean;
}

/** One trip out of the flat and back. All times are absolute minutes (`rotaMinute`). */
export interface Outing {
  /** Day, who and what: the same outing has the same id wherever it is asked for. */
  readonly id: string;
  readonly who: CharacterId;
  readonly place: string;
  readonly work: boolean;
  /** Out of the flat's door; in at the place; out of it; in at the flat's door. */
  readonly leaves: number;
  readonly arrives: number;
  readonly departs: number;
  readonly home: number;
  readonly brings: OutingBring | null;
  readonly lines: OutingLines;
}

interface Wish {
  readonly key: string;
  readonly who: CharacterId;
  readonly place: string;
  readonly work: boolean;
  /** The minute of the day he leaves the flat, or, for a shift, the one he is to be there. */
  readonly at: number;
  readonly stay: number;
  readonly brings: OutingBring | null;
  readonly lines: OutingLines;
}

/** The written shifts of a day that are worked somewhere that is built. */
function shiftsOn(day: number, cast: readonly CharacterId[]): readonly Wish[] {
  const weekday = weekdayOf(day) as Weekday;
  return SHIFT_OUTINGS.filter(({ who }) => cast.includes(who)).flatMap((outing) => {
    const place = WORKPLACES.find(({ id, built }) => id === outing.workplaceId && built)?.placeId;
    if (place === undefined || place === null) return [];
    const special = WRITTEN_DAYS[weekday]?.shiftBrings?.[outing.who];
    const rota = WORKERS.find(({ castId }) => castId === outing.who)?.rota ?? [];
    return rota
      .filter((shift) => shift.workplaceId === outing.workplaceId && shift.days.includes(weekday))
      .map((shift) => ({
        key: outing.workplaceId,
        who: outing.who,
        place,
        work: true,
        at: hourToMinute(shift.from),
        stay: spanMinutes(shift.from, shift.to),
        brings: special?.brings ?? outing.brings,
        lines: special === undefined ? outing.lines : { ...outing.lines, back: special.back },
      }));
  });
}

const wishOf = ({ id, ...errand }: ErrandDef, at: number): Wish => ({
  key: id,
  who: errand.who,
  place: errand.place,
  work: false,
  at,
  stay: errand.stay,
  brings: errand.brings,
  lines: errand.lines,
});

function writtenOn(weekday: Weekday, cast: readonly CharacterId[]): readonly Wish[] | null {
  const written = WRITTEN_DAYS[weekday];
  if (written === undefined) return null;
  return written.errands.flatMap(({ errand, leaves, insteadOf }) => {
    const def = ERRANDS.find(({ id }) => id === errand);
    const covered = insteadOf !== undefined && cast.includes(insteadOf);
    return def === undefined || covered || !cast.includes(def.who)
      ? []
      : [wishOf(def, hourToMinute(leaves))];
  });
}

/** A few of everybody's own errands, at an hour of their own. */
function drawnOn(day: number, { cast, seed }: OutingWorld): readonly Wish[] {
  let rng: RngState = createRng(seedFromString(`${seed}:out:${String(day)}`));
  const roll = (below: number): number => {
    const drawn = nextInt(rng, below);
    rng = drawn.state;
    return drawn.value;
  };
  const left = ERRANDS.filter(({ who }) => cast.includes(who));
  const { least, most } = OUTINGS.drawn;
  const count = least + roll(most - least + 1);
  const wishes: Wish[] = [];
  while (wishes.length < count && left.length > 0) {
    const [errand] = left.splice(roll(left.length), 1);
    if (errand === undefined || errand.anyDay === null) continue;
    const { from, to } = errand.anyDay;
    /* Everybody sets off on a five. */
    const fives = Math.floor(((to - from) * 60) / 5) + 1;
    wishes.push(wishOf(errand, hourToMinute(from) + roll(fives) * 5));
  }
  return wishes;
}

function placed(day: number, wish: Wish, world: OutingWorld): Outing | null {
  const walked = world.walk(wish.place);
  if (walked === null) return null;
  const way = Math.max(1, Math.round(walked)) + OUTINGS.stairs;
  const start = (day - 1) * DAY;
  const arrives = wish.work ? wish.at : wish.at + way;
  const departs = arrives + wish.stay;
  /* The rota keeps a shift to the hours its place is staffed; a customer has to find it open. */
  const shut = [arrives, departs - 1].some((minute) => !world.open(wish.place, minute % DAY));
  if (shut && !wish.work) return null;
  const outing = {
    id: `${String(day)}:${wish.who}:${wish.key}`,
    who: wish.who,
    place: wish.place,
    work: wish.work,
    leaves: start + arrives - way,
    arrives: start + arrives,
    departs: start + departs,
    home: start + departs + way,
    brings: wish.brings,
    lines: wish.lines,
  };
  const { from, to } = OUTINGS.allHome;
  const supper = { from: start + hourToMinute(from), to: start + hourToMinute(to) };
  return outing.leaves < supper.to && outing.home > supper.from ? null : outing;
}

/** Everybody's outings on a day, in the order they leave. No two of them meet. */
export function outingsOn(day: number, world: OutingWorld): readonly Outing[] {
  if (day < OUTINGS.from) return [];
  const weekday = weekdayOf(day) as Weekday;
  const errands =
    weekday === OUTINGS.allIn ? [] : (writtenOn(weekday, world.cast) ?? drawnOn(day, world));
  const kept: Outing[] = [];
  for (const wish of [...shiftsOn(day, world.cast), ...errands]) {
    const outing = placed(day, wish, world);
    if (outing === null) continue;
    const meets = kept.some(
      (other) =>
        outing.leaves < other.home + OUTINGS.between &&
        other.leaves < outing.home + OUTINGS.between,
    );
    if (!meets) kept.push(outing);
  }
  return kept.sort((a, b) => a.leaves - b.leaves);
}

/** Minutes of the game's day a walk takes at a raccoon's own pace, in the time a player sees pass. */
export const walkMinutes = (metres: number): number =>
  metres / OUTINGS.pace / (CLOCK.secondsPerSimHour / 60);

const dayAt = (minute: number): number => Math.floor(minute / DAY) + 1;

/** Where one of them is. */
export type MateWhereabouts =
  | { readonly at: 'home' }
  /** Out of the flat and not yet in the street, or the other way about. */
  | { readonly at: 'stairs'; readonly outing: Outing; readonly back: boolean }
  /** On the pavement: `gone` runs 0 to 1 the way he is going. */
  | {
      readonly at: 'way';
      readonly outing: Outing;
      readonly back: boolean;
      readonly gone: number;
    }
  | { readonly at: 'place'; readonly outing: Outing };

/** The outing somebody is on at a minute, if he is out. Last night's can still be under way. */
export function outingAt(
  who: CharacterId,
  minute: number,
  world: OutingWorld,
  stayedIn: readonly string[] = [],
): Outing | null {
  const today = dayAt(minute);
  for (const day of [today, today - 1]) {
    if (day < CLOCK.startDay) continue;
    const found = outingsOn(day, world).find(
      (outing) =>
        outing.who === who &&
        minute >= outing.leaves &&
        minute < outing.home &&
        !stayedIn.includes(outing.id),
    );
    if (found !== undefined) return found;
  }
  return null;
}

/** Where somebody is at a minute. `stayedIn` has the ids of outings that were called off. */
export function mateWhereabouts(
  who: CharacterId,
  minute: number,
  world: OutingWorld,
  stayedIn: readonly string[] = [],
): MateWhereabouts {
  const outing = outingAt(who, minute, world, stayedIn);
  if (outing === null) return { at: 'home' };
  if (minute >= outing.arrives && minute < outing.departs) return { at: 'place', outing };
  const back = minute >= outing.departs;
  const from = back ? outing.departs : outing.leaves + OUTINGS.stairs;
  const to = back ? outing.home - OUTINGS.stairs : outing.arrives;
  if (minute < from || minute >= to) return { at: 'stairs', outing, back };
  return { at: 'way', outing, back, gone: (minute - from) / (to - from) };
}

/**
 * Who does not go after all, over a stretch of time: anybody needed at the
 * moment he was to leave. Given back with the old list, less what is long
 * over, so that what a save carries stays a day or two long.
 */
export function stayIn(
  stayedIn: readonly string[],
  span: { readonly after: number; readonly upTo: number },
  world: OutingWorld,
  needed: (who: CharacterId) => boolean,
): readonly string[] {
  const fresh: string[] = [];
  for (let day = Math.max(CLOCK.startDay, dayAt(span.after)); day <= dayAt(span.upTo); day += 1)
    for (const outing of outingsOn(day, world))
      if (outing.leaves > span.after && outing.leaves <= span.upTo && needed(outing.who))
        fresh.push(outing.id);
  const oldest = dayAt(span.upTo) - 1;
  const recent = stayedIn.filter((id) => Number(id.split(':')[0]) >= oldest);
  if (fresh.length === 0 && recent.length === stayedIn.length) return stayedIn;
  return [...new Set([...recent, ...fresh])];
}

/**
 * Whether the flat is still without milk on a written milk day: somebody has
 * come home with a lamp, and nobody the flat runs is going to put it right.
 * That leaves the player.
 */
export function milkOwed(
  minute: number,
  world: OutingWorld,
  stayedIn: readonly string[] = [],
): boolean {
  const today = outingsOn(dayAt(minute), world).filter(({ id }) => !stayedIn.includes(id));
  const lamp = today.find(({ brings }) => brings === 'lamp');
  return (
    lamp !== undefined && minute >= lamp.home && !today.some(({ brings }) => brings === 'milk')
  );
}
