import { describe, expect, it } from 'vitest';
import { SEED_PLACES } from '../city/places.js';
import { venueById, venueStock } from '../city/venues.js';
import { foodFor } from '../larder/food.js';
import { PURSE } from '../economy.js';
import { BREAKFAST_FOOD, CHAPTERS, CHAPTER_ONE } from './chapterOne.js';
import { speakerName, STORY_COPY } from './index.js';
import type { SceneLine } from './types.js';

const EMOJI = /\p{Extended_Pictographic}/u;
const PLACES = new Set(SEED_PLACES.map((place) => place.id));
const MISSIONS = CHAPTERS.flatMap((chapter) => chapter.missions);

function linesOf(): readonly SceneLine[] {
  return MISSIONS.flatMap((mission) => [
    ...mission.opening,
    ...mission.objectives.flatMap((one): SceneLine[] =>
      one.kind === 'buy' && one.said !== undefined
        ? [{ speaker: 'keeper-mirek', line: one.said }]
        : [],
    ),
    ...mission.closing,
    ...(mission.decisions ?? []).flatMap((decision) => [
      decision.prompt,
      ...decision.options.flatMap((option) => option.reply),
    ]),
  ]);
}

describe('the story is written to fit the screen', () => {
  it('keeps every spoken line to twelve words, with no emoji', () => {
    for (const { line } of linesOf()) {
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
      expect(EMOJI.test(line), line).toBe(false);
      expect(line.toLowerCase(), line).not.toContain('coming soon');
    }
  });

  it('keeps titles, contexts and objective labels short', () => {
    for (const mission of MISSIONS) {
      expect(mission.title.split(/\s+/).length, mission.title).toBeLessThanOrEqual(5);
      expect(mission.context.split(/\s+/).length, mission.context).toBeLessThanOrEqual(12);
      for (const objective of mission.objectives) {
        expect(objective.label.length, objective.label).toBeLessThanOrEqual(26);
      }
    }
    for (const line of Object.values(STORY_COPY)) {
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
    }
  });

  it('gives every speaker a name, and none to the player', () => {
    for (const { speaker } of linesOf()) {
      if (speaker === 'you') expect(speakerName(speaker)).toBeNull();
      else expect(speakerName(speaker)?.length ?? 0, speaker).toBeGreaterThan(0);
    }
  });
});

describe('every mission answers the directive', () => {
  it('has unique ids, an order, a place that exists and at least one objective', () => {
    const ids = MISSIONS.map((mission) => mission.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const mission of MISSIONS) {
      expect(PLACES.has(mission.place), `${mission.id} at ${mission.place}`).toBe(true);
      expect(mission.objectives.length, mission.id).toBeGreaterThan(0);
      /* One the flat begins itself is all in its scene: it says nothing of its own. */
      const said = mission.quiet === true ? [0, 0] : [1, 1];
      expect(Math.min(1, mission.opening.length), mission.id).toBe(said[0]);
      expect(Math.min(1, mission.closing.length), mission.id).toBe(said[1]);
      expect(Number.isInteger(mission.rewardMinor) && mission.rewardMinor >= 0).toBe(true);
    }
  });

  it('only sends the player to places that exist', () => {
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        if (objective.kind === 'arrive')
          expect(PLACES.has(objective.place), objective.id).toBe(true);
        if (objective.kind === 'buy') {
          expect(objective.count).toBeGreaterThan(0);
          for (const place of objective.places) expect(PLACES.has(place), place).toBe(true);
        }
      }
    }
  });

  it('writes every decision an objective asks for, with two real options', () => {
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        if (objective.kind !== 'choose') continue;
        const decision = mission.decisions?.find((one) => one.id === objective.decision);
        expect(decision, objective.decision).toBeDefined();
        expect(decision?.options.length ?? 0).toBeGreaterThanOrEqual(2);
        for (const option of decision?.options ?? []) {
          expect(option.reply.length, option.id).toBeGreaterThan(0);
          expect((option.then.flags ?? []).length, option.id).toBeGreaterThan(0);
          if (option.costMinor !== undefined) {
            expect(Number.isInteger(option.costMinor) && option.costMinor > 0).toBe(true);
          }
        }
        /* Never only paid options: a player short of coins can still go on. */
        expect(decision?.options.some((o) => (o.costMinor ?? 0) === 0)).toBe(true);
      }
    }
  });

  it('chains each mission to one that comes before it', () => {
    const offered = MISSIONS.filter((mission) => mission.quiet !== true);
    const order = offered.map((mission) => mission.id);
    for (const [index, mission] of offered.entries()) {
      const after = mission.trigger.after;
      if (index === 0) expect(after).toBeNull();
      else expect(order.indexOf(after ?? ''), mission.id).toBe(index - 1);
    }
  });

  it('makes chapter one breakfast, and then the five missions of the bible', () => {
    expect(CHAPTER_ONE.missions.map((mission) => mission.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CHAPTER_ONE.missions.map((mission) => mission.quiet ?? false)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('sells what it asks for at the shop it sends him to, for less than half his pocket', () => {
    const shop = venueById('corner-shop');
    if (shop === undefined) throw new Error('no corner shop');
    const shelf = venueStock(shop);
    for (const id of BREAKFAST_FOOD) {
      const item = shelf.find((one) => one.id === id);
      expect(item, id).toBeDefined();
      expect((item?.price ?? Infinity) * shop.priceMultiplier, id).toBeLessThan(PURSE.start / 2);
      expect(foodFor(id), id).toBeDefined();
    }
  });
});
