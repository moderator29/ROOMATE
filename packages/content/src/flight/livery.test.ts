import { describe, expect, it } from 'vitest';
import { CARRIERS } from './routes.js';
import { LIVERIES } from './airfield.js';
import { ROOMATE_AIRLINE_NAME, ROOMATE_LINES, ROOMATE_LIVERY_COLOURS } from './livery.js';
import { WORK_COSTUMES, workKitFor } from '../work/kit.js';

describe("ROOMATE's own airline (founder, 16 December)", () => {
  it('names every carrier ROOMATE and nothing else', () => {
    for (const carrier of CARRIERS) {
      expect(carrier.name.startsWith(ROOMATE_AIRLINE_NAME), carrier.id).toBe(true);
      expect(carrier.line.startsWith(carrier.name), carrier.id).toBe(true);
    }
  });

  it('paints every passenger livery from the brand colours, with gold as the accent', () => {
    const brand = new Set<string>(Object.values(ROOMATE_LIVERY_COLOURS));
    for (const livery of LIVERIES) {
      if (livery === 'freight') continue;
      const look = ROOMATE_LINES[livery];
      for (const colour of [
        look.top,
        look.belly,
        look.pinstripe,
        look.fin,
        look.finMark,
        look.nacelle,
        look.nacelleLip,
        look.name,
        look.crown,
      ]) {
        expect(brand.has(colour), `${livery} ${colour}`).toBe(true);
      }
      expect(look.pinstripe).toBe(ROOMATE_LIVERY_COLOURS.gold);
      expect(look.crown).toBe(ROOMATE_LIVERY_COLOURS.gold);
    }
  });

  it('gives the three lines one name and different tails', () => {
    const fins = new Set(Object.values(ROOMATE_LINES).map((l) => `${l.fin}/${l.belly}`));
    expect(fins.size).toBe(Object.keys(ROOMATE_LINES).length);
  });

  it("pins ROOMATE's gold wings on the cabin crew", () => {
    const wings = WORK_COSTUMES['cabin-crew'].neck;
    expect(wings).toBe('kit-crew-wings');
    const kit = workKitFor(wings ?? '');
    expect(kit?.trim).toBe(ROOMATE_LIVERY_COLOURS.gold);
    expect(kit?.colour).toBe(ROOMATE_LIVERY_COLOURS.indigo);
  });
});
