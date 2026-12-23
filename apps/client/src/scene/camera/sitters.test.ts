import { afterEach, describe, expect, it } from 'vitest';
import { CAMERA_FOREGROUND, INTERIORS, KEYTURN_SHOWROOM, isGoodsKind } from '@roomate/content';
import { placeVisitors } from '../../world/people/crowdPlan.ts';
import { modelInRoom } from '../props/drawnAs.ts';
import { BUILDERS } from '../props/registry.ts';
import { stepForegroundFade, watchForeground, type Standing } from './foregroundFade.ts';
import { satOn, watchSitter } from './sitters.ts';
import { standingOf } from './standing.ts';

const undo: (() => void)[] = [];
afterEach(() => {
  for (const stop of undo.splice(0)) stop();
});

type Spot = { readonly x: number; readonly z: number };

/** How solid a seat ends up with the lens just over it and the player past it. */
function shownUnderTheLens(seat: Parameters<typeof standingOf>[0], sitter: Spot | null): number {
  let shown = 1;
  const stops = [watchForeground(standingOf(seat), (opacity) => (shown = opacity))];
  if (sitter !== null) stops.push(watchSitter({ current: { ...sitter, rest: {} } }));
  const eye = [seat.x + 0.8, 1.5, seat.z + 1.2] as const;
  const focus = [seat.x + 0.8, 0, seat.z - 2] as const;
  for (let frame = 0; frame < 90; frame += 1) stepForegroundFade(eye, focus, 1, 1 / 30);
  /* Letting go of a piece shows it again, so this is read first. */
  const ended = shown;
  for (const stop of stops) stop();
  return ended;
}

describe('a seat somebody is on', () => {
  it('stays under the customer at the car dealer’s desk, and goes from the lens when he is up', () => {
    const { interior, crowd } = KEYTURN_SHOWROOM;
    const sat = placeVisitors(crowd).find(({ visitor }) => visitor.id.endsWith('-signing'));
    if (sat?.kind !== 'seat') throw new Error('nobody is signing at the desk');
    const chair = interior.objects.find(({ id }) => id === sat.objectId);
    if (chair === undefined) throw new Error('the desk has no chair');
    expect(shownUnderTheLens(chair, null)).toBeLessThan(0.02);
    expect(shownUnderTheLens(chair, sat.anchor)).toBe(1);
  });

  it('lets the player show through it when it stands over him', () => {
    const sofa = {
      id: 's',
      kind: 'sofa',
      x: 0,
      z: 0.9,
      width: 2,
      depth: 0.9,
      height: 0.8,
    } as const;
    const seen: number[] = [];
    undo.push(watchForeground(standingOf({ ...sofa, rotation: 0 }), (o) => seen.push(o)));
    undo.push(watchSitter({ current: { x: 0.5, z: 0.9, rest: {} } }));
    for (let i = 0; i < 90; i += 1) stepForegroundFade([0, 2.5, 3.7], [0, 0, 0], 1, 1 / 30);
    expect(seen.at(-1)).toBeCloseTo(CAMERA_FOREGROUND.inUse, 2);
  });

  it('is nobody’s once he stands up or walks off', () => {
    const chair: Standing = {
      ...{ x: 1, z: 1, halfWidth: 0.25, halfDepth: 0.25, turn: Math.PI / 2 },
      ...{ base: 0, top: 0.6, hung: false },
    };
    const current: { x: number; z: number; rest: object | null } = { x: 1, z: 1, rest: {} };
    undo.push(watchSitter({ current }));
    expect(satOn(chair)).toBe(true);
    current.x = 2;
    expect(satOn(chair)).toBe(false);
    current.x = 1;
    current.rest = null;
    expect(satOn(chair)).toBe(false);
  });
});

describe('every seat in every interior', () => {
  const seats = Object.entries(INTERIORS).flatMap(([place, { objects, rooms }]) => {
    const drawn = new Set(rooms.map(({ id }) => id));
    return objects.flatMap((object) =>
      (object.restAt ?? []).map((anchor) => ({
        place,
        object,
        anchor,
        inRoom: drawn.has(object.room),
      })),
    );
  });

  it('is drawn: a model, or parts of its own, in a room that is shown', () => {
    expect(seats.length).toBeGreaterThan(200);
    const bare = seats.filter(({ object, inRoom }) => {
      if (!inRoom || isGoodsKind(object.kind)) return true;
      const built = BUILDERS[object.kind](object);
      return modelInRoom(object, built) === undefined && built.length === 0;
    });
    expect(bare.map(({ place, object }) => `${place} ${object.id}`)).toEqual([]);
  });

  it('stays under whoever is sent to it', () => {
    const lost = seats.filter(({ object, anchor }) => {
      const stop = watchSitter({ current: { x: anchor.x, z: anchor.z, rest: {} } });
      const held = satOn(standingOf(object));
      stop();
      return !held;
    });
    expect(lost.map(({ place, object }) => `${place} ${object.id}`)).toEqual([]);
  });
});
