/**
 * The crowd's tuning, checked as a shape of a day rather than as numbers.
 *
 * These are the two claims the street's density rests on: that somebody has
 * a reason to be out of doors at every hour of the clock, and that the kinds
 * of person the city holds are a mix rather than one species, each of them
 * with a model built to be drawn as.
 * Both were untrue and unnoticed, which is what a tuning table without a
 * test is for.
 */

import { describe, expect, it } from 'vitest';
import {
  CITIZEN_ROLES,
  CROWD,
  CROWD_DENSITY_BY_HOUR,
  CROWD_KINDS,
  CROWD_MODEL_IDS,
  CROWD_MODEL_SPECIES,
  CROWD_LOOKS,
  KEEPER_WORKWEAR,
  WORKWEAR,
  type CitizenRole,
  type StopKind,
} from './crowd.js';

/** A stop indoors puts nobody on the pavement: `isOutdoorStop` in the sim. */
function isOutdoor(kind: StopKind): boolean {
  return kind !== 'home' && kind !== 'work';
}

/** The stop a role is at on a given hour: the last one due at or before it. */
function stopAtHour(role: CitizenRole, hour: number): StopKind {
  const sorted = [...role.stops].sort((a, b) => a.fromHour - b.fromHour);
  let current = sorted[sorted.length - 1];
  for (const stop of sorted) {
    if (stop.fromHour <= hour) current = stop;
  }
  if (current === undefined) throw new Error(`${role.id} has no stops`);
  return current.at;
}

describe('the hours of the day', () => {
  it('has somebody out of doors at every hour', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const out = CITIZEN_ROLES.filter((role) => isOutdoor(stopAtHour(role, hour)));
      expect(out.length, `nobody is outdoors at ${hour}:00`).toBeGreaterThan(0);
    }
  });

  it('never gates the night to nothing', () => {
    expect(CROWD_DENSITY_BY_HOUR).toHaveLength(24);
    for (const [hour, share] of CROWD_DENSITY_BY_HOUR.entries()) {
      // A share this low is a coin a night worker loses every time.
      expect(share, `hour ${hour} is gated to ${share}`).toBeGreaterThanOrEqual(0.05);
      expect(share).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the night quieter than the middle of the day', () => {
    const night = CROWD_DENSITY_BY_HOUR[3] ?? 1;
    const noon = CROWD_DENSITY_BY_HOUR[12] ?? 0;
    expect(night).toBeLessThan(noon / 4);
  });
});

describe('the kinds of person a street holds', () => {
  it('is not all raccoons', () => {
    const raccoonWeight = CROWD_KINDS.filter((kind) => kind.id === 'raccoon').reduce(
      (total, kind) => total + kind.weight,
      0,
    );
    const total = CROWD_KINDS.reduce((sum, kind) => sum + kind.weight, 0);
    expect(total).toBeGreaterThan(0);
    // The directive of 8 December: the raccoons are who you can be, not the
    // whole population. A street of nothing but the player's own species is
    // a cast rather than a city.
    expect(raccoonWeight / total).toBeLessThan(0.5);
  });

  it('keeps the city to the three bodies that have been built', () => {
    // A species is a set of real model files, not a head swapped on a
    // shared mesh: the boxes went out on 9 December. Three is what
    // `CROWD_MODEL_SPECIES` covers, and a fourth wants models first.
    const species = new Set(CROWD_KINDS.map((kind) => kind.species));
    expect(species.size).toBeLessThanOrEqual(3);
    for (const name of species) {
      const models = CROWD_MODEL_IDS.filter((id) => CROWD_MODEL_SPECIES[id] === name);
      expect(models.length, `${name} has no model to be drawn as`).toBeGreaterThan(0);
    }
  });

  it('holds the dog back until there is an upright one to build from', () => {
    /*
     * The founder asked for dogs on the street and `places.json` gives five
     * regulars to them — jobs done standing up. The sheet's dog is drawn on
     * four legs, and this pipeline rigs every character as a biped on the
     * Mixamo skeleton, so the one that was generated came back as a
     * quadruped folded upright. It is out of the roster, not cancelled.
     *
     * This test is the gate on its return: a dog comes back when it comes
     * back as a species with a model, not as a weight somebody re-added.
     * `docs/DECISIONS.md`, 11 December.
     */
    expect(CROWD_KINDS.some((kind) => kind.species === ('dog' as string))).toBe(false);
    expect(CROWD_MODEL_IDS.some((id) => (id as string) === 'dog')).toBe(false);
  });

  it('has human residents, and gives them skin rather than fur', () => {
    /*
     * `docs/DIRECTIVE.md` §1.1: "a street with only raccoons on it is
     * unfinished", and §10 names humans first among everyone else. The
     * two heaviest kinds in the list are the human-headed ones, so the
     * street is mostly people and the raccoons are the cast walking
     * through it.
     */
    const humans = CROWD_KINDS.filter((kind) => kind.species === 'townsfolk');
    expect(humans.length).toBeGreaterThan(0);
    const theirs = humans.reduce((sum, kind) => sum + kind.weight, 0);
    const all = CROWD_KINDS.reduce((sum, kind) => sum + kind.weight, 0);
    expect(theirs / all).toBeGreaterThan(0.4);
    /* A range of people, and no raccoon brown or grey among them. */
    expect(CROWD_LOOKS.skins.length).toBeGreaterThanOrEqual(5);
    for (const skin of CROWD_LOOKS.skins) {
      expect(skin).toMatch(/^#[0-9a-f]{6}$/);
      expect(CROWD_LOOKS.fur).not.toContain(skin);
    }
  });

  it('keeps the hair list as neutral as the skin list', () => {
    /*
     * A hair list is an easy place to describe one country's idea of a
     * crowd, so it is held to the same rule as the skins: a spread of
     * tones that could be anybody, and nothing that places the city.
     * `CLAUDE.md` §5 and `docs/DIRECTIVE.md` §3: no country-specific
     * anything, and the game launches globally.
     */
    expect(CROWD_LOOKS.hairs.length).toBeGreaterThanOrEqual(6);
    for (const hair of CROWD_LOOKS.hairs) {
      expect(hair).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(CROWD_LOOKS.hairs).size).toBe(CROWD_LOOKS.hairs.length);
    /* Darks, mid-browns and greys: nobody's hair is their own skin. */
    const value = (hex: string): number => Number.parseInt(hex.slice(1, 3), 16);
    const darkest = Math.min(...CROWD_LOOKS.hairs.map(value));
    const lightest = Math.max(...CROWD_LOOKS.hairs.map(value));
    expect(darkest).toBeLessThan(0x40);
    expect(lightest).toBeGreaterThan(0xa0);
    for (const hair of CROWD_LOOKS.hairs) expect(CROWD_LOOKS.skins).not.toContain(hair);
  });

  it('keeps the work garment as neutral as the skin and hair lists', () => {
    /*
     * A garment list is the easiest place of the three to put one
     * country's idea of a uniform, so it is held to the same rule: these
     * are the colours work clothes come in and nothing that places the
     * city. `CLAUDE.md` §5 and §12, and `docs/DIRECTIVE.md` §3.
     */
    const colours = Object.values(WORKWEAR);
    expect(colours.length).toBeGreaterThanOrEqual(4);
    for (const colour of colours) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    /* Nobody's work garment is the same colour as their own coat or skin. */
    for (const colour of colours) {
      expect(CROWD_LOOKS.coats).not.toContain(colour);
      expect(CROWD_LOOKS.skins).not.toContain(colour);
      expect(CROWD_LOOKS.fur).not.toContain(colour);
    }
    expect(new Set(colours).size).toBe(colours.length);
    expect(WORKWEAR[KEEPER_WORKWEAR]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('puts every role that wears a garment on a stop it is actually at', () => {
    /*
     * The garment is worn at one stop in the role's own day — the one that
     * is the job. A role whose `workwear.at` is a stop its timetable never
     * visits is a garment nobody ever wears, which is the sort of thing
     * that reads as built and is not.
     */
    let wearing = 0;
    for (const role of CITIZEN_ROLES) {
      if (role.workwear === null) continue;
      wearing += 1;
      const kinds = role.stops.map((stop) => stop.at);
      expect(kinds, `${role.id} never goes to its own work`).toContain(role.workwear.at);
      expect(WORKWEAR[role.workwear.wear]).toMatch(/^#[0-9a-f]{6}$/);
    }
    /* Most of the street works for a living; not all of it is in uniform. */
    expect(wearing).toBeGreaterThan(CITIZEN_ROLES.length / 2);
    expect(wearing).toBeLessThan(CITIZEN_ROLES.length);
  });

  it('keeps every kind on the shared body', () => {
    for (const kind of CROWD_KINDS) {
      expect(kind.weight, `${kind.id} has no weight`).toBeGreaterThan(0);
      // A kind is a scale on one rig, never a second fidelity of character.
      expect(kind.headScale).toBeGreaterThan(0.6);
      expect(kind.headScale).toBeLessThan(1.5);
      /* A child is about seven tenths of a grown-up (`CHARACTER_SIZE.young`). */
      expect(kind.heightScale).toBeGreaterThan(kind.young === true ? 0.6 : 0.75);
      expect(kind.heightScale).toBeLessThan(1.3);
    }
  });

  it('keeps the build range narrow enough to read as one cast', () => {
    expect(CROWD_LOOKS.height.min).toBeGreaterThan(0.8);
    expect(CROWD_LOOKS.height.max).toBeLessThan(1.25);
  });
});

describe('the near tier', () => {
  it('thinks for fewer people than the district holds', () => {
    expect(CROWD.tiers.nearBudget).toBeLessThan(CROWD.population);
    expect(CROWD.tiers.nearMetres).toBeLessThan(CROWD.tiers.middleMetres);
  });
});
