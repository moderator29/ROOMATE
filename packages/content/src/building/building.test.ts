import { describe, expect, it } from 'vitest';
import {
  INTERIORS,
  LEFT_BY_JOURNEY,
  LIFT_INDICATORS,
  NUMBER_14_STOPS,
  PORTALS,
  counterpartOf,
  interiorAt,
  liftServes,
  portalsAt,
  stopAt,
} from './index.js';
import { SEED_DISTRICT, SEED_PLACES } from '../city/places.js';
import { tagAnchor } from '../apartment/types.js';

const PLACES = new Map(SEED_PLACES.map((place) => [place.id, place]));

describe('the building’s interiors', () => {
  it('stands every interior at a place the world actually declares', () => {
    for (const place of Object.keys(INTERIORS)) {
      expect(PLACES.get(place), `${place} has an interior but no place`).toBeDefined();
      expect(PLACES.get(place)?.status).toBe('open');
    }
  });

  it('puts every object in a room that interior has', () => {
    for (const [place, interior] of Object.entries(INTERIORS)) {
      const rooms = new Set(interior.rooms.map((room) => room.id));
      for (const object of interior.objects) {
        expect(rooms.has(object.room), `${place}: ${object.id} is in no room`).toBe(true);
      }
    }
  });

  it('keeps every object inside the interior’s own plan', () => {
    for (const [place, interior] of Object.entries(INTERIORS)) {
      for (const object of interior.objects) {
        expect(object.x, `${place}: ${object.id} is off the plan in x`).toBeGreaterThanOrEqual(0);
        expect(object.x).toBeLessThanOrEqual(interior.width);
        expect(object.z, `${place}: ${object.id} is off the plan in z`).toBeGreaterThanOrEqual(0);
        expect(object.z).toBeLessThanOrEqual(interior.depth);
        // A tag has to hang over the thing, not through the ceiling.
        expect(tagAnchor(object).y).toBeLessThan(4);
      }
    }
  });

  it('names no two objects the same thing in one interior', () => {
    for (const [place, interior] of Object.entries(INTERIORS)) {
      const ids = interior.objects.map((object) => object.id);
      expect(new Set(ids).size, `${place} declares an object twice`).toBe(ids.length);
    }
  });

  it('gives every landing a different reason to be walked to', () => {
    const landings = Object.entries(INTERIORS).filter(([, i]) => i.id.startsWith('number-14'));
    expect(landings.length).toBe(3);
    const signatures = landings.map(([, interior]) =>
      [...new Set(interior.objects.map((object) => object.kind))].sort().join(','),
    );
    // Three floors that are actually different, not one corridor three times.
    expect(new Set(signatures).size).toBe(3);
  });
});

describe('the portals between them', () => {
  it('hangs every portal on an object that exists where it says', () => {
    for (const portal of PORTALS) {
      if (portal.from === SEED_DISTRICT) continue;
      const interior = interiorAt(portal.from);
      expect(interior, `${portal.id}: ${portal.from} has no interior`).not.toBeNull();
      const object = interior?.objects.find((candidate) => candidate.id === portal.objectId);
      expect(object, `${portal.id}: no ${portal.objectId} in ${portal.from}`).toBeDefined();
      expect(
        object?.interactAt,
        `${portal.id}: ${portal.objectId} has nowhere to stand`,
      ).toBeDefined();
    }
  });

  it('only ever goes somewhere the game can draw', () => {
    for (const portal of PORTALS) {
      if (portal.to === null) continue;
      const drawable = interiorAt(portal.to) !== null || portal.to === SEED_DISTRICT;
      expect(drawable, `${portal.id} goes to ${portal.to}, which is not built`).toBe(true);
    }
  });

  it('says why, every time it will not open', () => {
    const shut = PORTALS.filter((portal) => portal.to === null);
    expect(shut.length).toBeGreaterThan(0);
    for (const portal of shut) {
      expect(portal.shutLine, `${portal.id} refuses without a reason`).toBeTruthy();
      expect((portal.shutLine ?? '').split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });

  it('costs real time on everything that opens', () => {
    for (const portal of PORTALS) {
      if (portal.to === null) continue;
      expect(portal.seconds, `${portal.id} is instant`).toBeGreaterThan(0.2);
      expect(portal.seconds, `${portal.id} makes the player wait too long`).toBeLessThan(4);
    }
  });

  it('makes the lift slower than the stair over the same climb', () => {
    const stair = PORTALS.find((p) => p.id === 'third-stair-down');
    const lift = PORTALS.find((p) => p.id === 'third-lift-ground');
    expect(stair?.seconds).toBeDefined();
    expect(lift?.seconds).toBeDefined();
    expect(lift?.seconds ?? 0).toBeGreaterThan(stair?.seconds ?? 0);
  });

  it('keeps every label short enough for a phone', () => {
    for (const portal of PORTALS) {
      expect(portal.label.split(/\s+/).length, `${portal.id}: ${portal.label}`).toBeLessThanOrEqual(
        4,
      );
    }
  });

  it('can get home from anywhere the player can stand', () => {
    // Every walkable place has at least one way out of it.
    for (const place of Object.keys(INTERIORS)) {
      /* An airport is left by a journey, which the map prices and confirms. */
      if (LEFT_BY_JOURNEY.includes(place)) continue;
      expect(portalsAt(place).length, `${place} is a dead end`).toBeGreaterThan(0);
    }
  });

  it('leads back the way it came, so a crossing is never one-way', () => {
    for (const portal of PORTALS) {
      if (portal.to === null) continue;
      expect(counterpartOf(portal), `${portal.id} has no way back`).not.toBeNull();
    }
  });
});

describe('the lift’s own plate', () => {
  it('shows every floor the building has, not only the built ones', () => {
    // "Six floors, one slow lift, one loud stair" is what the place file
    // says Number 14 is. A plate with three buttons would make it three.
    expect(NUMBER_14_STOPS.length).toBe(6);
    expect(NUMBER_14_STOPS.map((stop) => stop.level)).toEqual([5, 4, 3, 2, 1, 0]);
  });

  it('says why, every floor it will not open', () => {
    const shut = NUMBER_14_STOPS.filter((stop) => stop.place === null);
    expect(shut.length).toBe(3);
    for (const stop of shut) {
      expect(stop.shutLine, `floor ${String(stop.level)} refuses without a reason`).toBeTruthy();
      expect((stop.shutLine ?? '').split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });

  it('only stops where the game can draw a landing', () => {
    for (const stop of NUMBER_14_STOPS) {
      if (stop.place === null) continue;
      expect(interiorAt(stop.place), `${stop.name} has no interior`).not.toBeNull();
    }
  });

  it('has a lift portal for every pair of floors it stops at', () => {
    const served = NUMBER_14_STOPS.filter((stop) => stop.place !== null);
    for (const from of served) {
      for (const to of served) {
        if (from === to) continue;
        const ride = PORTALS.find(
          (portal) =>
            portal.kind === 'lift' && portal.from === from.place && portal.to === to.place,
        );
        expect(ride, `no lift from ${from.name} to ${to.name}`).toBeDefined();
      }
    }
  });

  it('knows which floor it is standing on, and which it is not', () => {
    for (const stop of NUMBER_14_STOPS) {
      if (stop.place === null) continue;
      expect(stopAt(stop.place)).toBe(stop);
      expect(liftServes(stop.place)).toBe(true);
    }
    expect(liftServes('mainland/riverside/market-row')).toBe(false);
    expect(stopAt('nowhere')).toBeNull();
  });

  it('keeps a button short enough to be a button', () => {
    for (const stop of NUMBER_14_STOPS) {
      expect(stop.plate.length).toBeLessThanOrEqual(2);
      expect(stop.name.split(/\s+/).length).toBeLessThanOrEqual(3);
    }
  });
});

describe('the indicator over the lift doors', () => {
  it('reads the right floor on every landing that has a lift', () => {
    for (const [place, interior] of Object.entries(INTERIORS)) {
      for (const object of interior.objects) {
        if (object.kind !== 'lift') continue;
        const plate = LIFT_INDICATORS[object.id];
        expect(plate, `${object.id} has no indicator`).toBeDefined();
        expect(plate).toBe(stopAt(place)?.plate);
      }
    }
  });

  it('names no lift the building does not have', () => {
    const lifts = new Set(
      Object.values(INTERIORS).flatMap((interior) =>
        interior.objects.filter((object) => object.kind === 'lift').map((object) => object.id),
      ),
    );
    for (const id of Object.keys(LIFT_INDICATORS)) {
      expect(lifts.has(id), `${id} is an indicator on no lift`).toBe(true);
    }
  });
});
