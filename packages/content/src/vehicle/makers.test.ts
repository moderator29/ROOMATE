/**
 * The maker family holds together, and none of it is a real car company.
 *
 * This file names real makers and real model names on purpose, in order to
 * forbid them: it is the guard the vehicle design's acceptance test 8 asks
 * for ("no real car maker, model or badge anywhere"). Nothing here reaches
 * a player.
 */

import { describe, expect, it } from 'vitest';
import { VEHICLE_MAKERS, makerById, type MakerId } from './makers.js';
import { VEHICLE_DESIGNS, designById } from './models/index.js';

/** Real car, van, bus and motorbike makers. Whole names, lower case. */
const REAL_MAKERS = [
  'abarth',
  'acura',
  'alfa romeo',
  'alpine',
  'aston martin',
  'audi',
  'bentley',
  'bmw',
  'bugatti',
  'buick',
  'byd',
  'cadillac',
  'chery',
  'chevrolet',
  'chrysler',
  'citroen',
  'cupra',
  'dacia',
  'daewoo',
  'daihatsu',
  'datsun',
  'dodge',
  'ducati',
  'ferrari',
  'fiat',
  'fisker',
  'ford',
  'geely',
  'genesis',
  'gmc',
  'harley',
  'holden',
  'honda',
  'hummer',
  'hyundai',
  'infiniti',
  'isuzu',
  'iveco',
  'jaguar',
  'jeep',
  'kawasaki',
  'kia',
  'koenigsegg',
  'ktm',
  'lada',
  'lamborghini',
  'lancia',
  'land rover',
  'lexus',
  'lincoln',
  'lotus',
  'lucid',
  'man',
  'maserati',
  'maybach',
  'mazda',
  'mclaren',
  'mercedes',
  'mini',
  'mitsubishi',
  'nio',
  'nissan',
  'opel',
  'pagani',
  'peugeot',
  'polestar',
  'pontiac',
  'porsche',
  'proton',
  'ram',
  'renault',
  'rivian',
  'rolls royce',
  'rover',
  'saab',
  'scania',
  'seat',
  'skoda',
  'smart',
  'subaru',
  'suzuki',
  'tata',
  'tesla',
  'toyota',
  'triumph',
  'vauxhall',
  'vespa',
  'volkswagen',
  'volvo',
  'yamaha',
  'velocette',
  'piaggio',
  'royal enfield',
];

/** Real model names close to the words a maker might reach for. */
const REAL_MODELS = [
  'phantom',
  'ghost',
  'wraith',
  'continental',
  'crown',
  'century',
  'legend',
  'senator',
  'diplomat',
  'consul',
  'envoy',
  'ambassador',
  'regal',
  'royale',
  'statesman',
  'meridian',
  'aria',
  'sable',
  'aurelia',
  'atlas',
  'kodiak',
  'tundra',
  'ascent',
  'basalt',
  'corsa',
  'strada',
  'porter',
  'tico',
  'mira',
  'carryall',
  'zenith',
  'apex',
];

const words = (text: string): string => ` ${text.toLowerCase().replace(/[^a-z]+/g, ' ')} `;

describe('the six vehicle makers', () => {
  it('are six, each with its own id, name and mark', () => {
    expect(VEHICLE_MAKERS).toHaveLength(6);
    expect(new Set(VEHICLE_MAKERS.map((m) => m.id)).size).toBe(6);
    expect(new Set(VEHICLE_MAKERS.map((m) => m.name)).size).toBe(6);
    for (const maker of VEHICLE_MAKERS) expect(maker.mark.length).toBeGreaterThan(0);
  });

  it('draw every mark inside the unit square', () => {
    for (const maker of VEHICLE_MAKERS) {
      for (const shape of maker.mark) {
        for (const [x, y] of [shape.outer, ...(shape.holes ?? [])].flat()) {
          expect(x, maker.id).toBeGreaterThanOrEqual(0);
          expect(x, maker.id).toBeLessThanOrEqual(1);
          expect(y, maker.id).toBeGreaterThanOrEqual(0);
          expect(y, maker.id).toBeLessThanOrEqual(1);
        }
        expect(shape.outer.length, maker.id).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('are found by id', () => {
    const ids: MakerId[] = ['solenne', 'torvane', 'ironbark', 'oriel', 'ostler', 'kavra'];
    for (const id of ids) expect(makerById(id).id).toBe(id);
  });

  it('offer paints as hex colours, with no premium paint on an entry maker', () => {
    for (const maker of VEHICLE_MAKERS) {
      expect(maker.paints.length, maker.id).toBeGreaterThanOrEqual(4);
      for (const paint of maker.paints) expect(paint.hex).toMatch(/^#[0-9a-f]{6}$/);
      if (maker.tier === 'entry')
        expect(
          maker.paints.some((p) => p.premium),
          maker.id,
        ).toBe(false);
    }
  });

  it('keep taglines to twelve words', () => {
    for (const maker of VEHICLE_MAKERS) {
      expect(maker.tagline.split(/\s+/).length, maker.id).toBeLessThanOrEqual(12);
    }
  });

  it('list only models that exist, made by them', () => {
    for (const maker of VEHICLE_MAKERS) {
      for (const id of maker.lineup) expect(designById(id)?.maker, id).toBe(maker.id);
    }
    for (const design of VEHICLE_DESIGNS) {
      expect(makerById(design.maker).lineup, design.id).toContain(design.id);
    }
  });

  it('borrow no real maker or model name, whole or in part', () => {
    const ours = [
      ...VEHICLE_MAKERS.flatMap((m) => [m.name, ...m.paints.map((p) => p.name)]),
      ...VEHICLE_DESIGNS.map((d) => d.name),
    ];
    const hits: string[] = [];
    for (const name of ours) {
      const text = words(name);
      for (const real of [...REAL_MAKERS, ...REAL_MODELS]) {
        if (text.includes(` ${real} `)) hits.push(`${name} is ${real}`);
      }
      for (const real of REAL_MAKERS) {
        const squashed = real.replace(/ /g, '');
        if (squashed.length >= 4 && name.toLowerCase().includes(squashed)) {
          hits.push(`${name} contains ${real}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
