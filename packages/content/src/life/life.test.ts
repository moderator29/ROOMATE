/**
 * The life data keeps its own promises.
 *
 * A Spell is a little graph — stages handing on to stages and to endings —
 * and a typo in one id is a chapter that stops dead halfway through with
 * nothing on screen. The type system cannot catch that, so this does, for
 * every chapter including the four that are not drawn yet.
 *
 * It also holds the house style to the line: twelve words or fewer, no
 * currency symbol, no emoji, and a roommate who can always do something.
 */

import { describe, expect, it } from 'vitest';
import { LIFE_COPY, tl } from './copy.js';
import { SPELLS, drawnSpells } from './spells.js';
import type { SpellDef } from './types.js';

function words(line: string): number {
  return line.trim().split(/\s+/).length;
}

/** Every player-facing line on a chapter, with where it came from. */
function linesOf(spell: SpellDef): readonly { readonly where: string; readonly line: string }[] {
  const out: { where: string; line: string }[] = [{ where: `${spell.id}.line`, line: spell.line }];
  out.push({ where: `${spell.id}.name`, line: spell.name });
  for (const stage of spell.stages) {
    out.push({ where: `${spell.id}/${stage.id}.name`, line: stage.name });
    out.push({ where: `${spell.id}/${stage.id}.line`, line: stage.line });
  }
  for (const action of spell.actions) {
    out.push({ where: `${spell.id}/${action.id}.label`, line: action.label });
    out.push({ where: `${spell.id}/${action.id}.line`, line: action.line });
    out.push({ where: `${spell.id}/${action.id}.outcome`, line: action.outcome });
  }
  for (const ending of spell.endings) {
    out.push({ where: `${spell.id}/${ending.id}.name`, line: ending.name });
    out.push({ where: `${spell.id}/${ending.id}.line`, line: ending.line });
  }
  out.push({ where: `${spell.id}.burden`, line: spell.burden.line });
  return out;
}

describe('every chapter is a graph that finishes', () => {
  for (const spell of SPELLS) {
    const stageIds = new Set(spell.stages.map((stage) => stage.id));
    const endingIds = new Set(spell.endings.map((ending) => ending.id));
    const reachable = (id: string | undefined): boolean =>
      id === undefined || stageIds.has(id) || endingIds.has(id);

    it(`${spell.id}: opens on a stage it has`, () => {
      expect(stageIds.has(spell.onset.stageId)).toBe(true);
    });

    it(`${spell.id}: every stage hands on somewhere real`, () => {
      for (const stage of spell.stages) {
        expect(reachable(stage.ifHelped), `${stage.id}.ifHelped`).toBe(true);
        expect(reachable(stage.ifIgnored), `${stage.id}.ifIgnored`).toBe(true);
        expect(reachable(stage.then), `${stage.id}.then`).toBe(true);
        expect(reachable(stage.ending), `${stage.id}.ending`).toBe(true);
        const onwards =
          stage.ifHelped ?? stage.ifIgnored ?? stage.then ?? stage.ending ?? undefined;
        expect(onwards, `${stage.id} is a dead end`).toBeDefined();
        expect(stage.days).toBeGreaterThan(0);
      }
    });

    it(`${spell.id}: every action points at a stage it has`, () => {
      for (const action of spell.actions) {
        for (const stage of action.stages) {
          expect(stageIds.has(stage), `${action.id} wants stage ${stage}`).toBe(true);
        }
        expect(reachable(action.jump), `${action.id}.jump`).toBe(true);
      }
    });

    it(`${spell.id}: every ending can be reached`, () => {
      const named = new Set<string>();
      for (const stage of spell.stages) {
        for (const id of [stage.ifHelped, stage.ifIgnored, stage.then, stage.ending]) {
          if (id !== undefined) named.add(id);
        }
      }
      for (const action of spell.actions) {
        if (action.jump !== undefined) named.add(action.jump);
      }
      for (const ending of spell.endings) {
        expect(named.has(ending.id), `nothing leads to ${ending.id}`).toBe(true);
      }
    });

    it(`${spell.id}: a roommate can always do something about it`, () => {
      expect(spell.actions.some((action) => action.by === 'other')).toBe(true);
    });
  }
});

describe('the house style holds', () => {
  const all = [
    ...SPELLS.flatMap(linesOf),
    ...Object.entries(LIFE_COPY).map(([where, line]) => ({ where, line })),
  ];

  it('keeps every line to twelve words or fewer', () => {
    const long = all.filter((entry) => words(entry.line) > 12);
    expect(long.map((entry) => `${entry.where}: ${entry.line}`)).toEqual([]);
  });

  it('never writes a currency symbol or an emoji', () => {
    // Written as escapes, not as the glyphs: `packages/world`'s own guard
    // forbids a currency symbol anywhere in content, this file included.
    const symbols = /[\u00a3\u20ac\u00a5\u20a6\u20b9\u0024]|\p{Extended_Pictographic}/u;
    const bad = all.filter((entry) => symbols.test(entry.line));
    expect(bad.map((entry) => entry.where)).toEqual([]);
  });

  it('fills a placeholder and leaves an unknown one alone', () => {
    expect(tl('life.spell.day', { day: 3 })).toBe('Day 3 of this');
    expect(tl('life.stage.turns')).toContain('{hours}');
  });
});

describe('nothing is offered that is not finished', () => {
  it('draws two chapters and lays in four', () => {
    expect(drawnSpells()).toHaveLength(2);
    expect(SPELLS.filter((spell) => !spell.drawn)).toHaveLength(4);
  });

  it('gives every drawn chapter a place to happen', () => {
    for (const spell of drawnSpells()) expect(spell.placeKey).toBeTruthy();
  });
});
