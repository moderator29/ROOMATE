/**
 * The flat's showcase bits (`FLAT_SHOWCASE` in content): the two a player is
 * promised rather than left to the desk's dice.
 *
 * The night bit comes round at a minute drawn from the flat's seed and the
 * day, so it is deterministic and never a fixed clock time; the opening bit
 * fires a set number of sim minutes after a new raccoon arrives. Both go
 * through the desk's own casting and start, with the player in the
 * chooser's role, so the answer and its ripple are the desk's as ever.
 *
 * A showcase is the flat's life made sure of, not a cutscene from nowhere:
 * it keeps the bit's hours, its scars and its cooldown. What it loosens is
 * only what the dice would otherwise wait on: the culprit being hungry
 * enough, the facts a bit likes, and a witness being awake (at 3am the
 * flat is asleep, and the one blamed is the one who wanders in).
 */

import {
  COMEDY_BITS,
  COMEDY_TUNING,
  FLAT_SHOWCASE,
  type BitDef,
  type RoleDef,
} from '@roomate/content';
import { createRng, nextInt } from '../core/rng.js';
import { bitFits, startBit } from './director.js';
import { castBit } from './cast.js';
import type { ComedyDesk } from './desk.js';
import { sceneMinute, type BitRun, type ComedyScene } from './scene.js';

/** What the flat remembers of its showcases. */
export interface ShowcaseLog {
  /** The last day the night bit was staged, or let go. */
  readonly nightDay: number;
  /** Whether the opening bit has had its turn. */
  readonly opened: boolean;
}

export const NO_SHOWCASE: ShowcaseLog = { nightDay: -1, opened: false };

type Rules = typeof FLAT_SHOWCASE;

/** The minute of the day the night bit is due on this day, drawn from the seed. */
export function showcaseNightMinute(
  seed: number,
  day: number,
  rules: Rules = FLAT_SHOWCASE,
): number {
  const rng = createRng((seed ^ Math.imul(day, 2654435761)) >>> 0);
  const draw = nextInt(rng, rules.night.spreadMinutes);
  return rules.night.hour * 60 + draw.value;
}

/**
 * Whether the night bit is owed on a day: from the first night on, once
 * `everyDays` have passed since it last played. Owed, not scheduled: a night
 * the player spent away, or jumped past on a trip, leaves it owed for the
 * next night he is home.
 */
export function showcaseOwed(log: ShowcaseLog, day: number, rules: Rules = FLAT_SHOWCASE): boolean {
  if (day < rules.night.firstDay) return false;
  return log.nightDay < 0 || day - log.nightDay >= rules.night.everyDays;
}

export type ShowcaseKind = 'night' | 'opening';

export interface ShowcaseDue {
  readonly kind: ShowcaseKind;
  readonly bitIds: readonly string[];
}

/**
 * Which showcase is due now, if any. `arrivedMinute` is the absolute sim
 * minute the player arrived at (the clock's start for a new raccoon).
 */
export function showcaseDue(
  log: ShowcaseLog,
  scene: Pick<ComedyScene, 'day' | 'minute'>,
  seed: number,
  arrivedMinute: number,
  rules: Rules = FLAT_SHOWCASE,
): ShowcaseDue | null {
  const now = sceneMinute(scene);
  if (!log.opened && scene.day === rules.opening.day) {
    const since = now - arrivedMinute;
    if (since >= rules.opening.afterMinutes && since < rules.opening.lateMinutes) {
      return { kind: 'opening', bitIds: rules.opening.bitIds };
    }
  }
  if (showcaseOwed(log, scene.day, rules)) {
    const due = showcaseNightMinute(seed, scene.day, rules);
    if (scene.minute >= due && scene.minute < rules.night.untilHour * 60) {
      return { kind: 'night', bitIds: [rules.night.bitId] };
    }
  }
  return null;
}

/** The log once a showcase has had its turn, staged or let go. */
export function showcaseDone(log: ShowcaseLog, kind: ShowcaseKind, day: number): ShowcaseLog {
  return kind === 'opening' ? { ...log, opened: true } : { ...log, nightDay: day };
}

/** A bit as the showcase casts it: no hunger gate, no liked facts, anyone may wander in. */
function loosened(def: BitDef): BitDef {
  const { hours, withoutScar, withoutFacts } = def.when;
  return {
    ...def,
    when: {
      ...(hours === undefined ? {} : { hours }),
      ...(withoutScar === undefined ? {} : { withoutScar }),
      ...(withoutFacts === undefined ? {} : { withoutFacts }),
    },
    roles: def.roles.map((role): RoleDef =>
      role.role === 'witness' ? { ...role, state: 'any' } : role,
    ),
  };
}

export interface ShowcaseStart {
  readonly desk: ComedyDesk;
  /** The run that started, waiting on the player's answer; null if none could be cast. */
  readonly started: BitRun | null;
}

/**
 * Starts the first of `bitIds` the flat can host with the player choosing.
 * Nothing starts while another bit is waiting or on a critical day.
 */
export function startShowcase(
  desk: ComedyDesk,
  scene: ComedyScene,
  bitIds: readonly string[],
  bits: readonly BitDef[] = COMEDY_BITS,
): ShowcaseStart {
  const director = desk.director;
  if (director.running !== null || scene.critical) return { desk, started: null };
  let rng = director.rng;
  for (const id of bitIds) {
    const found = bits.find((bit) => bit.id === id);
    if (found === undefined) continue;
    const def = loosened(found);
    if (!bitFits(def, scene, desk.memory, director)) continue;
    const tried = castBit(def, scene, rng);
    rng = tried.rng;
    if (tried.casting === null) continue;
    const run = startBit(found, tried.casting, scene, desk.memory, director.seed);
    if (!run.chooserIsPlayer) continue;
    const now = sceneMinute(scene);
    return {
      desk: {
        ...desk,
        director: {
          ...director,
          rng,
          day: scene.day,
          firedToday: (scene.day === director.day ? director.firedToday : 0) + 1,
          lastFiredDay: { ...director.lastFiredDay, [run.bitId]: scene.day },
          nextCheckAt: Math.max(director.nextCheckAt, now),
          running: run,
        },
      },
      started: run,
    };
  }
  return { desk: { ...desk, director: { ...director, rng } }, started: null };
}

/**
 * Starts a bit the story has cast itself: no dice and no hours, because the
 * story already knows who is in it. It is the player's answer or nobody's.
 */
export function startStoryBit(
  desk: ComedyDesk,
  scene: ComedyScene,
  def: BitDef,
  cast: BitRun['cast'],
): ShowcaseStart {
  const director = desk.director;
  if (director.running !== null) return { desk, started: null };
  const run = startBit(def, { cast, bystanders: [] }, scene, desk.memory, director.seed);
  if (!run.chooserIsPlayer) return { desk, started: null };
  return {
    desk: {
      ...desk,
      director: {
        ...director,
        lastFiredDay: { ...director.lastFiredDay, [run.bitId]: scene.day },
        running: run,
      },
    },
    started: run,
  };
}

/** Closes a bit nobody answered, and leaves nothing behind but the quiet after it. */
export function letGoOf(desk: ComedyDesk, runId: string, nowMinute: number): ComedyDesk {
  if (desk.director.running?.runId !== runId) return desk;
  return {
    ...desk,
    director: {
      ...desk.director,
      running: null,
      quietUntil: nowMinute + COMEDY_TUNING.quietMinutes,
    },
  };
}
