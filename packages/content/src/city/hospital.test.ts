import { describe, expect, it } from 'vitest';
import {
  MEDICINES,
  MEND,
  MEND_COPY,
  MEND_DESK_ID,
  MEND_DOOR_ID,
  MEND_PHARMACY_ID,
  MEND_STAFF,
  THE_MEND,
} from './hospital.js';
import { HOSPITAL, SEED_PLACES } from './places.js';
import { INTERIORS, portalsAt, PORTALS } from '../building/index.js';
import { THE_MEND_PLACE } from '../life/illness.js';
import { MARKET_ROW } from './market-row.js';

/** Every line a player can read in the Mend. */
function everyLine(): string[] {
  const staff = Object.values(MEND_STAFF).flatMap((one) => [
    ...one.lines.greeting,
    ...one.lines.farewell,
  ]);
  const copy = [
    ...Object.values(MEND_COPY).flatMap((value: unknown) =>
      typeof value === 'string' ? [value] : [],
    ),
    ...Object.values(MEND_COPY.refusal),
    ...Object.values(MEND_COPY.bill),
  ];
  return [
    ...staff,
    ...copy,
    ...MEND.tiers.map((tier) => tier.line),
    ...MEDICINES.flatMap((medicine) => [medicine.name, medicine.line]),
  ];
}

describe('the Mend, as data', () => {
  it('stands on the map, walks in from the street and has a way back out', () => {
    expect(INTERIORS[HOSPITAL]).toBe(THE_MEND);
    expect(SEED_PLACES.find((place) => place.id === HOSPITAL)?.status).toBe('open');
    const out = portalsAt(HOSPITAL);
    expect(out.map((portal) => portal.objectId)).toContain(MEND_DOOR_ID);
    expect(PORTALS.some((portal) => portal.to === HOSPITAL && portal.objectId === 'the-mend')).toBe(
      true,
    );
    expect(MARKET_ROW.landmarks.some((landmark) => landmark.place === HOSPITAL)).toBe(true);
  });

  it('is the place the illness chapter sends people', () => {
    expect(THE_MEND_PLACE).toBe(HOSPITAL);
  });

  it('gives the desk, the counter and the door somewhere to stand', () => {
    for (const id of [MEND_DESK_ID, MEND_PHARMACY_ID, MEND_DOOR_ID]) {
      const object = THE_MEND.objects.find((candidate) => candidate.id === id);
      expect(object?.interactAt, id).toBeDefined();
    }
  });

  it('keeps every object inside its own walls', () => {
    for (const object of THE_MEND.objects) {
      expect(object.x, object.id).toBeGreaterThanOrEqual(0);
      expect(object.x, object.id).toBeLessThanOrEqual(THE_MEND.width);
      expect(object.z, object.id).toBeGreaterThanOrEqual(0);
      expect(object.z, object.id).toBeLessThanOrEqual(THE_MEND.depth);
    }
  });

  it('uses every cell of the founder’s clinic kit', () => {
    const kinds = new Set(THE_MEND.objects.map((object) => object.kind));
    for (const kind of [
      'reception-desk',
      'exam-bed',
      'exam-stool',
      'ward-curtain',
      'monitor-cart',
      'wheelchair',
      'drip-stand',
      'medicine-cabinet',
      'first-aid-case',
      'supply-trolley',
      'pill-bottle',
      'thermometer',
      'syringe',
      'stethoscope',
      'sanitiser',
      'hospital-bed',
      'weighing-scales',
      'pedal-bin',
      'waiting-bench',
    ] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
  });

  it('writes every line in twelve words or fewer, plainly, with no money symbol', () => {
    for (const line of everyLine()) {
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
      expect(line, line).not.toMatch(/[\u0024\u20ac\u00a3\u00a5\u20a6\u20b9]/u);
      expect(line, line).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(line.toLowerCase(), line).not.toMatch(/\bcross\b|coming soon|lorem/);
    }
  });

  it('prices the free list at nothing and the quick way at something', () => {
    const [quick, free] = MEND.tiers;
    expect(quick.priceMinor).toBeGreaterThan(0);
    expect(free.priceMinor).toBe(0);
    expect(free.waitMinutes.min).toBeGreaterThan(quick.waitMinutes.max);
  });
});
