/**
 * The pause map cannot grow a hole.
 *
 * Every way is either bound to a route this shell really has, or named in
 * `WAY_NOT_YET` and left out of the drawing. There is no third state, which
 * is the whole point: a tile with nothing behind it reads as the finished
 * thing and teaches a player that the game's doors are fake.
 */

import { describe, expect, it } from 'vitest';
import { WAYS } from '@roomate/content';
import { isRoute } from '../../state/router.ts';
import { WAY_NOT_YET, WAY_TARGETS, isWired, targetFor, wiredWays } from './wayBindings.ts';

const ways = WAYS.flatMap((group) => group.ways);

describe('every way on the map', () => {
  for (const way of ways) {
    it(`${way.id}: is bound to a route or admitted as not yet`, () => {
      const bound = way.id in WAY_TARGETS;
      const waiting = way.id in WAY_NOT_YET;
      expect(bound || waiting, `${way.id} is neither bound nor waiting`).toBe(true);
    });
  }

  it('binds nothing that is not on the map', () => {
    const known = new Set(ways.map((way) => way.id));
    for (const id of Object.keys(WAY_TARGETS)) expect(known.has(id), id).toBe(true);
    for (const id of Object.keys(WAY_NOT_YET)) expect(known.has(id), id).toBe(true);
  });

  it('names only routes the shell has', () => {
    for (const route of Object.values(WAY_TARGETS)) expect(isRoute(route)).toBe(true);
  });

  it('sends no two ways to the same screen', () => {
    const routes = Object.values(WAY_TARGETS);
    expect(new Set(routes).size).toBe(routes.length);
  });
});

describe('what pause draws', () => {
  it('draws only ways that go somewhere', () => {
    for (const group of wiredWays()) {
      for (const way of group.ways) {
        expect(isWired(way)).toBe(true);
        expect(targetFor(way.id)).toBeDefined();
      }
    }
  });

  it('leaves out a way that is waiting on a screen', () => {
    for (const id of Object.keys(WAY_NOT_YET)) {
      const drawn = wiredWays().flatMap((group) => group.ways);
      expect(drawn.some((way) => way.id === id)).toBe(false);
    }
  });

  it('opens the two screens that were walled in', () => {
    expect(targetFor('larder')).toBe('larder');
    expect(targetFor('life')).toBe('life');
  });
});
