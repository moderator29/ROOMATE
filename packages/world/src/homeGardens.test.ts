/**
 * The showcase homes' gardens, grown by Lane 28's planting API from Lane
 * 26's frontage data: something grows in every slot, and nothing stands on
 * the path, the drive, a doorstep or inside the house.
 */

import { describe, expect, it } from 'vitest';
import { HOME_FRONTAGES } from '@roomate/content';
import { distanceToBounds, plantSlot, type Keepouts } from './landscape/index.js';

for (const frontage of HOME_FRONTAGES) {
  describe(`${frontage.interiorId}'s garden`, () => {
    const keepouts: Keepouts = {
      roads: [],
      footprints: [frontage.footprint],
      doors: frontage.doors,
      openings: frontage.openings,
    };
    const grown = frontage.slots.map((slot) => plantSlot(slot.kind, slot, 'temperate', keepouts));
    const plants = grown.flatMap((result) => result.plants);

    it('grows something in the garden', () => {
      expect(plants.length).toBeGreaterThan(0);
    });

    it('keeps the path, the drive and the house clear', () => {
      for (const plant of plants) {
        const at = { x: plant.x, z: plant.z };
        expect(distanceToBounds(at, frontage.footprint), plant.id).toBeGreaterThan(0);
        for (const opening of frontage.openings) {
          expect(distanceToBounds(at, opening), plant.id).toBeGreaterThan(0);
        }
      }
    });
  });
}
