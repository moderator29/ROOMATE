import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { CAMERA } from '../camera.js';
import { CHARACTERS, PLAYABLE_CHARACTER_IDS, type CharacterId } from '../characters.js';
import { BREAKFAST_FOOD } from '../story/chapterOne.js';
import { stockedShelves, VENUES, venueStock } from '../city/venues.js';
import { ROOMMATES } from '../roommates.js';
import {
  afterBreakfast,
  BREAKFAST_HOLD_S,
  breakfastAnswers,
  breakfastHomePlay,
  breakfastPlay,
  breakfastTable,
  calledToHisFace,
  castBreakfast,
  clearedForBreakfast,
  wearsCrumbs,
  type BreakfastCast,
} from './breakfast.js';
import type { DirectedScene, ShotKey } from './directed.js';

const TABLE = breakfastTable(FLAT_3B.objects);
if (TABLE === undefined) throw new Error('no table');

/** Every flat a raccoon can wake up in: himself, and any three of those who may live there. */
const FLATS: readonly BreakfastCast[] = PLAYABLE_CHARACTER_IDS.flatMap((you) => {
  const others = ROOMMATES.map((mate) => mate.id).filter((id) => id !== you);
  const homes =
    others.length === 3 ? [others] : others.map((away) => others.filter((id) => id !== away));
  return homes.map((home) => {
    const cast = castBreakfast(you, home);
    if (cast === null) throw new Error(`${you} has nobody to be accused by: ${home.join()}`);
    return cast;
  });
});

const PARTS = ['you', 'accuser', 'clue', 'crumbs'] as const;

/** Whatever is said is long enough to read, and whoever says it is on the screen. */
function plays(scene: DirectedScene): void {
  for (const member of scene.cast) {
    expect(member.blocking[0]?.from).toBe(0);
    member.blocking.forEach((beat, i) => {
      expect(beat.to).toBeGreaterThan(beat.from);
      const next = member.blocking[i + 1];
      if (next !== undefined) expect(next.from).toBeCloseTo(beat.to, 5);
    });
    expect(member.blocking.at(-1)?.to).toBeGreaterThanOrEqual(scene.seconds);
  }
  scene.lines.forEach((line, i) => {
    for (const one of line.text.split(/(?<=[.?]) /)) {
      expect(one.split(/\s+/).length, one).toBeLessThanOrEqual(12);
    }
    expect(line.to - line.from).toBeGreaterThan(1);
    const next = scene.lines[i + 1];
    if (next !== undefined) expect(next.from).toBeGreaterThanOrEqual(line.to);
    expect(line.to).toBeLessThanOrEqual(scene.seconds);
  });
  scene.camera.forEach((key, i) => {
    expect(key.t).toBeGreaterThanOrEqual(scene.camera[i - 1]?.t ?? 0);
    /* It creeps in on the first picture. Every other one is a cut. */
    expect(key.cut, String(key.t)).toBe(i !== 1 || scene.id !== 'breakfast');
  });
}

describe('breakfast, for every raccoon a player can be', () => {
  it('casts four different raccoons, the right accuser and the right clue', () => {
    expect(FLATS.length).toBeGreaterThan(PLAYABLE_CHARACTER_IDS.length);
    for (const cast of FLATS) {
      expect(new Set(PARTS.map((part) => cast[part])).size).toBe(4);
      const at = PARTS.map((part) => cast[part]);
      if (cast.you !== 'bosslady' && at.includes('bosslady')) {
        expect(cast.accuser).toBe('bosslady');
      } else expect(cast.accuser).toBe('boss');
      if (cast.you !== 'billpayer' && at.includes('billpayer')) {
        expect(cast.clue).toBe('billpayer');
      } else expect(cast.clue).toBe('boss');
      if (at.includes('freeloader')) expect(wearsCrumbs(cast)).toBe('freeloader');
    }
  });

  it('gets from the first picture to the laugh in under twenty seconds, and then asks', () => {
    for (const cast of FLATS) {
      const { scene, asksAt } = breakfastPlay(cast, TABLE, null);
      plays(scene);
      expect(scene.lines).toHaveLength(4);
      expect(scene.lines.at(-1)?.to, cast.you).toBeLessThan(20);
      expect(asksAt).toBe(scene.seconds);
      /* His own name, on the box and in her mouth. */
      const name = calledToHisFace(cast.you);
      expect(scene.lines[2]?.text).toContain(name);
      expect(scene.props.find((prop) => prop.kind === 'cereal-box')?.label).toBe(name);
    }
  });

  it('puts the crumbs on one chin, from the first moment to the last', () => {
    for (const cast of FLATS) {
      const { scene } = breakfastPlay(cast, TABLE, { choice: 'blame' });
      for (const member of scene.cast) {
        const has = member.blocking.map((beat) => (beat.crumbs ?? 0) > 0);
        expect(new Set(has)).toEqual(new Set([member.id === wearsCrumbs(cast)]));
      }
    }
  });

  it('shows all four faces in the first picture, never a back', () => {
    for (const cast of FLATS) {
      for (const scene of [
        breakfastPlay(cast, TABLE, null).scene,
        breakfastHomePlay(cast, TABLE).scene,
      ]) {
        const lens = ((scene.camera[0]?.azimuth ?? 0) * Math.PI) / 180;
        for (const { id, blocking } of scene.cast) {
          const [first] = blocking;
          if (first?.at === undefined || typeof first.look !== 'object') throw new Error(id);
          const facing = Math.atan2(first.look[0] - first.at[0], first.look[1] - first.at[1]);
          expect(Math.cos(facing - lens), id).toBeGreaterThan(Math.cos((55 * Math.PI) / 180));
        }
      }
    }
  });

  it('waits for him as long as he likes, with something for each of them to do', () => {
    for (const cast of FLATS) {
      const { scene, asksAt } = breakfastPlay(cast, TABLE, null);
      for (const { id, blocking } of scene.cast) {
        const waiting = blocking.filter(
          (beat) => beat.to > asksAt && beat.from < asksAt + BREAKFAST_HOLD_S - 1e-9,
        );
        expect(waiting.length, id).toBeGreaterThan(1);
        expect(waiting.at(-1)?.to).toBeCloseTo(asksAt + BREAKFAST_HOLD_S, 5);
      }
    }
  });

  it('answers every answer, and always ends on the shop', () => {
    for (const cast of FLATS) {
      const answers = breakfastAnswers(cast.you);
      expect(answers).toHaveLength(4);
      for (const { label } of answers) expect(label.length, label).toBeLessThanOrEqual(24);
      for (const { kind: choice } of answers) {
        const { scene, asksAt } = breakfastPlay(cast, TABLE, { choice });
        plays(scene);
        const after = scene.lines.filter((line) => line.from >= asksAt);
        expect(after.length).toBeGreaterThanOrEqual(3);
        expect(after.at(-1)?.text).toContain('The Late Shelf');
      }
    }
  });

  it('never calls the player he when it is he who is being told', () => {
    const blamed = (id: CharacterId): boolean =>
      breakfastAnswers(id).some((one) => one.label === 'Look at his chin.');
    for (const id of PLAYABLE_CHARACTER_IDS) expect(blamed(id)).toBe(id !== 'freeloader');
  });

  it('brings it home with one line, said by whoever it was', () => {
    for (const cast of FLATS) {
      const { scene } = breakfastHomePlay(cast, TABLE);
      plays(scene);
      expect(scene.lines).toHaveLength(1);
      expect(scene.lines[0]?.who).toBe(cast.you === 'freeloader' ? cast.accuser : cast.crumbs);
      expect(scene.props[0]).toMatchObject({ standing: true, label: calledToHisFace(cast.you) });
    }
  });
});

describe('whoever speaks is on an upright phone', () => {
  /** How far across the picture somebody's head is, -1 to 1, and whether he is before the lens. */
  function across(key: ShotKey, [x, z]: readonly [number, number]): number {
    const [sin, cos] = [
      Math.sin((key.azimuth * Math.PI) / 180),
      Math.cos((key.azimuth * Math.PI) / 180),
    ];
    const back = key.distance * Math.cos((key.pitch * Math.PI) / 180);
    const [dx, dz] = [x - key.target[0], z - key.target[2]];
    const depth = back - (dx * sin + dz * cos);
    const half = Math.tan((((key.fov ?? CAMERA.fov) / 2) * Math.PI) / 180) * (390 / 844);
    return depth <= 0.5 ? Infinity : (dx * cos - dz * sin) / (depth * half);
  }

  it('in every scene, for every cast and every answer', () => {
    for (const cast of FLATS) {
      const scenes = [
        breakfastHomePlay(cast, TABLE).scene,
        ...[null, ...breakfastAnswers(cast.you).map((one) => one.kind)].map(
          (choice) => breakfastPlay(cast, TABLE, choice === null ? null : { choice }).scene,
        ),
      ];
      for (const scene of scenes) {
        for (const line of scene.lines) {
          const middle = (line.from + line.to) / 2;
          const key = scene.camera.filter((one) => one.t <= middle).at(-1);
          const beat = scene.cast
            .find((one) => one.id === line.who)
            ?.blocking.find((one) => one.from <= middle && one.to > middle);
          if (key === undefined || beat?.at === undefined) throw new Error('nobody to look at');
          expect(Math.abs(across(key, beat.at)), `${line.who}: ${line.text}`).toBeLessThan(0.6);
        }
      }
    }
  });
});

describe('the room when it is over', () => {
  /** The camera follows from here: `CAMERA`, seen from the player. */
  const BEARING = (CAMERA.yaw * Math.PI) / 180;

  it('leaves nobody between the player and the camera', () => {
    for (const cast of FLATS) {
      const [you, ...others] = afterBreakfast(cast, TABLE);
      if (you === undefined) throw new Error('nobody');
      for (const one of others) {
        const [x, z] = [one.x - you.x, one.z - you.z];
        const towards = x * Math.sin(BEARING) + z * Math.cos(BEARING);
        const aside = Math.abs(x * Math.cos(BEARING) - z * Math.sin(BEARING));
        expect(towards < 0 || aside > 1, `${one.id} stands in the picture`).toBe(true);
      }
    }
  });
});

describe('the table it is played on', () => {
  it('is cleared of what lives on it, the chairs they stand in and the wall that is not drawn, and of nothing else', () => {
    const cleared = clearedForBreakfast(FLAT_3B.objects);
    const gone = FLAT_3B.objects.filter((one) => !cleared.includes(one));
    expect(gone.length).toBeGreaterThan(2);
    expect(gone.length).toBeLessThan(11);
    for (const one of gone) {
      const hung = one.z > TABLE.z + 1.4 && (one.elevation ?? 0) > 1;
      const kinds = ['laptop', 'mug', 'bowl', 'books', 'standing-fan', 'chair'];
      expect(hung || kinds.includes(one.kind), one.id).toBe(true);
    }
    expect(cleared).toContain(TABLE);
  });

  it('is left alone in a home with none', () => {
    const bare = FLAT_3B.objects.filter((one) => one.kind !== 'table');
    expect(clearedForBreakfast(bare)).toBe(bare);
  });

  it('has a face for everybody at every moment: no head is left to its clip', () => {
    for (const cast of FLATS.slice(0, 4)) {
      const scenes = [breakfastPlay(cast, TABLE, null), breakfastHomePlay(cast, TABLE)];
      for (const { scene } of scenes) {
        for (const { blocking } of scene.cast)
          expect(blocking.every(({ eyes }) => eyes !== undefined)).toBe(true);
      }
    }
  });

  it('has nobody standing in it', () => {
    for (const cast of FLATS.slice(0, 4)) {
      for (const member of breakfastPlay(cast, TABLE, null).scene.cast) {
        const [x, z] = member.blocking[0]?.at ?? [0, 0];
        const inside =
          Math.abs(x - TABLE.x) < TABLE.width / 2 + 0.25 &&
          Math.abs(z - TABLE.z) < TABLE.depth / 2 + 0.25;
        expect(inside, `${member.id} at ${String(x)}, ${String(z)}`).toBe(false);
      }
    }
  });
});

it('knows everybody by the name on his door', () => {
  for (const { id, name } of CHARACTERS) expect(name).toContain(calledToHisFace(id));
});

it('has breakfast at the front of The Late Shelf, however much else is on it', () => {
  const shop = VENUES.find(({ id }) => id === 'corner-shop');
  if (shop === undefined) throw new Error('no corner shop');
  const [open] = stockedShelves(shop);
  const first = venueStock(shop).filter(({ category }) => category === open);
  expect(first[0]?.id).toBe(BREAKFAST_FOOD[0]);
  expect(first.slice(0, 3).map(({ id }) => id)).toEqual([...BREAKFAST_FOOD]);
});
