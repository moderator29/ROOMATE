/**
 * The flatmates a room runs.
 *
 * In a shared flat the three or four raccoons who are not players are
 * simulated once, here, by `packages/sim`'s own agents: every decision is
 * the server's, made with the room's seeded generator on the room's clock.
 * Clients are sent targets and rest states (a leg to walk, a seat to be
 * on), never a position per frame. `docs/team/flatmates-contract.md` is the
 * readable version.
 *
 * This file is the bookkeeping around `stepAgents`: who is in the cast, the
 * view of each flatmate that goes on the wire, and the two lists of who has
 * what made into one. Pure, except for `warmFlatmates`.
 */

import {
  FLAT_3B,
  ROOMMATES,
  type CharacterId,
  type ApartmentDef,
  type InteriorDef,
  type RoommateDef,
} from '@roomate/content';
import {
  bodyOfAgent,
  buildObstacles,
  createAgents,
  createHousehold,
  createRng,
  interactSpot,
  nextInt,
  releaseAll,
  simMinutesFor,
  stepAgents,
  type Agent,
  type AgentLine,
  type AgentsState,
  type HouseholdState,
  type Obstacles,
  type Reservations,
  type SimClock,
} from '@roomate/sim';

/** How long one step of the flatmates is, in seconds: every second tick of the room. */
export const FLATMATE_STEP_SECONDS = 0.2;

/** One flatmate as every client reads them. */
export interface FlatmateView {
  readonly id: CharacterId;
  readonly activity: Agent['activity'];
  /** Where they were when this leg, or this use, began. */
  readonly atX: number;
  readonly atZ: number;
  /** Whether there is somewhere they are walking to, and where. */
  readonly walking: boolean;
  readonly toX: number;
  readonly toZ: number;
  /** The thing in use, or being walked to. Empty for none. */
  readonly objectId: string;
  readonly verb: string;
  readonly seat: number;
  /** The room's sim minute this leg or this use began. */
  readonly since: number;
  /** A comedy bit is directing them: the stage's directions move the body, not this. */
  readonly staged: boolean;
}

export interface FlatCast {
  readonly agents: AgentsState;
  /** The sim time the cast was last stepped to. */
  readonly clock: SimClock;
  /** The flat the agents tidy and dirty when the room's own household is not the flat's. */
  readonly household: HouseholdState;
  readonly views: Readonly<Record<string, FlatmateView>>;
}

/**
 * Who the room simulates: the flatmates no present player is playing, and
 * no more than the beds the players leave. With one player this is the
 * sim's own `flatCast`; the same rule, for several.
 */
export function roomCast(
  sleeps: number,
  seed: number,
  played: readonly CharacterId[],
  players: number,
): readonly RoommateDef[] {
  const cast = ROOMMATES.filter((def) => !played.includes(def.id));
  // A player who is one of the flatmates sleeps in that flatmate's bed.
  const outsiders = Math.max(0, players - (ROOMMATES.length - cast.length));
  const beds = sleeps - (ROOMMATES.length - cast.length) - outsiders;
  const over = cast.length - Math.max(0, beds);
  if (over <= 0) return cast;
  const away = new Set<number>();
  let rng = createRng(seed);
  while (away.size < over) {
    const draw = nextInt(rng, cast.length);
    rng = draw.state;
    away.add(draw.value);
  }
  return cast.filter((_, index) => !away.has(index));
}

function absoluteMinute(clock: SimClock): number {
  return clock.day * 1440 + clock.minuteOfDay;
}

function viewOf(agent: Agent, interior: InteriorDef, since: number, staged: boolean): FlatmateView {
  const target =
    agent.targetObjectId === null
      ? undefined
      : interior.objects.find((object) => object.id === agent.targetObjectId);
  const next = agent.path[0] ?? (target === undefined ? undefined : interactSpot(target));
  const walking = agent.activity === 'walking' && next !== undefined;
  // Seated or working, a body is where the thing puts it, not where the feet last were.
  const at = agent.activity === 'using' ? bodyOfAgent(agent, interior) : agent.mover;
  return {
    id: agent.id,
    activity: agent.activity,
    atX: at.x,
    atZ: at.z,
    walking,
    toX: walking ? next.x : at.x,
    toZ: walking ? next.z : at.z,
    objectId: agent.targetObjectId ?? '',
    verb: agent.verb ?? '',
    seat: agent.seat,
    since,
    staged,
  };
}

/** A new leg, a new thing, or a different state: what makes a view worth sending again. */
function turned(before: Agent | undefined, after: Agent): boolean {
  return (
    before === undefined ||
    before.activity !== after.activity ||
    before.targetObjectId !== after.targetObjectId ||
    before.verb !== after.verb ||
    before.seat !== after.seat ||
    before.path.length !== after.path.length
  );
}

function viewsOf(
  before: AgentsState | null,
  after: AgentsState,
  kept: Readonly<Record<string, FlatmateView>>,
  interior: InteriorDef,
  since: number,
  staged: readonly string[] = [],
): Record<string, FlatmateView> {
  const views: Record<string, FlatmateView> = {};
  for (const agent of after.agents) {
    const was = before?.agents.find((other) => other.id === agent.id);
    const old = kept[agent.id];
    const onStage = staged.includes(agent.id);
    views[agent.id] =
      old !== undefined && old.staged === onStage && !turned(was, agent)
        ? old
        : viewOf(agent, interior, since, onStage);
  }
  return views;
}

/** The cast for a flat that has just opened, stood on its spawn points. */
export function openCast(
  seed: number,
  clock: SimClock,
  played: readonly CharacterId[] = [],
  players = 0,
  interior: ApartmentDef = FLAT_3B,
): FlatCast {
  const cast = roomCast(interior.sleeps, seed, played, players);
  const agents = createAgents(interior, createRng(seed), undefined, cast);
  return {
    agents,
    clock,
    household: createHousehold(),
    views: viewsOf(null, agents, {}, interior, absoluteMinute(clock)),
  };
}

/**
 * The cast after a player has come or gone: a flatmate a player now plays
 * leaves, and one nobody plays any more is back at a spawn point. Everybody
 * else carries on exactly as they were.
 */
export function recast(
  cast: FlatCast,
  seed: number,
  played: readonly CharacterId[],
  players: number,
  interior: ApartmentDef = FLAT_3B,
): FlatCast {
  const wanted = roomCast(interior.sleeps, seed, played, players);
  const staying = cast.agents.agents.filter((agent) => wanted.some((def) => def.id === agent.id));
  const gone = cast.agents.agents.filter((agent) => !staying.includes(agent));
  const missing = wanted.filter((def) => !staying.some((agent) => agent.id === def.id));
  if (gone.length === 0 && missing.length === 0) return cast;
  let reservations = cast.agents.reservations;
  for (const agent of gone) reservations = releaseAll(reservations, agent.id);
  const back = createAgents(interior, cast.agents.rng, undefined, missing).agents;
  const agents: AgentsState = { ...cast.agents, agents: [...staying, ...back], reservations };
  return {
    ...cast,
    agents,
    views: viewsOf(cast.agents, agents, cast.views, interior, absoluteMinute(cast.clock)),
  };
}

export interface CastStepInput {
  /** The room's sim time now. */
  readonly now: SimClock;
  /** What the players hold, by slot, so no flatmate chooses a seat a player has. */
  readonly held: Reservations;
  /**
   * The one player the sim's agents can see: `stepAgents` takes one. The
   * room passes whoever has been in longest.
   */
  readonly player: { readonly id: string; readonly x: number; readonly z: number } | null;
  /** Flatmates a comedy bit is directing: not stepped until it lets them go. */
  readonly staged: readonly string[];
  /** The flat's own household when the room keeps it; else the cast's own is used. */
  readonly household: HouseholdState | null;
  readonly obstacles: Obstacles;
  readonly interior: ApartmentDef;
}

export interface CastStep {
  readonly cast: FlatCast;
  /** The household after the flatmates' doings, for a room that keeps the flat's. */
  readonly household: HouseholdState;
  readonly speech: readonly AgentLine[];
  /** The flatmates whose view changed on this step. */
  readonly changed: readonly string[];
}

/**
 * One step of the cast: `FLATMATE_STEP_SECONDS` of walking and deciding,
 * however long it really was since the last one. A room that stood empty
 * does not make its flatmates sprint to catch up; the time is simply gone.
 */
export function stepCast(cast: FlatCast, input: CastStepInput): CastStep {
  const household = input.household ?? cast.household;
  const staged = cast.agents.agents.filter((agent) => input.staged.includes(agent.id));
  const free = cast.agents.agents.filter((agent) => !input.staged.includes(agent.id));
  // The players' holds go in beside the flatmates' own for the step, and come out after.
  const theirs = new Set(Object.values(input.held));
  const result = stepAgents(
    {
      ...cast.agents,
      agents: free,
      reservations: { ...cast.agents.reservations, ...input.held },
    },
    {
      clock: input.now,
      previousClock: cast.clock,
      household,
      obstacles: input.obstacles,
      apartment: input.interior,
      player: input.player,
      dtSeconds: FLATMATE_STEP_SECONDS,
      dtMinutes: simMinutesFor(FLATMATE_STEP_SECONDS),
    },
  );
  let reservations = result.state.reservations;
  for (const id of theirs) reservations = releaseAll(reservations, id);
  // In the order they were in: the order is who decides first.
  const order = cast.agents.agents.map((agent) => agent.id);
  const stepped = [...result.state.agents, ...staged].sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  );
  const agents: AgentsState = { ...result.state, agents: stepped, reservations };
  const views = viewsOf(
    cast.agents,
    agents,
    cast.views,
    input.interior,
    absoluteMinute(input.now),
    input.staged,
  );
  const changed = Object.keys(views).filter((id) => views[id] !== cast.views[id]);
  return {
    cast: {
      agents,
      clock: input.now,
      household: input.household === null ? result.household : cast.household,
      views,
    },
    household: result.household,
    speech: result.speech,
    changed,
  };
}

/** What the flatmates hold, as holds a player's claim is judged against: slot to character. */
export function flatmateSeats(cast: FlatCast): {
  readonly slot: string;
  readonly objectId: string;
  readonly seat: number;
  readonly by: string;
}[] {
  return Object.entries(cast.agents.reservations).map(([slot, by]) => {
    const hash = slot.indexOf('#');
    return {
      slot,
      objectId: hash < 0 ? slot : slot.slice(0, hash),
      seat: hash < 0 ? 0 : Number.parseInt(slot.slice(hash + 1), 10) || 0,
      by,
    };
  });
}

/** Where each flatmate's body is, for the last look a player's claim takes on arriving. */
export function flatmateBodies(
  cast: FlatCast,
  interior: InteriorDef = FLAT_3B,
): { readonly id: string; readonly x: number; readonly z: number }[] {
  return cast.agents.agents.map((agent) => bodyOfAgent(agent, interior));
}

/**
 * Run a throwaway cast for a moment, so the first real room does not pay
 * for the engine compiling the agents' code: cold, the first step of a cast
 * measured 31 to 46 ms on the build machine, and warm 3 to 10. Called once
 * when the server starts with the flatmates switched on.
 */
export function warmFlatmates(steps = 400): void {
  const obstacles = buildObstacles(FLAT_3B);
  let cast = openCast(1, { day: 1, minuteOfDay: 7 * 60 });
  for (let step = 0; step < steps; step += 1) {
    const minute = cast.clock.minuteOfDay + simMinutesFor(FLATMATE_STEP_SECONDS);
    const now: SimClock =
      minute >= 1440
        ? { day: cast.clock.day + 1, minuteOfDay: minute - 1440 }
        : { day: cast.clock.day, minuteOfDay: minute };
    cast = stepCast(cast, {
      now,
      held: {},
      player: null,
      staged: [],
      household: null,
      obstacles,
      interior: FLAT_3B,
    }).cast;
  }
}
