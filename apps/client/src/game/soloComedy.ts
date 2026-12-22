/**
 * Comedy in the solo game: the same desk the room runs (`packages/sim`
 * `comedy/desk.ts`), read off the local flat as it really is.
 *
 * The scene is the player and the roommates the local AI is running, with
 * their own needs and whether they are asleep in bed right now; the facts
 * come from the real kitchen and household, through the same `factsOf` the
 * room uses. A ripple lands on the same things: the player's needs, the
 * roommates' needs, bonds, grudges and good moments, the flat's
 * cleanliness and the landlord's patience. A purchase goes through the real
 * purse and cooking through the real larder, both handed in by the caller,
 * so nothing here moves money or food itself.
 *
 * Only the player's own purse buys and only the player cooks from the
 * kitchen: alone, the kitchen is the player's shopping.
 */

import {
  EVERY_BIT,
  type CharacterId,
  type ChoiceKind,
  type FlatFitting,
  type RippleChip,
} from '@roomate/content';
import {
  applyComedyRipple,
  answerComedy,
  factsOf,
  fittingsAfter,
  isRentDay,
  openComedyDesk,
  sceneMinute,
  seedFromString,
  stepBin,
  tickComedyDesk,
  type Agent,
  type Answered,
  type ComedyActor,
  type ComedyDesk,
  type ComedyScene,
  type ComedyStage,
  type DeskTurn,
  type FlatLife,
  type Larder,
  type LandlordState,
  type Needs,
  type ShowcaseLog,
  type SimClock,
  NO_SHOWCASE,
} from '@roomate/sim';

/** The player's actor id in the solo flat, the one the local game already uses. */
export const SOLO_PLAYER = 'local';

/**
 * The first morning (`BREAKFAST` in content), in order: not begun, the
 * question put, answered and out for the shopping, and home with it.
 */
export type Breakfast = 'owed' | 'asked' | 'errand' | 'home';

/** What the solo flat keeps of its comedy between visits. */
export interface SoloComedy {
  readonly desk: ComedyDesk;
  readonly binHours: number;
  readonly fittings: readonly FlatFitting[];
  /** The sim time it last looked, for the bin. */
  readonly at: SimClock | null;
  /** Which of the flat's promised bits (`FLAT_SHOWCASE`) have had their turn. */
  readonly showcase: ShowcaseLog;
  /** How far a new raccoon's first morning has got. Null in a flat that began before there was one. */
  readonly breakfast: Breakfast | null;
}

/**
 * New dice for a player's visit. The comedy drawn from it on the first visit
 * is kept in the flat's save, so one flat stays the same flat after a reload
 * and two players' flats are funny at different moments.
 */
export function freshSeed(): string {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0);
}

export function openSoloComedy(seed: string, breakfast: Breakfast | null = null): SoloComedy {
  return {
    desk: openComedyDesk(seedFromString(`${seed}:comedy`)),
    binHours: 0,
    fittings: [],
    at: null,
    showcase: NO_SHOWCASE,
    breakfast,
  };
}

/** The local flat, as the comedy reads and changes it. */
export interface SoloFlat {
  readonly clock: SimClock;
  readonly seed: string;
  readonly character: CharacterId;
  readonly needs: Needs;
  readonly agents: readonly Agent[];
  readonly cleanliness: number;
  readonly landlord: LandlordState;
  readonly larder: Larder;
  /** Still finding their feet: no bit starts yet (`arrival.ts`). */
  readonly arriving: boolean;
  /** On the way to, or in the middle of, something he chose: it finishes before a bit starts. */
  readonly busy: boolean;
}

function asleep(agent: Agent): boolean {
  return agent.activity === 'using' && (agent.verb === 'sleep' || agent.verb === 'nap');
}

/** The scene: the player and the roommates as they are this minute. */
export function soloScene(flat: SoloFlat, solo: SoloComedy): ComedyScene {
  const player: ComedyActor = {
    id: SOLO_PLAYER,
    character: flat.character,
    isPlayer: true,
    awake: true,
    home: true,
    busy: flat.busy,
    needs: flat.needs,
  };
  const mates = flat.agents.map((agent): ComedyActor => ({
    id: agent.id,
    character: agent.id,
    isPlayer: false,
    awake: !asleep(agent),
    home: true,
    needs: agent.needs,
  }));
  return {
    day: flat.clock.day,
    minute: Math.floor(flat.clock.minuteOfDay),
    actors: [player, ...mates],
    facts: factsOf(
      {
        larder: flat.larder,
        cleanliness: flat.cleanliness,
        binHours: solo.binHours,
        fittings: solo.fittings,
      },
      flat.clock,
      flat.seed,
    ),
    cleanliness: flat.cleanliness,
    critical: isRentDay(flat.clock.day) || flat.landlord.servedDay === flat.clock.day,
    arriving: flat.arriving,
  };
}

function binMoved(solo: SoloComedy, flat: SoloFlat): SoloComedy {
  const occupants = 1 + flat.agents.length;
  const binHours =
    solo.at === null ? solo.binHours : stepBin(solo.binHours, solo.at, flat.clock, occupants);
  return { ...solo, binHours, at: flat.clock };
}

/**
 * The flat while the player is out of it, on a ride or anywhere else: the bin
 * still fills, and nothing starts, times out or is answered for them.
 */
export function tickSoloAway(solo: SoloComedy, flat: SoloFlat): SoloComedy {
  return binMoved(solo, flat);
}

/**
 * The player is home again. A bit they left before answering is asked from the
 * top, with its whole time to answer; `setup` is that part, or null.
 */
export function askAgain(
  solo: SoloComedy,
  clock: SimClock,
): { solo: SoloComedy; setup: ComedyStage | null } {
  const { director } = solo.desk;
  const run = director.running;
  if (run === null) return { solo, setup: null };
  const startedAt = sceneMinute({ day: clock.day, minute: Math.floor(clock.minuteOfDay) });
  return {
    solo: {
      ...solo,
      desk: { ...solo.desk, director: { ...director, running: { ...run, startedAt } } },
    },
    setup: run.setup,
  };
}

/** One look at the flat: the bin moves on, and the desk may start or close a bit. */
export function tickSolo(solo: SoloComedy, flat: SoloFlat): { solo: SoloComedy; turn: DeskTurn } {
  const moved = binMoved(solo, flat);
  const turn = tickComedyDesk(moved.desk, soloScene(flat, moved));
  return { solo: { ...moved, desk: turn.desk }, turn };
}

/** The player's answer, checked by the desk exactly as the room checks it. */
export function answerSolo(
  solo: SoloComedy,
  runId: string,
  choice: ChoiceKind,
  clock: SimClock,
): { solo: SoloComedy; answered: Answered } | null {
  const done = answerComedy(
    solo.desk,
    SOLO_PLAYER,
    { runId, choice },
    { day: clock.day, minute: Math.floor(clock.minuteOfDay) },
    EVERY_BIT,
  );
  return done.ok ? { solo: { ...solo, desk: done.desk }, answered: done.answered } : null;
}

/** The real purse and the real kitchen, as the local game holds them. */
export interface SoloShop {
  /** Buys one through the player's purse; true when the purse said yes. */
  readonly buy: (buyableId: string) => boolean;
  /** Cooks a recipe from the player's kitchen; true when there was enough. */
  readonly cook: (recipeId: string) => boolean;
}

/** What an answered bit leaves on the local flat. */
export interface SoloLanded {
  readonly solo: SoloComedy;
  readonly stage: ComedyStage;
  readonly needs: Needs;
  readonly agents: readonly Agent[];
  readonly cleanliness: number;
  readonly landlord: LandlordState;
}

/**
 * The whole ripple, on the local flat. The player has no relationship list
 * of their own here (how they feel is theirs), so bonds and grudges the
 * player would hold are dropped; the roommates' are kept.
 */
export function landSolo(
  solo: SoloComedy,
  answered: Answered,
  flat: SoloFlat,
  shop: SoloShop,
): SoloLanded {
  const ripple = answered.ripple;
  const byId = new Map(flat.agents.map((agent) => [agent.id as string, agent]));
  const life: FlatLife = {
    needs: {
      [SOLO_PLAYER]: flat.needs,
      ...Object.fromEntries(flat.agents.map((a) => [a.id, a.needs])),
    },
    relationships: Object.fromEntries(flat.agents.map((a) => [a.id, a.relationships])),
    grievances: Object.fromEntries(flat.agents.map((a) => [a.id, a.grievances])),
    fondness: Object.fromEntries(flat.agents.map((a) => [a.id, a.fondness])),
    cleanliness: flat.cleanliness,
    landlord: flat.landlord,
  };
  const after = applyComedyRipple(life, ripple, flat.clock.day, answered.stage.runId);

  const bought: string[] = [];
  const chips: { who: string; chip: RippleChip }[] = [];
  for (const buy of ripple.buys) {
    if (buy.who !== SOLO_PLAYER || !shop.buy(buy.buyableId)) continue;
    bought.push(buy.buyableId);
    chips.push({ who: buy.who, chip: { kind: 'receipt', buyableId: buy.buyableId } });
  }
  for (const meal of ripple.cooks) {
    if (meal.who === SOLO_PLAYER) shop.cook(meal.recipeId);
  }
  const end = answered.stage.directions.reduce((last, d) => Math.max(last, d.atMs + d.ms), 0);

  return {
    solo: {
      ...solo,
      fittings: fittingsAfter(solo.fittings, bought),
      binHours: ripple.cleanliness > 0 ? 0 : solo.binHours,
    },
    stage: {
      ...answered.stage,
      directions: [
        ...answered.stage.directions,
        ...chips.map(({ who, chip }) => ({ atMs: end, ms: 0, beat: 'chip' as const, who, chip })),
      ],
    },
    needs: after.needs[SOLO_PLAYER] ?? flat.needs,
    agents: flat.agents.map((agent) => {
      const was = byId.get(agent.id);
      if (was === undefined) return agent;
      return {
        ...was,
        needs: after.needs[agent.id] ?? was.needs,
        relationships: after.relationships[agent.id] ?? was.relationships,
        grievances: after.grievances[agent.id] ?? was.grievances,
        fondness: after.fondness[agent.id] ?? was.fondness,
      };
    }),
    cleanliness: after.cleanliness,
    landlord: after.landlord,
  };
}
