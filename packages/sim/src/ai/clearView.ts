/**
 * Nobody stands between the player and the lens when a room is first shown.
 *
 * The flat goes on living behind its loading door, so whoever was walking by
 * could be a step in front of the camera as it opened, drawn half away: the
 * first thing a newcomer saw was a see-through raccoon with himself behind
 * it (22 December). `clearTheView` is asked while the room cannot be seen
 * yet, and as a staged scene hands it back: whoever is on that line, on his
 * feet or in a seat, starts somewhere else. `keepTheView` is asked every
 * step until a newcomer has walked: nobody steps on to the line
 * and nobody sits down on it. If he was on his way to something, he goes
 * round it instead, and with no way round he leaves it for a
 * while: held at the edge until the player walked, he stood there for good
 * (23 December).
 */

import {
  AI,
  CAMERA,
  CAMERA_INDOOR,
  FIRST_LOOK,
  MOVEMENT,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { routeOf, type AgentsState } from './agents.js';
import { blockObject } from './blocked.js';
import { releaseAll } from './reservations.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where he is drawn: on the seat he has taken, or null where he stands. */
export type SeatedAt = (agent: Agent) => Spot | null;

/** Where the lens will stand for the first look, before there is one: the upright phone's, off to his side. */
export function firstLens(player: Spot): Spot {
  const yaw = (CAMERA.yaw * Math.PI) / 180;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const { reachMetres: reach } = FIRST_LOOK;
  const { sideShift } = CAMERA_INDOOR.upright;
  return {
    x: player.x + sin * reach + cos * sideShift,
    z: player.z + cos * reach - sin * sideShift,
  };
}

/** Whether somebody standing at `at` is in the strip between the player and a lens. */
export function inTheWayOfTheLens(player: Spot, at: Spot, lens: Spot): boolean {
  const length = apart(lens, player);
  if (length === 0) return false;
  const [x, z] = [(lens.x - player.x) / length, (lens.z - player.z) / length];
  const [dx, dz] = [at.x - player.x, at.z - player.z];
  const towards = dx * x + dz * z;
  return towards > 0 && towards < length && Math.abs(dx * z - dz * x) < FIRST_LOOK.sideMetres;
}

const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Him, on his feet somewhere else, with whatever he was on his way to let go. */
function standing(agent: Agent, at: Spot): Agent {
  return {
    ...agent,
    mover: { ...agent.mover, x: at.x, z: at.z, speed: 0 },
    goal: null,
    targetObjectId: null,
    verb: null,
    seatOn: null,
    seat: 0,
    activity: 'idle',
    path: [],
    remainingMinutes: 0,
    walkedMinutes: 0,
    stalledMinutes: 0,
    passageMinutes: 0,
    givingWay: null,
    wasAt: null,
  };
}

/**
 * The household with nobody in front of the lens. Each who was goes to the
 * nearest of `spots` that is out of its way and that nobody has.
 */
export function clearTheView(
  state: AgentsState,
  player: Spot,
  lens: Spot,
  spots: readonly Spot[],
  seatedAt: SeatedAt,
): AgentsState {
  let { agents, reservations } = state;
  for (const agent of state.agents) {
    const { id, mover } = agent;
    if (!inTheWayOfTheLens(player, seatedAt(agent) ?? mover, lens)) continue;
    const others = [player, ...agents.flatMap((one) => (one.id === id ? [] : [one.mover]))];
    const [to] = spots
      .filter((spot) => !inTheWayOfTheLens(player, spot, lens))
      .filter((spot) => others.every((one) => apart(one, spot) >= FIRST_LOOK.apartMetres))
      .sort((a, b) => apart(a, mover) - apart(b, mover));
    if (to === undefined) continue;
    agents = agents.map((one) => (one.id === id ? standing(one, to) : one));
    reservations = releaseAll(reservations, id);
  }
  return agents === state.agents ? state : { ...state, agents, reservations };
}

/** Him, done with a thing for a while, and when he next makes up his mind. */
function leaving(agent: Agent, objectId: string, minute: number, decides: number): Agent {
  return {
    ...standing(agent, agent.mover),
    blocked: blockObject(agent.blocked, objectId, minute),
    nextDecisionMinute: decides,
  };
}

/** Metres between the points of a way that are looked at. */
const LOOK_M = 0.1;

/** Whether a walk from `from` along `way` stays off the line all the way. */
function staysOff(player: Spot, lens: Spot, from: Spot, way: readonly Spot[]): boolean {
  let at = from;
  for (const next of way) {
    const steps = Math.max(1, Math.ceil(apart(at, next) / LOOK_M));
    for (let i = 1; i <= steps; i += 1) {
      const share = i / steps;
      const x = at.x + (next.x - at.x) * share;
      const z = at.z + (next.z - at.z) * share;
      if (inTheWayOfTheLens(player, { x, z }, lens)) return false;
    }
    at = next;
  }
  return true;
}

/** The last home the line was shut in: he has not walked yet, so it is asked for over and over. */
let shut: { readonly of: InteriorDef; readonly key: string; readonly home: InteriorDef } | null =
  null;

/** The home with the line from the player to the lens stood full, as furniture would be. */
function withTheLineShut(home: InteriorDef, player: Spot, lens: Spot): InteriorDef {
  const key = [player.x, player.z, lens.x, lens.z].map((metres) => metres.toFixed(2)).join();
  if (shut?.of === home && shut.key === key) return shut.home;
  const across: InteriorObjectDef = {
    id: 'line-to-the-lens',
    kind: 'sideboard',
    room: '',
    x: (player.x + lens.x) / 2,
    z: (player.z + lens.z) / 2,
    /* A way is kept a body's radius off furniture already. */
    width: 2 * (FIRST_LOOK.sideMetres - MOVEMENT.radius),
    depth: apart(player, lens),
    height: 1,
    rotation: (Math.atan2(lens.x - player.x, lens.z - player.z) * 180) / Math.PI,
    solid: true,
  };
  shut = { of: home, key, home: { ...home, objects: [...home.objects, across] } };
  return shut.home;
}

/** The way round the line to what he is about, or null where there is none. */
function roundTheLine(
  agent: Agent,
  player: Spot,
  lens: Spot,
  home: InteriorDef,
): readonly Spot[] | null {
  const found = routeOf(agent, withTheLineShut(home, player, lens));
  if (found === null || found.way.length === 0) return null;
  return staysOff(player, lens, agent.mover, [...found.way, found.to]) ? found.way : null;
}

/** Him with the way round, where the way he has just planned is over the line. */
function setOffRound(agent: Agent, player: Spot, lens: Spot, home: InteriorDef): Agent {
  const straight = routeOf(agent, home);
  if (straight === null) return agent;
  if (staysOff(player, lens, agent.mover, [...agent.path, straight.to])) return agent;
  const path = roundTheLine(agent, player, lens, home);
  return path === null ? agent : { ...agent, path };
}

const DEG = Math.PI / 180;

/** Him still turning to his way, on the spot he stood on; null once he may walk. */
function turning(was: Agent, agent: Agent, dtSeconds: number): Agent | null {
  const [next] = agent.path;
  if (next === undefined || agent.activity !== 'walking' || was.mover.speed > 0) return null;
  const { x, z, facing } = was.mover;
  const off = Math.atan2(next.x - x, next.z - z) - facing;
  const turn = Math.atan2(Math.sin(off), Math.cos(off));
  if (Math.abs(turn) <= FIRST_LOOK.turnedWithinDeg * DEG) return null;
  const most = FIRST_LOOK.turnDegPerSec * DEG * dtSeconds;
  const by = Math.sign(turn) * Math.min(Math.abs(turn), most);
  return { ...agent, mover: { ...agent.mover, x, z, speed: 0, facing: facing + by } };
}

/**
 * The household with nobody at a job done on the line: what `keepTheView` is
 * while the room cannot be seen. Walking across it hides nobody then, and
 * held back from crossing half the room is out of his reach.
 */
export function jobsOffTheLine(
  state: AgentsState,
  minute: number,
  player: Spot,
  lens: Spot,
  seatedAt: SeatedAt,
): AgentsState {
  let { reservations } = state;
  const agents = state.agents.map((agent) => {
    const { activity, id, mover, targetObjectId } = agent;
    if (activity !== 'using' || targetObjectId === null) return agent;
    if (!inTheWayOfTheLens(player, seatedAt(agent) ?? mover, lens)) return agent;
    reservations = releaseAll(reservations, id);
    return leaving(agent, targetObjectId, minute, minute);
  });
  return { ...state, agents, reservations };
}

/** One step of the household, less whatever would put somebody on the line. `minute` is the sim's own, and `dtSeconds` how long the step was. */
export function keepTheView(
  before: AgentsState,
  after: AgentsState,
  minute: number,
  dtSeconds: number,
  player: Spot,
  lens: Spot,
  seatedAt: SeatedAt,
  home: InteriorDef,
): AgentsState {
  const hides = (one: Agent): boolean =>
    inTheWayOfTheLens(player, seatedAt(one) ?? one.mover, lens);
  let { reservations } = after;
  const agents = after.agents.map((agent) => {
    const was = before.agents.find(({ id }) => id === agent.id);
    if (was === undefined || hides(was)) return agent;
    if (!hides(agent)) {
      const still = turning(was, agent, dtSeconds);
      if (still !== null) return still;
      const leaves = agent.activity === 'walking' && was.targetObjectId !== agent.targetObjectId;
      return leaves ? setOffRound(agent, player, lens, home) : agent;
    }
    const { activity, mover, targetObjectId } = was;
    if (activity !== 'walking' || targetObjectId === null) {
      return { ...was, mover: { ...mover, speed: 0 } };
    }
    /* Not when he has reached it: what he is about is on the line itself. */
    const path =
      agent.activity === 'walking' ? roundTheLine({ ...agent, mover }, player, lens, home) : null;
    /* Held where he is while he turns, or his first step round is a step on to it. */
    if (path !== null) {
      return { ...agent, path, mover: { ...agent.mover, x: mover.x, z: mover.z, speed: 0 } };
    }
    reservations = releaseAll(reservations, was.id);
    return leaving(was, targetObjectId, minute, minute + AI.decisionFloorMinutes);
  });
  return { ...after, agents, reservations };
}
