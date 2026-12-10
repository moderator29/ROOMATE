/**
 * The neighbours, and the stack they live in.
 *
 * What is asserted here is that the building cannot contradict itself: every
 * neighbour has a door on a landing that exists, every door that is drawn is
 * addressed by a portal, and the block view's stack is the lift's own plate
 * rather than a second list that can drift from it.
 */

import { describe, expect, it } from 'vitest';
import type { InteriorDef } from '../apartment/types.js';
import { HOME_FLOOR, HOME_UNIT, NEIGHBOUR_3C, SEED_PLACES, TOP_FLOOR } from '../city/places.js';
import { NUMBER_14_BLOCK, BLOCK_VIEW, levelOf } from './block.js';
import { NUMBER_14_STOPS } from './lift.js';
import {
  DOOR_PLATES,
  NEIGHBOURS,
  isHomeAt,
  knockLine,
  neighbourAt,
  neighbourAtDoor,
  neighboursOn,
} from './neighbours.js';
import { NUMBER_14_THIRD, NUMBER_14_FIFTH } from './number-14.js';
import { PORTALS } from './index.js';

describe('the neighbours', () => {
  it('each has a door drawn on the landing they live on', () => {
    const landings: Readonly<Record<string, InteriorDef>> = {
      [HOME_FLOOR]: NUMBER_14_THIRD,
      [TOP_FLOOR]: NUMBER_14_FIFTH,
    };
    for (const neighbour of NEIGHBOURS) {
      const landing = landings[neighbour.floor];
      expect(landing, `${neighbour.plate} has a landing`).toBeDefined();
      const door = landing?.objects.find(
        (object) => object.kind === 'door' && DOOR_PLATES[object.id] === neighbour.plate,
      );
      expect(door, `${neighbour.plate} has a door`).toBeDefined();
    }
  });

  it('each door is addressed by a portal that says what it is', () => {
    for (const [objectId, place] of Object.entries({
      'door-3a': 'Flat 3A',
      'door-3c': 'Flat 3C',
      'door-5c': 'Flat 5C',
    })) {
      const portal = PORTALS.find((candidate) => candidate.objectId === objectId);
      expect(portal?.label, objectId).toBe(place);
      expect(portal?.shutLine ?? '', objectId).not.toBe('');
    }
  });

  it('each has a place of its own on the map', () => {
    for (const neighbour of NEIGHBOURS) {
      const place = SEED_PLACES.find((candidate) => candidate.id === neighbour.place);
      expect(place?.status, neighbour.plate).toBe('closed');
    }
  });

  it('is in or out by the hour, and says something either way', () => {
    const nurse = neighbourAt(NEIGHBOUR_3C);
    expect(nurse).not.toBeNull();
    if (nurse === null) return;
    // On a shift at three in the morning, home and awake in the afternoon.
    expect(isHomeAt(nurse, 3)).toBe(false);
    expect(isHomeAt(nurse, 15)).toBe(true);
    expect(knockLine(nurse, 15)).toBe(nurse.knock);
    expect(knockLine(nurse, 3)).toBe(nurse.away);
    // The clock wraps rather than falling off either end of the day.
    expect(isHomeAt(nurse, 27)).toBe(isHomeAt(nurse, 3));
  });

  it('answers the door on your own floor, and only there', () => {
    const third = neighboursOn(HOME_FLOOR);
    expect(third.map((n) => n.plate)).toEqual(['3A', '3C']);
    expect(third.filter((n) => n.answers).map((n) => n.plate)).toEqual(['3C']);
  });

  it('finds a neighbour from the door the player tapped', () => {
    expect(neighbourAtDoor('door-3c')?.plate).toBe('3C');
    expect(neighbourAtDoor('door-front')).toBeNull();
  });

  it('keeps every line short enough for a phone', () => {
    for (const neighbour of NEIGHBOURS) {
      for (const line of [neighbour.line, neighbour.knock, neighbour.away]) {
        expect(line.split(' ').length, line).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe('the block', () => {
  it('is the lift plate, floor for floor', () => {
    expect(NUMBER_14_BLOCK.map((level) => level.level)).toEqual(
      NUMBER_14_STOPS.map((stop) => stop.level),
    );
    for (const level of NUMBER_14_BLOCK) {
      const stop = NUMBER_14_STOPS.find((candidate) => candidate.level === level.level);
      expect(level.landing).toBe(stop?.place ?? null);
      expect(level.shutLine).toBe(stop?.shutLine);
    }
  });

  it('puts your flat and both of your neighbours on the third floor', () => {
    const third = NUMBER_14_BLOCK.find((level) => level.level === 3);
    expect(third?.units.map((unit) => unit.plate)).toEqual(['3A', '3B', '3C']);
    expect(third?.units.filter((unit) => unit.yours).map((unit) => unit.place)).toEqual([
      HOME_UNIT,
    ]);
  });

  it('draws no homes on a floor nobody can reach', () => {
    for (const level of NUMBER_14_BLOCK) {
      if (level.landing === null) expect(level.units).toEqual([]);
    }
  });

  it('knows which floor a place is on', () => {
    expect(levelOf(HOME_UNIT)).toBe(3);
    expect(levelOf(TOP_FLOOR)).toBe(5);
    expect(levelOf('nowhere')).toBeNull();
  });

  it('is scaled to something a phone can read', () => {
    expect(BLOCK_VIEW.storey).toBeGreaterThan(BLOCK_VIEW.wall);
    expect(BLOCK_VIEW.core).toBeLessThan(BLOCK_VIEW.width);
  });
});
