import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { buyable } from '../buyables.js';
import { recipe } from '../larder/recipes.js';
import { FLATMATES } from '../roommates.js';
import {
  COMEDY_BITS,
  CULPRIT_CHOICES,
  REACTIONS,
  VICTIM_CHOICES,
  WAVE_1,
  type BitBeat,
  type BitDef,
  type RippleDef,
  type SpotDef,
} from './index.js';

function beatsOf(def: BitDef): readonly BitBeat[] {
  return [
    ...def.setup,
    ...def.choices.flatMap((c) => [...c.landed.beats, ...(c.flopped?.beats ?? [])]),
    ...def.callbacks.flatMap((c) => c.beats),
  ];
}

function ripplesOf(def: BitDef): readonly RippleDef[] {
  return def.choices.flatMap((c) => [c.landed.ripple, ...(c.flopped ? [c.flopped.ripple] : [])]);
}

const reactionBeats: readonly BitBeat[] = Object.values(REACTIONS).flatMap((table) =>
  Object.values(table).flatMap((entry) => [
    ...entry.base.beats,
    ...Object.values(entry.byChoice ?? {}).flatMap((r) => r.beats),
  ]),
);
const reactionRipples: readonly RippleDef[] = Object.values(REACTIONS).flatMap((table) =>
  Object.values(table).flatMap((entry) => [
    ...(entry.base.ripple ? [entry.base.ripple] : []),
    ...Object.values(entry.byChoice ?? {}).flatMap((r) => (r.ripple ? [r.ripple] : [])),
  ]),
);
const allBeats = [...COMEDY_BITS.flatMap(beatsOf), ...reactionBeats];
const allRipples = [...COMEDY_BITS.flatMap(ripplesOf), ...reactionRipples];

const lines: readonly string[] = [
  ...allBeats.flatMap((b) => (b.beat === 'say' ? b.lines : [])),
  ...COMEDY_BITS.flatMap((d) => [d.title, ...d.choices.map((c) => c.label)]),
  ...allRipples.flatMap((r) => (r.nickname ? [r.nickname.name] : [])),
];

const words = (line: string): number => line.trim().split(/\s+/).length;

describe('comedy content', () => {
  it('has the seventeen Wave 1 bits, each id once', () => {
    expect(WAVE_1).toHaveLength(17);
    const ids = COMEDY_BITS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every joke line short, plain and free of figures', () => {
    expect(lines.length).toBeGreaterThan(100);
    for (const line of lines) {
      expect(line, line).not.toMatch(/[0-9{}$\u00a3\u20ac\u00a5%]/u);
      expect(words(line), line).toBeLessThanOrEqual(12);
      expect(line.trim(), line).not.toBe('');
    }
  });

  it('gives the chooser a role the bit casts, and the five answers that fit it', () => {
    for (const def of COMEDY_BITS) {
      expect(
        def.roles.some((r) => r.role === def.chooser && r.optional !== true),
        def.id,
      ).toBe(true);
      const kinds = def.choices.map((c) => c.kind);
      const want = def.chooser === 'culprit' ? CULPRIT_CHOICES : VICTIM_CHOICES;
      expect([...kinds].sort(), def.id).toEqual([...want].sort());
      for (const choice of def.choices) {
        const rolled = choice.kind === 'excuse' || choice.kind === 'blame';
        expect(choice.flopped !== undefined, `${def.id} ${choice.kind}`).toBe(rolled);
      }
      expect(def.callbacks.length, def.id).toBeGreaterThan(0);
    }
  });

  it('names only roles the bit casts', () => {
    for (const def of COMEDY_BITS) {
      const cast = new Set<string>([...def.roles.map((r) => r.role), 'self']);
      const refs = beatsOf(def).flatMap((b): string[] => {
        const out: string[] = [];
        if ('who' in b) out.push(b.who);
        if (b.beat === 'chase') out.push(b.after);
        if (b.beat === 'catchCam') out.push(b.on);
        return out;
      });
      for (const ref of refs) expect(cast.has(ref), `${def.id} names ${ref}`).toBe(true);
      for (const callback of def.callbacks) expect(cast.has(callback.who), def.id).toBe(true);
    }
  });

  it('only buys from the real catalogue and only cooks real recipes', () => {
    for (const ripple of allRipples) {
      if (ripple.buy) expect(buyable(ripple.buy.buyableId), ripple.buy.buyableId).toBeDefined();
      if (ripple.cook) expect(recipe(ripple.cook.recipeId), ripple.cook.recipeId).toBeDefined();
    }
  });

  it('stages only on furniture and rooms Flat 3B really has', () => {
    const kinds = new Set<string>(FLAT_3B.objects.map((o) => o.kind));
    const objectIds = new Set<string>(FLAT_3B.objects.map((o) => o.id));
    const rooms = new Set<string>(FLAT_3B.rooms.map((r) => r.id));
    const check = (spot: SpotDef): void => {
      if (spot.kind === 'object') expect(kinds.has(spot.objectKind), spot.objectKind).toBe(true);
      if (spot.kind === 'objectId') expect(objectIds.has(spot.id), spot.id).toBe(true);
      if (spot.kind === 'room') expect(rooms.has(spot.room), spot.room).toBe(true);
    };
    for (const b of allBeats) {
      if (b.beat === 'move') check(b.to);
      if (b.beat === 'enter') check(b.from);
      if (b.beat === 'exit') check(b.to);
      if (b.beat === 'look') check(b.at);
      if (b.beat === 'gesture' && b.at) check(b.at);
      if (b.beat === 'fall' && b.onto) check(b.onto);
      if (b.beat === 'prop') check(b.at);
      if (b.beat === 'use') expect(kinds.has(b.objectKind), b.objectKind).toBe(true);
    }
  });

  it('gives each of the four flatmates a reaction to every Wave 1 moment', () => {
    expect(FLATMATES.map((m) => m.id)).toContain('bosslady');
    const moments = new Set(WAVE_1.map((b) => b.moment));
    for (const mate of FLATMATES) {
      const table = REACTIONS[mate.id];
      expect(table, mate.id).toBeDefined();
      for (const moment of moments) expect(table?.[moment], `${mate.id} ${moment}`).toBeDefined();
    }
  });
});
