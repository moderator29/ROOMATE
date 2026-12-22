/**
 * Going out of the flat and coming back in, for a raccoon the flat runs.
 *
 * He walks to the front door like anybody, opens it, and is no longer in the
 * flat: not in the way, not in a chair, not answering. What he remembers and
 * how he feels goes with him, and comes back through the same door.
 */

import type { CharacterId, InteriorDef, InteriorObjectDef } from '@roomate/content';
import { findInteraction } from '../interact/catalogue.js';
import { interactSpot } from '../interact/interact.js';
import type { AgentsState } from './agents.js';
import { routeBetween } from './navigate.js';
import { releaseAll } from './reservations.js';
import type { Agent } from './types.js';

const OPEN = 'open';

const doorIn = (home: InteriorDef, doorId: string): InteriorObjectDef | undefined =>
  home.objects.find(({ id }) => id === doorId);

/** Everything he was doing, put down. */
const freeHands = {
  goal: null,
  targetObjectId: null,
  verb: null,
  seat: 0,
  activity: 'idle',
  remainingMinutes: 0,
  path: [],
  walkedMinutes: 0,
  stalledMinutes: 0,
  passageMinutes: 0,
  givingWay: null,
  wasAt: null,
} as const satisfies Partial<Agent>;

const change = (state: AgentsState, id: CharacterId, to: (agent: Agent) => Agent): AgentsState => ({
  ...state,
  reservations: releaseAll(state.reservations, id),
  agents: state.agents.map((agent) => (agent.id === id ? to(agent) : agent)),
});

/** He leaves what he is doing and makes for the door. Asked again on the way, it changes nothing. */
export function sendToDoor(
  state: AgentsState,
  id: CharacterId,
  doorId: string,
  home: InteriorDef,
): AgentsState {
  const door = doorIn(home, doorId);
  const agent = state.agents.find((one) => one.id === id);
  if (door === undefined || agent === undefined || agent.targetObjectId === doorId) return state;
  return change(state, id, (one) => ({
    ...one,
    ...freeHands,
    targetObjectId: doorId,
    verb: OPEN,
    activity: 'walking',
    path: routeBetween(home, one.mover, interactSpot(door)),
  }));
}

/** Whether he has the door open and is on his way through it. */
export function isThroughDoor(agent: Agent, doorId: string, home: InteriorDef): boolean {
  const door = doorIn(home, doorId);
  if (door === undefined || agent.activity !== 'using' || agent.targetObjectId !== doorId)
    return false;
  const takes = findInteraction(door.kind, OPEN)?.durationMinutes ?? 0;
  return agent.remainingMinutes <= takes / 2;
}

/** He is out: the flat as it is without him, and him as he was when he went. */
export function leaveFlat(
  state: AgentsState,
  id: CharacterId,
): { readonly state: AgentsState; readonly agent: Agent | null } {
  const agent = state.agents.find((one) => one.id === id);
  if (agent === undefined) return { state, agent: null };
  return {
    agent: { ...agent, ...freeHands },
    state: {
      ...state,
      reservations: releaseAll(state.reservations, id),
      agents: state.agents.filter((one) => one.id !== id),
    },
  };
}

/** He is back: inside the front door, shutting it behind him. */
export function enterFlat(
  state: AgentsState,
  agent: Agent,
  doorId: string,
  home: InteriorDef,
  minute: number,
): AgentsState {
  if (state.agents.some((one) => one.id === agent.id)) return state;
  const door = doorIn(home, doorId);
  if (door === undefined) return { ...state, agents: [...state.agents, agent] };
  const { x, z } = interactSpot(door);
  const shuts = (findInteraction(door.kind, OPEN)?.durationMinutes ?? 0) / 2;
  const back: Agent = {
    ...agent,
    ...freeHands,
    /* Into the room: the way the door is not. */
    mover: { x, z, facing: Math.atan2(x - door.x, z - door.z), speed: 0 },
    targetObjectId: doorId,
    verb: OPEN,
    activity: 'using',
    remainingMinutes: shuts,
    nextDecisionMinute: minute + shuts,
  };
  return { ...state, agents: [...state.agents, back] };
}
