/**
 * The flatmates' comings and goings, as the flat lives them.
 *
 * The timetable says who is out (`state/outings.ts`). This keeps the flat to
 * it: somebody who is due gets up and goes to the front door, says where he
 * is off to, opens it and is gone; and comes back through it with what he
 * went for. Which door that is, the home's own portals say.
 */

import {
  HOME_UNIT,
  OUTINGS,
  carriedItem,
  portalsAt,
  type CharacterId,
  type InteriorDef,
} from '@roomate/content';
import {
  absoluteMinute,
  enterFlat,
  isThroughDoor,
  leaveFlat,
  rotaMinute,
  sendToDoor,
  type Agent,
  type AgentsState,
  type Outing,
  type SimClock,
} from '@roomate/sim';
import { outingSoon, whereIsMate } from '../state/outings.ts';

export interface MateLine {
  readonly who: CharacterId;
  readonly text: string;
}

export interface MatesOut {
  /** One step of the flat's time. Hands back the flat's raccoons and what was said. */
  readonly step: (
    agents: AgentsState,
    clock: SimClock,
  ) => { readonly agents: AgentsState; readonly said: readonly MateLine[] };
  /** How many live here and are out. */
  readonly count: () => number;
  /** Where somebody who is out has gone, or null for somebody who is in. */
  readonly goneTo: (who: CharacterId) => string | null;
  /** The item in his paws as he comes in, for a little while, or null. */
  readonly carrying: (who: CharacterId, clock: SimClock) => string | null;
}

interface Away {
  readonly agent: Agent;
  readonly outing: Outing;
}

const outdoorsFrom = (place: string): string | null =>
  portalsAt(place).find(({ kind, to }) => kind === 'door' && to !== null)?.objectId ?? null;

export function createMatesOut(home: InteriorDef, cast: readonly CharacterId[]): MatesOut {
  const door = outdoorsFrom(HOME_UNIT);
  const away = new Map<CharacterId, Away>();
  const brought = new Map<CharacterId, { readonly item: string; readonly since: number }>();
  /** Said on the way to the door once, however long the way is. */
  const saidGoodbye = new Set<string>();
  /** Until the first step nobody is watching: whoever is out by then is simply out. */
  let begun = false;

  const go = (agents: AgentsState, outing: Outing): AgentsState => {
    const left = leaveFlat(agents, outing.who);
    if (left.agent !== null) away.set(outing.who, { agent: left.agent, outing });
    brought.delete(outing.who);
    return left.state;
  };

  const step: MatesOut['step'] = (before, clock) => {
    const minute = rotaMinute(clock);
    const said: MateLine[] = [];
    let agents = before;
    if (door === null) return { agents, said };
    for (const who of cast) {
      const here = agents.agents.find(({ id }) => id === who);
      const where = whereIsMate(who, minute);
      const outing = where.at === 'home' ? outingSoon(who, minute) : where.outing;
      if (outing === null) {
        const back = away.get(who);
        if (back === undefined) continue;
        away.delete(who);
        agents = enterFlat(agents, back.agent, door, home, absoluteMinute(clock));
        said.push({ who, text: back.outing.lines.back });
        const item = back.outing.brings === null ? null : carriedItem(back.outing.brings);
        if (item !== null) brought.set(who, { item, since: minute });
        continue;
      }
      if (here === undefined) continue;
      if (
        (!begun && where.at !== 'home') ||
        isThroughDoor(here, door, home) ||
        minute >= outing.leaves + OUTINGS.toTheDoor
      ) {
        agents = go(agents, outing);
        continue;
      }
      /* A job in hand is finished first, as long as there is time for it. */
      const busy = here.activity === 'using' && here.goal === 'tidy';
      if (busy && minute < outing.leaves) continue;
      agents = sendToDoor(agents, who, door, home);
      if (saidGoodbye.has(outing.id)) continue;
      saidGoodbye.add(outing.id);
      said.push({ who, text: outing.lines.out });
    }
    begun = true;
    return { agents, said };
  };

  return {
    step,
    count: () => away.size,
    goneTo: (who) => away.get(who)?.outing.place ?? null,
    carrying: (who, clock) => {
      const held = brought.get(who);
      if (held === undefined) return null;
      if (rotaMinute(clock) - held.since <= OUTINGS.showsIt) return held.item;
      brought.delete(who);
      return null;
    },
  };
}
