import { describe, expect, it } from 'vitest';
import {
  LOUD_NEIGHBOURS,
  NIGHT_VENUES,
  QUARTER_BUILDINGS,
  QUARTER_PROPS,
  QUARTER_SKYLINE,
  QUARTER_STREET,
  VENUE_FRONTS,
} from '@roomate/content';
import { programmeFor } from '@roomate/sim';
import { atFront, frontFrame } from './kit/frontFrame.ts';
import {
  KERB_TOP,
  PALMS,
  TREES,
  archBulbs,
  bollards,
  fillerBuildings,
  lampColumns,
  laneStringBulbs,
  palmBulbs,
  parkedBays,
  taxiBays,
  terrace,
  treeBulbs,
} from './layout.ts';
import { headlineTonight, marqueeLines, screenLines, weekPosters } from './playbill.ts';
import { quarterLooks, quarterStanders, quarterWalkers } from './streetCast.ts';

const SEED = 99;

/** Inside a building's footprint, with a margin for things that touch a wall. */
function insideBuilding(x: number, z: number, margin = 0.05): string | null {
  for (const b of QUARTER_BUILDINGS) {
    if (x > b.x[0] + margin && x < b.x[1] - margin && z > b.z[0] + margin && z < b.z[1] - margin) {
      return b.id;
    }
  }
  return null;
}

function onRoad(x: number, z: number): boolean {
  const parade = Math.abs(z) < QUARTER_STREET.paradeKerb;
  const lane =
    x > QUARTER_STREET.laneWestKerb &&
    x < QUARTER_STREET.laneEastKerb &&
    z < -QUARTER_STREET.paradeKerb;
  return parade || lane;
}

describe('the quarter street', () => {
  it('stands nothing inside a building', () => {
    const points = [
      ...TREES,
      ...PALMS,
      ...bollards(),
      ...lampColumns().map((lamp) => lamp.base),
      ...QUARTER_PROPS.standing,
      ...terrace().tables,
      ...terrace().chairs,
      ...parkedBays(),
      ...taxiBays(),
    ];
    for (const p of points)
      expect(insideBuilding(p.x, p.z), `${String(p.x)}, ${String(p.z)}`).toBeNull();
  });

  it('keeps pavement furniture off the carriageway, and cars on it', () => {
    for (const p of [...TREES, ...PALMS, ...bollards(), ...lampColumns().map((l) => l.base)]) {
      expect(onRoad(p.x, p.z), `${String(p.x)}, ${String(p.z)}`).toBe(false);
    }
    for (const car of [...parkedBays(), ...taxiBays()]) expect(onRoad(car.x, car.z)).toBe(true);
  });

  it('parks nothing on the crossing or across the mouth of Late Lane', () => {
    for (const car of parkedBays()) {
      expect(car.x > -16.5 && car.x < -9.5).toBe(false);
      if (car.z < 0) {
        expect(
          car.x > QUARTER_STREET.laneWestKerb - 3 && car.x < QUARTER_STREET.laneEastKerb + 3,
        ).toBe(false);
      }
    }
  });

  it('hangs every bulb above the pavement, and gives every tree its lights', () => {
    const bulbs = [...treeBulbs(), ...palmBulbs(), ...laneStringBulbs(), ...archBulbs()];
    for (const bulb of bulbs) expect(bulb.y).toBeGreaterThan(KERB_TOP);
    expect(treeBulbs().length).toBe(TREES.length * 70);
    for (const bulb of laneStringBulbs()) {
      expect(bulb.x).toBeGreaterThanOrEqual(QUARTER_STREET.laneWestFacade);
      expect(bulb.x).toBeLessThanOrEqual(QUARTER_STREET.laneEastFacade);
      expect(bulb.y).toBeGreaterThan(4.5);
    }
  });

  it('puts every lamp head over the street, not inside a wall', () => {
    for (const lamp of lampColumns()) {
      expect(insideBuilding(lamp.head.x, lamp.head.z)).toBeNull();
      expect(lamp.head.y).toBeGreaterThan(5);
    }
  });
});

describe('the city round the quarter', () => {
  it('fills the edges without touching the quarter, its towers or Late Lane', () => {
    const filler = fillerBuildings(QUARTER_BUILDINGS, QUARTER_SKYLINE);
    expect(filler.length).toBeGreaterThan(30);
    for (const b of filler) {
      for (const corner of [
        [b.x[0], b.z[0]],
        [b.x[1], b.z[1]],
        [(b.x[0] + b.x[1]) / 2, (b.z[0] + b.z[1]) / 2],
      ] as const) {
        expect(insideBuilding(corner[0], corner[1], -1), b.id).toBeNull();
        expect(onRoad(corner[0], corner[1]), b.id).toBe(false);
      }
      expect(b.x[1] < -2 || b.x[0] > 16 || b.z[1] < -100 || b.z[0] > -11).toBe(true);
    }
  });
});

describe('the venue fronts', () => {
  it('finds a frame for every front, on a street face, facing the street', () => {
    for (const front of VENUE_FRONTS) {
      const frame = frontFrame(front);
      expect(frame).toBeDefined();
      if (frame === undefined) continue;
      const [x, , z] = atFront(frame, 0, 0, 2);
      expect(insideBuilding(x, z)).toBeNull();
      const building = QUARTER_BUILDINGS.find((b) => b.id === front.buildingId);
      expect(building?.street).toContain(front.face);
    }
  });

  it('turns a front’s right-hand side the way a plane’s +x turns', () => {
    const deep = VENUE_FRONTS.find((front) => front.venueId === 'deep-end');
    const frame = deep === undefined ? undefined : frontFrame(deep);
    expect(frame).toBeDefined();
    if (frame === undefined) return;
    /* An east face, seen from Late Lane: the right hand points north (-z). */
    expect([frame.tx, frame.tz]).toEqual([0, -1]);
    expect([frame.nx, frame.nz]).toEqual([1, 0]);
  });

  it('gives every venue one sign form and one accent of its own', () => {
    const accents = new Set(NIGHT_VENUES.map((venue) => venue.palette.secondary));
    expect(accents.size).toBe(NIGHT_VENUES.length);
  });
});

describe('the playbill', () => {
  it('reads the marquee from the programme', () => {
    for (let day = 1; day <= 7; day += 1) {
      const tonight = programmeFor(day, SEED).find((event) => event.venueId === LOUD_NEIGHBOURS);
      const lines = marqueeLines(LOUD_NEIGHBOURS, day, SEED);
      expect(lines[0]).toBe(tonight === undefined ? lines[0] : 'TONIGHT');
      if (tonight === undefined) expect(lines[0].startsWith('NEXT')).toBe(true);
      for (const line of lines) expect(line.length).toBeGreaterThan(0);
    }
  });

  it('shows a headline night on the gable screen, and the searchlights only on one', () => {
    for (let day = 1; day <= 7; day += 1) {
      const lines = screenLines(day, SEED);
      expect(lines[1].length).toBeGreaterThan(0);
      expect(headlineTonight(day, SEED)).toBe(programmeFor(day, SEED).some((e) => e.headline));
    }
  });

  it('fills the poster wall with this week, in each venue’s colours', () => {
    const posters = weekPosters(1, SEED);
    expect(posters.length).toBe(8);
    for (const poster of posters) {
      expect(
        NIGHT_VENUES.some((v) => v.name === poster.title && v.palette.primary === poster.colour),
      ).toBe(true);
    }
  });
});

describe('the street cast', () => {
  it('queues at the doors at night and not by day', () => {
    const looks = quarterLooks(60);
    const night = quarterStanders(true, looks);
    const day = quarterStanders(false, looks);
    const queuing = night.filter((p) => p.activity === 'queuing').length;
    expect(queuing).toBeGreaterThan(3);
    /* Neat streets: a handful at each rope, never a crowd down the pavement. */
    expect(night.length).toBeLessThanOrEqual(24);
    expect(day.filter((p) => p.activity === 'queuing')).toHaveLength(0);
    expect(night.filter((p) => p.workwear === 'night-vest').length).toBeGreaterThanOrEqual(3);
  });

  it('stands nobody inside a building or in the carriageway', () => {
    const people = [
      ...quarterStanders(true, quarterLooks(60)),
      ...quarterStanders(false, quarterLooks(60)),
    ];
    for (const p of people) {
      expect(insideBuilding(p.x, p.z, 0.1), p.id).toBeNull();
      expect(onRoad(p.x, p.z), p.id).toBe(false);
    }
    for (const w of [...quarterWalkers(true), ...quarterWalkers(false)])
      expect(onRoad(w.x, w.z)).toBe(false);
  });

  it('is the same street every time', () => {
    expect(quarterStanders(true, quarterLooks(60))).toEqual(
      quarterStanders(true, quarterLooks(60)),
    );
  });
});
