import { describe, expect, it } from 'vitest';
import { FLOOR, MOVEMENT, PALETTE, PROPS } from '../palette.js';
import { blocksWalking, FLOOR_FURNITURE, standSpots } from '../apartment/footprint.js';
import { INTERIORS, PORTALS } from '../building/index.js';
import { INTERIOR_SETTINGS } from '../building/surround.js';
import { SEED_CITY, SEED_PLACES } from '../city/places.js';
import type { InteriorDef } from '../apartment/types.js';
import { HOME_INTERIORS, SHOWCASE_HOMES, TERN_12A } from './places.js';
import { HOME_STYLES, SHOWCASE_STYLES } from './showcaseStyles.js';
import { HOME_TIERS, SHOWCASE } from './tiers.js';

const HOMES: readonly InteriorDef[] = Object.values(HOME_INTERIORS);

/** Every kind that is a piece of furniture standing on the floor, as a person would say it. */
const FURNITURE = new Set([
  ...FLOOR_FURNITURE,
  'sofa',
  'bed',
  'wardrobe',
  'fridge',
  'cooker',
  'counter',
  'sink',
  'sideboard',
  'tv-stand',
  'side-table',
  'cafe-table',
  'coat-stand',
  'potted-tree',
  'pedal-bin',
  'basket',
  'shower',
  'toilet',
  'basin',
  'floor-lamp',
  'waiting-bench',
  'stair',
  'floating-stair',
]);

describe('the price ladder', () => {
  it('runs from the studio to the penthouse, dearer every step, in whole minor units', () => {
    expect(HOME_TIERS.map((tier) => tier.id)).toEqual([
      'studio',
      'shared-flat',
      'family-house',
      'duplex',
      'luxury-villa',
      'penthouse',
    ]);
    for (const tier of HOME_TIERS) {
      expect(Number.isInteger(tier.weeklyMinor)).toBe(true);
      expect(tier.priceMinor === null || Number.isInteger(tier.priceMinor)).toBe(true);
      expect(tier.areaM2[0]).toBeLessThanOrEqual(tier.areaM2[1]);
    }
    const prices = HOME_TIERS.flatMap((tier) =>
      tier.priceMinor === null ? [] : [tier.priceMinor],
    );
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it('keeps Flat 3B’s rent as the shared flat’s, so the ladder is the economy that runs', () => {
    expect(HOME_TIERS.find((tier) => tier.id === 'shared-flat')?.weeklyMinor).toBe(120_000);
  });

  it('names five different showcase homes, and every one that is built exists', () => {
    expect(new Set(SHOWCASE.map((home) => home.id)).size).toBe(5);
    for (const home of SHOWCASE) {
      if (home.interiorId === null) continue;
      expect(HOMES.some((interior) => interior.id === home.interiorId)).toBe(true);
      expect(HOME_STYLES[home.interiorId], `${home.id} has no materials`).toBeDefined();
    }
  });
});

describe('the homes in the world', () => {
  it('spells the city the way the seed world does', () => {
    expect(TERN_12A.startsWith(`${SEED_CITY}/`)).toBe(true);
  });

  it('stands every home at an open place that is a home, with an interior and a setting', () => {
    for (const home of SHOWCASE_HOMES) {
      expect(SEED_PLACES.find((candidate) => candidate.id === home.entry)?.venue?.kind).toBe(
        'home',
      );
    }
    for (const [place, interior] of Object.entries(HOME_INTERIORS)) {
      const row = SEED_PLACES.find((candidate) => candidate.id === place);
      expect(row?.status).toBe('open');
      expect(INTERIORS[place]).toBe(interior);
      expect(INTERIOR_SETTINGS[interior.id], `${interior.id} has no setting`).toBeDefined();
    }
  });

  it('gives every home a front door with a portal that says where it goes or why not', () => {
    for (const [place, interior] of Object.entries(HOME_INTERIORS)) {
      const doors = PORTALS.filter((portal) => portal.from === place);
      expect(doors.length).toBeGreaterThan(0);
      for (const door of doors) {
        expect(interior.objects.some((object) => object.id === door.objectId)).toBe(true);
        if (door.to === null) expect(door.shutLine?.length ?? 0).toBeGreaterThan(0);
      }
    }
  });
});

describe('every home is furnished', () => {
  for (const home of HOMES) {
    it(`${home.id}: every room has furniture and the small things`, () => {
      for (const room of home.rooms) {
        const inRoom = home.objects.filter((object) => object.room === room.id);
        const furniture = inRoom.filter((object) => FURNITURE.has(object.kind));
        expect(furniture.length, `${room.id} has no furniture`).toBeGreaterThanOrEqual(2);
        expect(inRoom.length, `${room.id} is bare`).toBeGreaterThanOrEqual(4);
      }
    });

    it(`${home.id}: is on the kit, with a light in every room`, () => {
      expect(home.style).toBe('modern-home');
      for (const room of home.rooms) {
        expect(
          home.objects.some((object) => object.room === room.id && object.kind === 'ceiling-light'),
          `${room.id} has no light`,
        ).toBe(true);
      }
      for (const wall of home.walls) {
        if (wall.kind === 'low') continue;
        const onEdge =
          (wall.from[0] === 0 && wall.to[0] === 0) ||
          (wall.from[1] === 0 && wall.to[1] === 0) ||
          (wall.from[0] === home.width && wall.to[0] === home.width) ||
          (wall.from[1] === home.depth && wall.to[1] === home.depth);
        expect(wall.kind, `${wall.id}`).toBe(onEdge ? 'exterior' : 'partition');
      }
    });

    it(`${home.id}: every window on the facade looks out through a full-height wall`, () => {
      const facade = home.walls.filter((wall) => wall.kind !== 'low');
      const windows = home.objects.filter((object) => object.kind === 'glazing');
      for (const window of windows) {
        const onWall = facade.some((wall) => {
          const alongX = Math.abs(wall.from[1] - wall.to[1]) < 0.01;
          return alongX
            ? Math.abs(window.z - wall.from[1]) < 0.35
            : Math.abs(window.x - wall.from[0]) < 0.35;
        });
        expect(onWall, `${window.id} is on no wall`).toBe(true);
      }
    });
  }
});

describe('every piece of furniture has a collider', () => {
  for (const home of HOMES) {
    it(`${home.id}: floor-standing furniture blocks walking`, () => {
      const spots = standSpots(home.objects);
      for (const object of home.objects) {
        if (!FURNITURE.has(object.kind) || (object.elevation ?? 0) > 0.05) continue;
        if (blocksWalking(object, spots, MOVEMENT.radius)) continue;
        // The kit's one exception: a seat tucked where somebody stands to use a desk.
        const onASpot = spots.some(
          (spot) => Math.hypot(spot.x - object.x, spot.z - object.z) < 0.6,
        );
        expect(onASpot, `${object.id} has no collider`).toBe(true);
      }
    });

    it(`${home.id}: solid pieces only turn by right angles, and stay on the plan`, () => {
      for (const object of home.objects) {
        if (object.solid) expect(object.rotation % 90, object.id).toBe(0);
        expect(object.x).toBeGreaterThanOrEqual(0);
        expect(object.x).toBeLessThanOrEqual(home.width);
        expect(object.z).toBeGreaterThanOrEqual(0);
        expect(object.z).toBeLessThanOrEqual(home.depth);
      }
    });
  }
});

describe('every showcase home has its own materials', () => {
  const KIT_TOKENS = [
    PALETTE.floorWood,
    FLOOR.boardJoint,
    PALETTE.woodWarm,
    PROPS.woodPale,
    PALETTE.fabric,
    PROPS.cushionShade,
    PROPS.linenBlue,
    PROPS.linenDeep,
    PROPS.rug,
    PROPS.rugStripe,
    PROPS.pot,
    PROPS.potDark,
    PROPS.tilePale,
    PROPS.curtainBand,
    PROPS.curtain,
  ];

  it('swaps every one of the kit tokens, so no Flat 3B colour is left behind', () => {
    expect(SHOWCASE_STYLES.length).toBe(5);
    for (const style of SHOWCASE_STYLES) {
      for (const token of KIT_TOKENS) {
        expect(style.swap[token], `${style.interiorId} keeps ${token}`).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('gives no two homes the same floor, wood or sofa', () => {
    for (const token of [PALETTE.floorWood, PALETTE.woodWarm, PALETTE.fabric]) {
      const values = SHOWCASE_STYLES.map((style) => style.swap[token]);
      expect(new Set(values).size, token).toBe(values.length);
    }
  });
});

describe('every home has what a home needs, across its floors', () => {
  for (const home of SHOWCASE_HOMES) {
    it(`${home.entry}: has the things a home needs to be lived in`, () => {
      const objects = home.floors.flatMap((floor) => floor.objects);
      const kinds = new Set(objects.map((object) => object.kind));
      for (const needed of [
        'bed',
        'sofa',
        'fridge',
        'cooker',
        'sink',
        'kettle',
        'bowl',
        'toilet',
        'shower',
        'basin',
        'wardrobe',
        'glazing',
        'ceiling-light',
        'curtains',
        'charger',
        'towel',
        'door',
        'tv',
        'mug',
        'books',
        'slippers',
      ] as const) {
        expect(kinds.has(needed), `${home.entry} has no ${needed}`).toBe(true);
      }
    });

    it(`${home.entry}: has a seat, a bed and a cooker a raccoon can use`, () => {
      const objects = home.floors.flatMap((floor) => floor.objects);
      const rests = objects.flatMap((object) => object.restAt ?? []);
      expect(rests.some((rest) => rest.pose === 'sit')).toBe(true);
      expect(rests.some((rest) => rest.pose === 'lie')).toBe(true);
      const cooker = objects.find((object) => object.kind === 'cooker');
      expect(cooker?.interactAt).toBeDefined();
    });
  }
});
