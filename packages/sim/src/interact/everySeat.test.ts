/**
 * Whatever sits or lies him down has something drawn under him.
 *
 * The founder, 23 December, with a picture of a flatmate sat on the boards
 * beside the coffee table: "no one should sit on the ground". This asks it of
 * every verb the game offers, on every object of every place, not only the
 * objects that list verbs of their own: the older test did that, named five
 * kinds as "still without", and 212 sitting jobs with no seat went by it.
 */

import { describe, expect, it } from 'vitest';
import {
  INTERIORS,
  KIND_POINTS,
  REST,
  isPublicPlace,
  type InteractionDef,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { NO_RESERVATIONS, reserveSeat, type Reservations } from '../ai/reservations.js';
import { restAnchorsFor, restCapacity, restFrameFor, restPoseFor } from './rest.js';
import { interactionsOf, poseOf, seatingFor } from './seating.js';
import { findInteraction } from './catalogue.js';
import { roomThings, seatFrameIn } from './roomThings.js';
import { buildObstacles } from '../world/obstacles.js';

interface Job {
  readonly name: string;
  readonly place: InteriorDef;
  readonly object: InteriorObjectDef;
  readonly def: InteractionDef;
}

const JOBS: readonly Job[] = Object.entries(INTERIORS).flatMap(([id, place]) =>
  place.objects.flatMap((object) =>
    interactionsOf(object)
      .filter(({ anim }) => restPoseFor(anim) !== undefined)
      .map((def) => ({ name: `${id}/${object.id} ${def.id}`, place, object, def })),
  ),
);

const seated = ({ place, object, def }: Job, taken: Reservations = NO_RESERVATIONS) =>
  seatingFor(place, object, def, taken, 'him');

/** Everything in a room that can be sat on, with somebody on every place of it. */
function fullHouse(place: InteriorDef): Reservations {
  let all = NO_RESERVATIONS;
  for (const object of place.objects) {
    const capacity = restCapacity(object, 'sit');
    restAnchorsFor(object, 'sit').forEach((_, seat) => {
      all = reserveSeat(all, object.id, seat, `${object.id}-${String(seat)}`, capacity);
    });
  }
  return all;
}

describe('every sitting and lying job the game offers', () => {
  it('is looked for in every place there is', () => {
    expect(JOBS.length).toBeGreaterThan(200);
  });

  it('has a seat or a bed under it, in the same room, or is done standing', () => {
    const wrong: string[] = [];
    for (const job of JOBS) {
      const how = seated(job);
      if (how === null) {
        wrong.push(`${job.name}: offered, and cannot be done`);
        continue;
      }
      if (how.on === null) {
        if (restPoseFor(how.anim) !== undefined) wrong.push(`${job.name}: sits on nothing`);
        continue;
      }
      const under = job.place.objects.find(({ id }) => id === how.on?.objectId);
      const frame = under && restFrameFor(under, how.anim, how.on.seat);
      if (under === undefined || frame === undefined) wrong.push(`${job.name}: no such seat`);
      else if (under.room !== job.object.room) wrong.push(`${job.name}: seat in another room`);
    }
    expect(wrong).toEqual([]);
  });

  it('stands him up when every seat is taken, and never sits him on somebody', () => {
    const wrong: string[] = [];
    for (const job of JOBS) {
      const how = seated(job, fullHouse(job.place));
      if (how !== null && how.on !== null) {
        const under = job.place.objects.find(({ id }) => id === how.on?.objectId);
        /* A bed is not a seat, so nobody in the full house is in it. */
        if (under?.kind !== 'bed') wrong.push(job.name);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('finds a seat in its own room for every table and desk', () => {
    const without = JOBS.filter(
      (job) => ['table', 'desk'].includes(job.object.kind) && seated(job)?.on === null,
    ).map(({ object }) => object.id);
    expect([...new Set(without)]).toEqual([]);
  });

  it('sits him at the table he works at, facing it', () => {
    for (const id of ['table', 'desk-a', 'desk-b', 'desk-study', 'desk-c', 'laptop-table']) {
      const job = JOBS.find(({ object, place }) => object.id === id && place.name.includes('3B'));
      const on = job && seated(job)?.on;
      expect(on, id).toBeTruthy();
      if (!job || !on) continue;
      const pose = poseOf(job.place, {
        targetObjectId: id,
        verb: job.def.verb,
        seatOn: on.objectId,
        seat: on.seat,
      });
      expect(pose?.frame?.table, id).toBeDefined();
    }
  });

  it('watches a television from a seat that faces it, and from the sofa where there is one', () => {
    const sets = JOBS.filter(({ object, def }) => object.kind === 'tv' && def.verb === 'watch');
    expect(sets.length).toBeGreaterThan(5);
    for (const { name, place, object, def } of sets) {
      const on = seatingFor(place, object, def, NO_RESERVATIONS, 'him')?.on;
      const under = place.objects.find(({ id }) => id === on?.objectId);
      const frame = under && on ? restFrameFor(under, 'sit', on.seat) : undefined;
      if (frame === undefined) continue;
      const towards = Math.atan2(object.x - frame.head.x, object.z - frame.head.z);
      expect(Math.cos(towards - frame.facing), name).toBeGreaterThan(0.49);
    }
    const homes = sets.filter(
      ({ place, object }) =>
        !place.name.includes('lobby') &&
        place.objects.some(({ kind, room }) => kind === 'sofa' && room === object.room),
    );
    for (const { name, place, object, def } of homes) {
      const on = seatingFor(place, object, def, NO_RESERVATIONS, 'him')?.on;
      expect(place.objects.find(({ id }) => id === on?.objectId)?.kind, name).toBe('sofa');
    }
  });

  it('offers a lie-down only on what a body fits along, and never on the floor', () => {
    const lying = JOBS.filter(({ def }) => def.anim === 'lie');
    expect(new Set(lying.map(({ object }) => object.kind))).toEqual(new Set(['sofa', 'bed']));
    expect(lying.some(({ object }) => object.id === 'sofa-terrace')).toBe(false);
  });

  it('never gives a pose without its frame, whatever it is asked', () => {
    for (const { name, place, object, def } of JOBS) {
      const lost = { targetObjectId: object.id, verb: def.verb, seat: 0 };
      for (const seatOn of [null, 'gone', object.id]) {
        const pose = poseOf(place, { ...lost, seatOn });
        if (pose === null) throw new Error(`${name}: no pose`);
        if (restPoseFor(pose.anim) !== undefined) expect(pose.frame, name).not.toBeNull();
      }
    }
    expect(findInteraction('rug', 'nap')).toBeUndefined();
    expect(findInteraction('coffee-table', 'sit')).toBeUndefined();
  });

  it('has one answer: the key in a public room seats him where everybody else is seated', () => {
    let seats = 0;
    for (const [id, place] of Object.entries(INTERIORS)) {
      if (!isPublicPlace(id)) continue;
      for (const { does, object, seat } of roomThings(place, buildObstacles(place))) {
        if (does !== 'sit') continue;
        seats += 1;
        const name = `${id}/${object.id} ${String(seat)}`;
        const frame = seatFrameIn(place, object.id, seat);
        expect(frame?.on, name).toBe(object.id);
        const same = restAnchorsFor(object, 'sit').some(
          (anchor) =>
            Math.hypot(anchor.x - (frame?.head.x ?? 99), anchor.z - (frame?.head.z ?? 99)) < 0.06 &&
            Math.abs(anchor.surfaceY - REST.sitSink - (frame?.origin.y ?? 99)) < 0.03,
        );
        expect(same, name).toBe(true);
      }
    }
    expect(seats).toBeGreaterThan(50);
  });

  it('sits him on every toilet, at the height the one table of seats says', () => {
    const toilets = Object.entries(INTERIORS).flatMap(([place, { objects }]) =>
      objects.filter(({ kind }) => kind === 'toilet').map((object) => ({ place, object })),
    );
    const seat = KIND_POINTS.toilet?.find(({ use }) => use === 'seat');
    expect(toilets.length).toBeGreaterThan(4);
    for (const { place, object } of toilets) {
      const frame = restFrameFor(object, 'sit', 0);
      const name = `${place}/${object.id}`;
      expect(frame, name).toBeDefined();
      if (frame === undefined) continue;
      /* On it, not beside it, and facing the way it does. */
      const off = Math.hypot(frame.head.x - object.x, frame.head.z - object.z);
      expect(off, name).toBeLessThan(object.depth / 2);
      expect(Math.cos(frame.facing - (object.rotation * Math.PI) / 180), name).toBeCloseTo(1, 6);
      expect(frame.origin.y, name).toBeCloseTo((seat?.surfaceY ?? 0) - 0.2, 6);
    }
  });
});
