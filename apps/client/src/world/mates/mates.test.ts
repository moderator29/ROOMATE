/** One flatmate, one errand: the same raccoon on the pavement, at the counter and on the map. */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ERRANDS,
  GROCER,
  INTERIORS,
  KERB,
  MARKET_BUILDING,
  MOVEMENT,
  interiorAt,
} from '@roomate/content';
import { buildObstacles, isWalkable, outingsOn } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { peopleNow, pointOfPerson } from '../../map/people.ts';
import { guideArea } from '../../nav/areas.ts';
import { groundOf } from '../../nav/groundY.ts';
import { outingWorld, useOutings, whereIsMate } from '../../state/outings.ts';
import { useProfile } from '../../state/profile.ts';
import { matePath, onStreet, poseAlong } from './matePath.ts';
import { visitPlan, visitPose } from './visit.ts';

const TUESDAY = 5;
const PLACES = [...new Set([...ERRANDS.map(({ place }) => place), MARKET_BUILDING])];
const hasRoom = (place: string) => place in INTERIORS;

function milk() {
  const found = outingsOn(TUESDAY, outingWorld()).find(({ brings }) => brings === 'milk');
  if (found === undefined) throw new Error('nobody is going for milk');
  return found;
}
const clockAt = (minute: number) => ({ day: TUESDAY, minuteOfDay: minute - (TUESDAY - 1) * 1440 });

beforeEach(() => {
  useProfile.setState({ characterId: 'boss' });
  useOutings.getState().keep([]);
});

describe('the way a flatmate goes', () => {
  it('is on the pavement all along, but for the crossings, to every place in the week', () => {
    const height = groundOf('mainland/riverside/market-row');
    const area = guideArea('mainland/riverside/market-row');
    expect(area).not.toBeNull();
    for (const place of PLACES) {
      const path = matePath(place);
      expect(path, place).not.toBeNull();
      if (path === null || area === null) continue;
      let onRoad = 0;
      const steps = Math.ceil(path.metres / 0.5);
      for (let k = 0; k <= steps; k += 1) {
        const at = poseAlong(path, k / steps, false);
        expect(
          isWalkable(at.x, at.z, MOVEMENT.radius * 0.6, area.solid),
          `${place} ${String(k)}`,
        ).toBe(true);
        if (height(at.x, at.z) < KERB.height / 2) onRoad += 0.5;
      }
      expect(onRoad / path.metres, place).toBeLessThan(0.6);
    }
  });

  it('runs one way going and the other way coming home, and faces the way he walks', () => {
    const path = matePath(GROCER);
    if (path === null) throw new Error('no way');
    const out = poseAlong(path, 0.5, false);
    const back = poseAlong(path, 0.5, true);
    expect([back.x, back.z]).toEqual([out.x, out.z]);
    expect(Math.abs(Math.cos(out.facing) + Math.cos(back.facing))).toBeLessThan(1e-9);
  });

  it('has him on the street or in the shop, never both, and on the map wherever he is', () => {
    const { who, leaves, arrives, departs, home } = milk();
    const seen = new Set<string>();
    for (let minute = leaves - 5; minute < home + 5; minute += 1) {
      const where = whereIsMate(who, minute);
      const street = onStreet(where, hasRoom);
      useGameStore.getState().patch({ clock: clockAt(minute) });
      const face = pointOfPerson(who);
      if (street !== null) expect([face?.x, face?.z]).toEqual([street.x, street.z]);
      const at = street !== null ? 'street' : where.at;
      expect(face === null, `${at} at ${String(minute)}`).toBe(at === 'home' || at === 'stairs');
      seen.add(at);
    }
    expect([...seen]).toEqual(['home', 'stairs', 'street', 'place']);
    expect(arrives).toBeLessThan(departs);
  });

  it('says on the map what he is up to, and his own words on the way home', () => {
    const { who, arrives, departs, lines } = milk();
    const said = (minute: number) => {
      useGameStore.getState().patch({ clock: clockAt(minute) });
      return peopleNow().find(({ id }) => id === who);
    };
    expect(said(arrives - 5)).toMatchObject({ is: 'bound', place: GROCER, doing: lines.doing });
    expect(said(arrives + 5)).toMatchObject({ is: 'there', doing: lines.doing });
    expect(said(departs + 5)).toMatchObject({ is: 'homeward', doing: lines.back });
  });
});

describe('a visit to a shop with a room', () => {
  it('comes in at the door, stands beside where the player is served, and goes out again', () => {
    const room = interiorAt(GROCER);
    if (room === null) throw new Error('no shop');
    const solids = buildObstacles(room);
    const plan = visitPlan(room, solids);
    if (plan === null) throw new Error('nowhere to stand');
    const stay = milk().departs - milk().arrives;
    const [door] = room.spawnPoints;
    const counter = room.objects.find(({ interactAt, kind }) => kind === 'counter' && interactAt);
    const first = visitPose(plan, 0, stay);
    const middle = visitPose(plan, stay / 2, stay / 2);
    const last = visitPose(plan, stay, 0);
    expect([first.x, first.z]).toEqual([door?.x, door?.z]);
    expect([last.x, last.z]).toEqual([door?.x, door?.z]);
    expect(middle.busy).toBe(true);
    const served = counter?.interactAt ?? { x: 0, z: 0 };
    expect(Math.hypot(middle.x - served.x, middle.z - served.z)).toBeGreaterThan(0.8);
    for (let since = 0; since <= stay; since += 0.05) {
      const at = visitPose(plan, since, stay - since);
      expect(isWalkable(at.x, at.z, MOVEMENT.radius * 0.6, solids), String(since)).toBe(true);
    }
  });
});
