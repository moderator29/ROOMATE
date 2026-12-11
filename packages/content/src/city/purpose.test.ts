/**
 * Every place says what it is for, and no two kinds of place say it the
 * same way.
 *
 * The founder's complaint about the location selector was that the
 * destinations wear near-identical marks. A table that quietly gave two
 * different shops the same mark would be that complaint again, so it is
 * checked here rather than looked at in a screenshot.
 */

import { describe, expect, it } from 'vitest';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  GROCER,
  HARDWARE_STALL,
  HOME_UNIT,
  HOSPITAL,
  MARKET_BUILDING,
  SEED_CITY,
  SEED_DISTRICT,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
  SEED_PLACES,
} from './places.js';
import { VENUES } from './venues.js';
import {
  PLACE_CATEGORY_LABEL,
  PLACE_CATEGORY_ORDER,
  PLACE_PURPOSES,
  purposeFor,
  purposeOfPlace,
  type PlaceFacts,
} from './purpose.js';

/** A place as the map hands it over: its id, kind and venue, if any. */
function facts(id: string): PlaceFacts {
  const place = SEED_PLACES.find((candidate) => candidate.id === id);
  const depth = id.split('/').length;
  const kind = ['country', 'city', 'district', 'block', 'building', 'floor', 'unit', 'room'][
    depth - 1
  ];
  return { id, kind, venueKind: place?.venue?.kind };
}

describe('what a place is for', () => {
  it('reads the shops apart from one another', () => {
    expect(purposeOfPlace(facts(GROCER))).toBe('food');
    expect(purposeOfPlace(facts(MARKET_BUILDING))).toBe('food');
    expect(purposeOfPlace(facts(CORNER_SHOP))).toBe('goods');
    expect(purposeOfPlace(facts(CLOTHING_STALL))).toBe('clothes');
    expect(purposeOfPlace(facts(HARDWARE_STALL))).toBe('tools');
    expect(purposeOfPlace(facts(SHOWROOM))).toBe('homeware');
    expect(purposeOfPlace(facts(DEALER))).toBe('wheels');
  });

  it('knows the places no venue of theirs declares', () => {
    expect(purposeOfPlace(facts(HOSPITAL))).toBe('care');
    expect(purposeOfPlace(facts(SOCIAL_VENUE))).toBe('night');
    expect(purposeOfPlace(facts(SQUARE_BLOCK))).toBe('green');
  });

  it('calls home home, and a district an area', () => {
    expect(purposeOfPlace(facts(HOME_UNIT))).toBe('home');
    expect(purposeOfPlace(facts(SEED_DISTRICT))).toBe('area');
    expect(purposeOfPlace(facts(SEED_CITY))).toBe('area');
  });

  it('answers for a place it has never heard of without guessing', () => {
    expect(purposeOfPlace({ id: 'nowhere/at/all' })).toBe('area');
  });

  it('GIVES EVERY VENUE IN THE GAME A PURPOSE OF ITS OWN KIND', () => {
    // A venue added later with a new kind would otherwise fall through to
    // "area" — a shop filed as scenery, with the map's blandest mark.
    for (const venue of VENUES) {
      const purpose = purposeOfPlace(facts(venue.place));
      expect(purpose, `${venue.id} has no purpose`).not.toBe('area');
      expect(PLACE_PURPOSES[purpose].category, `${venue.id} is filed as scenery`).not.toBe('area');
    }
  });

  it('NEVER GIVES TWO PURPOSES THE SAME MARK', () => {
    const marks = Object.values(PLACE_PURPOSES).map((purpose) => purpose.mark);
    expect(new Set(marks).size).toBe(marks.length);
  });

  it('keeps every line short enough for a phone held sideways', () => {
    for (const purpose of Object.values(PLACE_PURPOSES)) {
      expect(purpose.doing.split(' ').length, purpose.id).toBeLessThanOrEqual(12);
      expect(purpose.label.split(' ').length, purpose.id).toBeLessThanOrEqual(2);
    }
  });

  it('files every purpose under a category the filter offers', () => {
    for (const purpose of Object.values(PLACE_PURPOSES)) {
      expect(PLACE_CATEGORY_ORDER).toContain(purpose.category);
      expect(PLACE_CATEGORY_LABEL[purpose.category]).toBeTruthy();
    }
  });

  it('hands back the whole definition for a place', () => {
    expect(purposeFor(facts(GROCER)).label).toBe('Food');
  });
});
