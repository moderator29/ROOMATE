/**
 * The brand bible's shape, as a zod schema.
 *
 * TypeScript checks the tables when they are written; this checks the
 * things a type cannot: that a tagline is twelve words or fewer, a price is
 * a whole Coin, a colour is a real hex, a mark stays inside its box, an id
 * is kebab case. `brands.test.ts` parses every brand through it, so a hand
 * edit that breaks a rule fails the build instead of reaching a sign.
 *
 * It is also the shape a later brand pack (a country's own chains, as data)
 * is checked against on load, which is why it lives beside the tables and
 * not in the test.
 */

import { z } from 'zod';

const MAX_WORDS = 12;

const words = (text: string): number => text.trim().split(/\s+/u).length;

const shortLine = z
  .string()
  .min(1)
  .refine((text) => words(text) <= MAX_WORDS, `Twelve words or fewer (CLAUDE.md §6).`);

const kebabId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u, 'Kebab-case id');

const hex = z.string().regex(/^#[0-9a-f]{6}$/u, 'Lower-case #rrggbb');

/** A whole Coin in minor units: a price tag never carries a fraction. */
const wholeCoin = z
  .number()
  .int()
  .nonnegative()
  .refine((minor) => minor % 100 === 0, 'A whole Coin');

const slot = z.enum(['primary', 'secondary', 'accent', 'ink', 'paper']);

/** Inside the 100-unit box, with a little room for a ring's stroke. */
const unit = z.number().min(-2).max(102);

const markShape = z.discriminatedUnion('shape', [
  z.object({
    shape: z.literal('circle'),
    cx: unit,
    cy: unit,
    r: z.number().positive(),
    fill: slot,
  }),
  z.object({
    shape: z.literal('ring'),
    cx: unit,
    cy: unit,
    r: z.number().positive(),
    width: z.number().positive(),
    fill: slot,
  }),
  z.object({
    shape: z.literal('rect'),
    x: unit,
    y: unit,
    w: z.number().positive().max(100),
    h: z.number().positive().max(100),
    rx: z.number().nonnegative().optional(),
    rotate: z.number().min(-180).max(180).optional(),
    fill: slot,
  }),
  z.object({
    shape: z.literal('polygon'),
    points: z.array(z.tuple([unit, unit])).min(3),
    fill: slot,
  }),
]);

const minuteOfDay = z.number().int().min(0).max(1439);

const menuLine = z.object({
  id: kebabId,
  name: z
    .string()
    .min(1)
    .refine((text) => words(text) <= 4, 'Four words or fewer'),
  line: shortLine,
  kind: z.enum(['main', 'side', 'drink', 'dessert', 'combo']),
  priceMinor: wholeCoin.refine((minor) => minor > 0, 'Food is never free'),
  contains: z.array(kebabId).min(2).optional(),
});

const serviceLine = z.object({
  id: kebabId,
  name: z
    .string()
    .min(1)
    .refine((text) => words(text) <= 4, 'Four words or fewer'),
  line: shortLine,
  priceMinor: wholeCoin,
  minutes: z.number().int().nonnegative(),
});

const staffRole = z.object({
  id: kebabId,
  title: z.string().min(1),
  count: z.number().int().positive(),
  duty: shortLine,
});

export const BrandSchema = z
  .object({
    id: kebabId,
    name: z.string().min(2).max(24),
    sector: z.enum(['food', 'shop', 'leisure']),
    category: z.string().min(1),
    tagline: shortLine,
    packaging: shortLine,
    interior: shortLine,
    mark: z.object({
      idea: shortLine,
      shapes: z.array(markShape).min(2),
      flat: z.partialRecord(slot, z.enum(['ink', 'ground'])).optional(),
    }),
    palette: z.object({ primary: hex, secondary: hex, accent: hex, ink: hex, paper: hex }),
    signage: z.object({
      kind: z.string().min(1),
      secondary: z.string().min(1).optional(),
      lettering: z.string().min(1),
      letterCase: z.enum(['upper', 'lower', 'title']),
      letters: slot,
      light: z.string().min(1),
      finish: z.enum([
        'timber',
        'brass',
        'black-steel',
        'white-stone',
        'dark-stone',
        'brick',
        'tile',
        'glass',
        'painted',
      ]),
      front: shortLine,
    }),
    format: z.string().min(1),
    district: z.string().min(1),
    hours: z.object({ opens: minuteOfDay, closes: minuteOfDay }),
    staff: z.array(staffRole).min(1),
    uniform: z.object({
      pieces: z.array(z.string().min(1)).min(1),
      main: slot,
      trim: slot,
      note: shortLine,
    }),
    menu: z.array(menuLine).min(1).optional(),
    shelves: z
      .object({
        rules: z
          .array(
            z.object({
              category: z.string().min(1),
              depth: z.number().int().positive(),
              end: z.enum(['cheap', 'dear', 'spread']),
            }),
          )
          .min(1),
        staples: z.array(kebabId).optional(),
        priceMultiplier: z.number().positive().max(2),
      })
      .optional(),
    services: z.array(serviceLine).min(1).optional(),
    vehicles: z.array(z.string().min(1)).min(1).optional(),
    tenants: z.array(kebabId).min(2).optional(),
    venueId: kebabId.optional(),
  })
  .refine(
    (brand) =>
      brand.venueId !== undefined ||
      brand.menu !== undefined ||
      brand.shelves !== undefined ||
      brand.services !== undefined,
    'A brand sells something: a menu, shelves or services',
  );

const finish = z.enum([
  'timber',
  'brass',
  'black-steel',
  'white-stone',
  'dark-stone',
  'brick',
  'tile',
  'glass',
  'painted',
]);

/** A vehicle maker (`makers.ts`): the same rules as a brand, plus its tier. */
export const VehicleMakerSchema = z.object({
  id: kebabId,
  name: z.string().min(2).max(24),
  wheels: z.enum(['four', 'two']),
  tier: z.enum(['affordable', 'middle', 'premium', 'extreme']),
  tagline: shortLine,
  badge: z.object({
    idea: shortLine,
    shapes: z.array(markShape).min(2),
    flat: z.partialRecord(slot, z.enum(['ink', 'ground'])).optional(),
  }),
  palette: z.object({ primary: hex, secondary: hex, accent: hex, ink: hex, paper: hex }),
  segments: z.array(z.string().min(1)).min(1),
  kinds: z.array(z.string().min(1)),
  design: z.object({
    language: shortLine,
    cues: z.array(shortLine).min(3).max(5),
    lights: shortLine,
  }),
  dealership: z.object({ soldAt: z.string().min(1), look: shortLine, finish }),
});
