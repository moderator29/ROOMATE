/**
 * No door without somebody to open it.
 *
 * A door opens when the scene behind it says it is ready, and only then. The
 * coast had a door and nobody to say so, and he stood in front of it for ever
 * (22 December). Here every way of being put somewhere is walked, from the
 * world's own data, and the scenes are read out of the game itself: a new
 * area, a new trip or a new scene is in these lists the day it is added.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERIORS, PORTALS, ROUTES } from '@roomate/content';
import type { Ticket } from '@roomate/sim';
import { targetFor } from '../map/travelWorld.ts';
import { TRIP_BEAT_SECONDS, useTrip } from '../state/trip.ts';
import { WORLD } from '../world/place/arrive.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { sceneFor } from './sceneFor.ts';

const FLAT_GAME = resolve(import.meta.dirname, 'FlatGame.tsx');

describe('every way of being put somewhere', () => {
  it('has a scene for every door in the world', () => {
    const behind = PORTALS.flatMap(({ from, to }) => (to === null ? [from] : [from, to]));
    expect(behind.length).toBeGreaterThan(20);
    expect([...new Set(behind)].filter((place) => sceneFor(place) === null)).toEqual([]);
  });

  it('has a scene wherever a journey on the map ends', () => {
    const ends = [...WORLD.nodes.keys(), ...Object.keys(INTERIORS)].flatMap((to) => {
      const target = targetFor(to);
      return target === null ? [] : [target.place];
    });
    expect(ends.length).toBeGreaterThan(20);
    expect([...new Set(ends)].filter((place) => sceneFor(place) === null)).toEqual([]);
  });

  describe('by air', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('has a scene wherever a flight puts him down, there and back', () => {
      for (const route of ROUTES) {
        useTrip.setState({ away: null, beat: null, flown: null });
        const boarded = { flightId: `${route.id}-d1-0`, code: route.id, boarded: true };
        useTrip.getState().onLanded(boarded as Ticket);
        for (const next of [() => undefined, useTrip.getState().flyHome]) {
          next();
          vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
          const { place } = usePlace.getState();
          expect(sceneFor(place), `${route.id} lands at ${place}`).not.toBeNull();
          /* Drawn as the coast, and only then: the two must never disagree. */
          expect(useTrip.getState().away !== null, place).toBe(sceneFor(place) === 'coast');
        }
      }
    });
  });
});

/** One scene the game may draw: what it is drawn for, and its JSX. */
interface Drawn {
  readonly when: string;
  readonly jsx: ts.Expression;
}

const parsed = (path: string): ts.SourceFile =>
  ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

function find<T extends ts.Node>(under: ts.Node, is: (node: ts.Node) => node is T): T[] {
  const found: T[] = [];
  const look = (node: ts.Node): void => {
    if (is(node)) found.push(node);
    ts.forEachChild(node, look);
  };
  look(under);
  return found;
}

const opening = (node: ts.Node): node is ts.JsxOpeningElement | ts.JsxSelfClosingElement =>
  ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node);

const tags = (under: ts.Node): string[] => find(under, opening).map((n) => n.tagName.getText());

/** Every branch of the game's own choice of scene: the first thing in its play screen. */
function scenes(game: ts.SourceFile): Drawn[] {
  const screen = find(game, ts.isJsxElement).find((element) =>
    element.openingElement.attributes.getText().includes('data-testid="play-screen"'),
  );
  const choice = screen?.children.filter(ts.isJsxExpression)[0]?.expression;
  if (choice === undefined) throw new Error('the game has no choice of scene');
  const all: Drawn[] = [];
  let left = choice;
  while (ts.isConditionalExpression(left)) {
    all.push({ when: left.condition.getText(), jsx: left.whenTrue });
    left = left.whenFalse;
  }
  return [...all, { when: 'anywhere else', jsx: left }];
}

/** The file a component of the game comes from, however it is fetched. */
function fileOf(name: string, game: ts.SourceFile): string | null {
  const from = game.text.match(
    new RegExp(
      `(?:const ${name} = [^;]*?import\\(|import \\{[^}]*\\b${name}\\b[^}]*\\} from )'([^']+)'`,
    ),
  )?.[1];
  if (from === undefined) return null;
  const path = resolve(dirname(game.fileName), from);
  if (!existsSync(path)) return null;
  /* `places.tsx` only fetches it: `(await green()).GreenPlay`, and `green` says from where. */
  const via = readFileSync(path, 'utf8');
  const loader = via.match(new RegExp(`const ${name} = fetched\\([^;]*?await (\\w+)\\(`))?.[1];
  if (loader === undefined) return path;
  const behind = via.match(new RegExp(`\\b${loader} = [^;]*?import\\('([^']+)'`))?.[1];
  if (behind === undefined) return null;
  const real = resolve(dirname(path), behind);
  return existsSync(real) ? real : null;
}

/** Whether somebody in this scene says it is ready: given to it by the game, or its own. */
function saysReady({ jsx }: Drawn, game: ts.SourceFile): boolean {
  const names = tags(jsx);
  if (names.includes('WorldWarmUp')) return true;
  return names.some((name) => {
    const path = fileOf(name, game);
    if (path === null) return false;
    const inside = tags(parsed(path));
    return inside.includes('Canvas') && inside.includes('WorldWarmUp');
  });
}

describe('every scene of the game', () => {
  const game = parsed(FLAT_GAME);
  const all = scenes(game);

  it('is read out of the game', () => {
    expect(all.flatMap(({ jsx }) => tags(jsx))).toEqual(
      expect.arrayContaining(['TrainRide', 'CabinRide', 'CoastPlay', 'StreetScene', 'HouseScene']),
    );
  });

  it.each(all)('says when it is ready: $when', (scene) => {
    expect(saysReady(scene, game)).toBe(true);
  });
});
