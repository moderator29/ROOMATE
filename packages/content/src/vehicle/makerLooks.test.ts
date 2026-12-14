/**
 * Every maker in the brand bible has one look, and nothing a player reads on
 * a vehicle is a real car company.
 *
 * This file names real makers and real model names on purpose, in order to
 * forbid them: it is the guard the vehicle design's acceptance test 8 asks
 * for ("no real car maker, model or badge anywhere"). It checks the brand
 * bible's maker names, every paint name and every model name. Nothing here
 * reaches a player.
 */

import { describe, expect, it } from 'vitest';
import { VEHICLE_MAKERS } from '../brands/makers.js';
import { MAKER_LOOKS, makerLook } from './makerLooks.js';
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
  'dart',
  'ridgeline',
];

const words = (text: string): string => ` ${text.toLowerCase().replace(/[^a-z]+/g, ' ')} `;

describe('maker looks', () => {
  it('give every maker in the brand bible exactly one look, and no other', () => {
    expect(MAKER_LOOKS.map((l) => l.id).sort()).toEqual(VEHICLE_MAKERS.map((m) => m.id).sort());
  });

  it('offer paints as hex colours, with no premium paint on an entry maker', () => {
    for (const look of MAKER_LOOKS) {
      expect(look.paints.length, look.id).toBeGreaterThanOrEqual(4);
      for (const paint of look.paints) expect(paint.hex).toMatch(/^#[0-9a-f]{6}$/);
      if (look.tier === 'entry')
        expect(
          look.paints.some((p) => p.premium),
          look.id,
        ).toBe(false);
    }
  });

  it('lacquer premium and extreme makers, and leave affordable ones plain', () => {
    for (const maker of VEHICLE_MAKERS) {
      const tier = makerLook(maker.id).tier;
      if (maker.tier === 'affordable') expect(tier).toBe('entry');
      if (maker.tier === 'premium' || maker.tier === 'extreme') expect(tier).toBe('high');
    }
  });

  it('list only models that exist, made by them', () => {
    for (const look of MAKER_LOOKS) {
      for (const id of look.lineup) expect(designById(id)?.maker, id).toBe(look.id);
    }
    for (const design of VEHICLE_DESIGNS) {
      expect(makerLook(design.maker).lineup, design.id).toContain(design.id);
    }
  });

  it('borrow no real maker or model name, whole or in part', () => {
    const ours = [
      ...VEHICLE_MAKERS.map((m) => m.name),
      ...MAKER_LOOKS.flatMap((l) => l.paints.map((p) => p.name)),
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
