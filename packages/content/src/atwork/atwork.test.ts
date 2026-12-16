/**
 * The at-work tables, held to `docs/design/CAST-AT-WORK.md`.
 *
 * The rules that need a clock (cover, overlaps, capacity) are swept in
 * `packages/sim/src/atwork/audit.test.ts`. This file holds the tables to
 * what they point at: every anchor names something real in its interior,
 * nobody at work stands on a piece of furniture, every costume is kit that
 * exists, and everybody in the cast has somewhere to go in the morning.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../characters.js';
import { CROWD_CASTING_KEEPERS } from '../city/crowd.js';
import { MEND_ROUNDS, THE_MEND } from '../city/hospital.js';
import { KEYHOLE_LETTINGS } from '../landlord/office.js';
import { KEEPERS } from '../city/keepers.js';
import { MARKET_ROW_MARKET } from '../city/market.js';
import { SEED_PLACES } from '../city/places.js';
import { VENUES } from '../city/venues.js';
import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { FOOTWEAR_ALLOWED, WORK_COSTUMES, isWorkKit, type CostumeId } from '../work/kit.js';
import { DUTIES } from './duties.js';
import { KEEPER_BODIES, WORKERS } from './workers.js';
import { WORKPLACES, counterOf } from './workplaces.js';

/** The interiors a built workplace is drawn in, where its anchors are placed. */
const INTERIORS: Readonly<Record<string, InteriorDef>> = {
  'the-mend': THE_MEND,
  'keyhole-lettings': KEYHOLE_LETTINGS,
};

/** Whether a floor point is inside an object's footprint, rotation rounded to a right angle. */
function inside(object: InteriorObjectDef, x: number, z: number): boolean {
  const quarter = Math.round(object.rotation / 90) % 2 !== 0;
  const halfX = (quarter ? object.depth : object.width) / 2;
  const halfZ = (quarter ? object.width : object.depth) / 2;
  return Math.abs(x - object.x) < halfX && Math.abs(z - object.z) < halfZ;
}

/** Things a person at work stands on top of in the founder's photo, and must never. */
function standsOnFurniture(interior: InteriorDef, self: string, x: number, z: number): string[] {
  return interior.objects
    .filter(
      (object) =>
        object.id !== self &&
        object.kind !== 'staff' &&
        (object.elevation ?? 0) < 0.05 &&
        inside(object, x, z),
    )
    .map((object) => object.id);
}

describe('workplaces', () => {
  it('have unique ids, and unique post ids inside each', () => {
    const ids = WORKPLACES.map((place) => place.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const place of WORKPLACES) {
      const posts = place.posts.map((post) => post.id);
      expect(new Set(posts).size, place.id).toBe(posts.length);
    }
  });

  it('name a break post that exists, when they name one', () => {
    for (const place of WORKPLACES) {
      if (place.breakPostId === undefined) continue;
      expect(
        place.posts.map((post) => post.id),
        place.id,
      ).toContain(place.breakPostId);
    }
  });

  it('stand at a real address when they are built', () => {
    const addresses = new Set(SEED_PLACES.map((place) => place.id));
    for (const place of WORKPLACES.filter((entry) => entry.built)) {
      expect(addresses.has(place.placeId), `${place.id} at ${place.placeId}`).toBe(true);
    }
  });

  it('say which lane builds them when they are not', () => {
    for (const place of WORKPLACES.filter((entry) => !entry.built)) {
      expect(place.buildBy, place.id).toBeDefined();
      expect(place.props.length, place.id).toBeGreaterThan(0);
    }
  });

  it('keep post labels to three words and every duty in the duty table', () => {
    for (const place of WORKPLACES) {
      for (const post of place.posts) {
        expect(post.label.split(' ').length, post.label).toBeLessThanOrEqual(3);
        expect(DUTIES[post.duty].id).toBe(post.duty);
      }
    }
  });

  it('give every keeper a counter and every market stall a post', () => {
    for (const venue of VENUES.filter((entry) => entry.id !== 'market-stalls')) {
      const place = WORKPLACES.find((entry) => entry.id === `venue-${venue.id}`);
      expect(place?.posts[0]?.anchor, venue.id).toEqual({
        kind: 'venue-counter',
        venueId: venue.id,
      });
    }
    const hall = WORKPLACES.find((entry) => entry.id === 'market-hall');
    for (const stall of MARKET_ROW_MARKET.stalls) {
      expect(
        hall?.posts.some((post) => post.id === stall.id),
        stall.id,
      ).toBe(true);
    }
  });
});

describe('anchors', () => {
  it('point at a staff spot, a seat or a round that is really in the interior', () => {
    for (const place of WORKPLACES) {
      const interior = INTERIORS[place.id];
      for (const post of place.posts) {
        const anchor = post.anchor;
        if (anchor.kind === 'staff-spot') {
          const object = interior?.objects.find((entry) => entry.id === anchor.objectId);
          expect(object?.kind, `${place.id}/${post.id}`).toBe('staff');
        }
        if (anchor.kind === 'seat') {
          const object = interior?.objects.find((entry) => entry.id === anchor.objectId);
          expect(object?.restAt?.[anchor.seat]?.pose, `${place.id}/${post.id}`).toBe('sit');
        }
        if (anchor.kind === 'rounds') {
          expect(Object.keys(MEND_ROUNDS), `${place.id}/${post.id}`).toContain(anchor.roundsId);
        }
      }
    }
  });

  it('never put a sitting post on anything but a seat, nor a standing one on a seat', () => {
    for (const place of WORKPLACES) {
      for (const post of place.posts) {
        if (post.anchor.kind === 'seat') expect(post.posture, post.id).toBe('sit');
        if (post.anchor.kind === 'staff-spot') expect(post.posture, post.id).toBe('stand');
        if (post.anchor.kind === 'rounds') expect(post.posture, post.id).toBe('walk');
      }
    }
  });

  /*
   * The founder's photo of 14 December: a raccoon standing on a ward bed
   * (`docs/refs/founder-bugs/2026-12-14/boss-standing-on-ward-bed.jpg`).
   * Nobody at work is ever placed on a bed, a bench, a desk or a table: a
   * staff spot and every stop of a round stand clear of all of it.
   */
  it('never stand anybody at work on a bed, a bench or a counter', () => {
    const mend = THE_MEND;
    for (const object of mend.objects.filter((entry) => entry.kind === 'staff')) {
      expect(standsOnFurniture(mend, object.id, object.x, object.z), object.id).toEqual([]);
    }
    for (const [id, round] of Object.entries(MEND_ROUNDS)) {
      round.stops.forEach((stop, index) => {
        expect(standsOnFurniture(mend, '', stop.x, stop.z), `${id} stop ${index}`).toEqual([]);
      });
    }
  });

  it('would catch a staff spot dropped on a ward bed', () => {
    const bed = THE_MEND.objects.find((entry) => entry.kind === 'hospital-bed');
    expect(bed).toBeDefined();
    if (bed === undefined) return;
    expect(standsOnFurniture(THE_MEND, '', bed.x, bed.z)).toContain(bed.id);
  });
});

describe('workers', () => {
  it('have unique ids', () => {
    const ids = WORKERS.map((worker) => worker.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('give every one of the cast a job', () => {
    for (const character of CHARACTERS) {
      const worker = WORKERS.find((entry) => entry.castId === character.id);
      expect(worker, character.id).toBeDefined();
      expect(worker?.model).toBe(character.id);
      expect(worker?.rota.length, character.id).toBeGreaterThan(0);
    }
  });

  it('put every keeper behind a counter, in the crowd’s own casting', () => {
    for (const id of Object.keys(KEEPERS)) {
      expect(
        WORKERS.some((worker) => worker.id === `keeper-${id}`),
        id,
      ).toBe(true);
    }
    for (const [id, body] of Object.entries(KEEPER_BODIES)) {
      expect(CROWD_CASTING_KEEPERS[id], id).toBe(body.model);
    }
  });

  it('keep roles to four words', () => {
    for (const worker of WORKERS) {
      expect(worker.role.split(' ').length, worker.role).toBeLessThanOrEqual(4);
    }
  });

  it('give the Boss and the Landlord more than one line of work', () => {
    for (const id of ['boss', 'landlord']) {
      const worker = WORKERS.find((entry) => entry.castId === id);
      const places = new Set(worker?.rota.map((shift) => shift.workplaceId));
      expect(places.size, id).toBeGreaterThan(1);
    }
  });

  it('put the Night Nurse on the Mend’s night shift and the Crypto Degen on the site', () => {
    const nurse = WORKERS.find((entry) => entry.castId === 'nurse');
    expect(nurse?.rota.map((shift) => shift.workplaceId)).toContain('the-mend');
    const crypto = WORKERS.find((entry) => entry.castId === 'cryptodegen');
    expect(crypto?.rota.map((shift) => shift.workplaceId)).toEqual(
      expect.arrayContaining(['crypto-desk', 'plot-seven']),
    );
  });
});

describe('costumes', () => {
  it('are made only of issued kit', () => {
    for (const [id, outfit] of Object.entries(WORK_COSTUMES)) {
      for (const itemId of Object.values(outfit)) {
        expect(isWorkKit(itemId), `${id}: ${itemId}`).toBe(true);
      }
    }
  });

  it('put footwear on only where the ruling allows it', () => {
    for (const [id, outfit] of Object.entries(WORK_COSTUMES)) {
      const feet = outfit.feet;
      if (feet === undefined) continue;
      const allowed: readonly string[] = FOOTWEAR_ALLOWED[feet] ?? [];
      expect(allowed, `${id} wears ${feet}`).toContain(id);
    }
  });

  it('are worn on the building site with boots, and nowhere else with boots', () => {
    for (const worker of WORKERS) {
      for (const shift of worker.rota) {
        if (shift.costume === null) continue;
        const boots = WORK_COSTUMES[shift.costume].feet === 'kit-safety-boots';
        if (boots) expect(shift.workplaceId, worker.id).toBe('plot-seven');
      }
    }
  });

  it('are all worn by somebody', () => {
    const worn = new Set<CostumeId>();
    for (const worker of WORKERS) {
      for (const shift of worker.rota) if (shift.costume !== null) worn.add(shift.costume);
    }
    const unworn = (Object.keys(WORK_COSTUMES) as CostumeId[]).filter((id) => !worn.has(id));
    /* The crowd's workwear is worn by the crowd (`city/crowd.ts`) and the cabin
       crew's uniform by the crew on board (`airport/cabin/CabinPeople.tsx`), not the rota. */
    expect(unworn.sort()).toEqual(['cabin-crew', 'hi-vis', 'night-vest']);
  });
});

describe('counters', () => {
  it('map every venue on the Row to a real workplace and post on the rota', () => {
    for (const venue of VENUES) {
      const { workplaceId, postId } = counterOf(venue.id);
      const place = WORKPLACES.find((entry) => entry.id === workplaceId);
      expect(
        place?.posts.some((post) => post.id === postId),
        venue.id,
      ).toBe(true);
    }
  });
});
