# 02 — The Country Pack schema

**Design only. Gate 1 completes and is approved first.** No pack exists.

A Country Pack is one versioned JSON document plus one asset bundle. It is the
_only_ place a country difference may live. Nineteen sections. Every
country-specific value carries its provenance, enforced by the schema.

---

## 1. Shape at a glance

```
pack/ng@3.1.0/
  pack.json          the nineteen sections, validated against the schema
  cards.json         the ≈8 KB summary the world map needs
  assets/
    manifest.json    every file, its bytes, its licence, its hash
    meshes/ ...      .glb, meshopt-compressed
    textures/ ...    .ktx2
    audio/ ...       .webm / .mp3
    icons/ ...       .svg
```

`pack.json` and the manifest are the contract. Everything else is referenced
by path and never by a literal in code.

---

## 2. Provenance, made structural

The founder's hard requirement: _every country-specific design decision
carries a source, a source date and a confidence level, and distinguishes a
researched fact from a gameplay adaptation._

A convention would be forgotten by the fourth country. So it is a type.

```ts
// packages/packs/src/provenance.ts  (proposal)
import { z } from 'zod';

/** Where a claim came from. Tier 1 is the founder's named hierarchy. */
export const sourceTierSchema = z.enum([
  'official', // national tourism board, government portal, statistics
  // agency, transport authority, central bank
  'institution', // cultural institution, museum, university, library
  'multilateral', // World Bank, UN Tourism, UNESCO, ILO, WHO
  'press', // established news organisation
  'community', // community-authored reference, local blog, forum
  'studio', // our own invention; requires basis 'invented'
]);

export const sourceSchema = z.object({
  tier: sourceTierSchema,
  /** The publishing body, written out. Not a domain. */
  publisher: z.string().min(2).max(120),
  title: z.string().min(2).max(200),
  url: z.url().optional(),
  /** When the SOURCE was published or last updated. ISO date. */
  publishedOn: z.iso.date().optional(),
  /** When WE read it. Required: a 2019 page read today is not a 2026 fact. */
  accessedOn: z.iso.date(),
  /** Quote or page reference, so a reviewer can find the claim again. */
  locator: z.string().max(300).optional(),
});

export const basisSchema = z.enum([
  'researched', // a sourced fact, used as found
  'adapted', // a sourced fact changed to make a game work
  'invented', // our fiction; no real-world claim is made
]);

export const confidenceSchema = z.enum([
  'high', // two or more independent sources, at least one tier 1, agreeing
  'medium', // one tier-1 source, or two agreeing lower-tier sources
  'low', // one lower-tier source, or sources disagree
  'unknown', // we could not verify; must not ship to players as fact
]);

/**
 * Wraps a value with where it came from. Every country-specific field in a
 * pack uses this. A bare value will not parse.
 */
export function sourced<T extends z.ZodTypeAny>(value: T) {
  return z
    .object({
      value,
      basis: basisSchema,
      confidence: confidenceSchema,
      sources: z.array(sourceSchema),
      /** Required when basis is 'adapted': what it was changed from and why. */
      adaptation: z.string().max(400).optional(),
      /** Required when confidence is 'low' or 'unknown': what is uncertain. */
      caveat: z.string().max(400).optional(),
      /** Set by the review step. A pack cannot publish with unreviewed fields. */
      review: z
        .object({
          reviewedBy: z.string().min(1),
          reviewedOn: z.iso.date(),
          verdict: z.enum(['accepted', 'accepted-with-caveat', 'rejected']),
          note: z.string().max(600).optional(),
        })
        .optional(),
    })
    .superRefine((v, ctx) => {
      if (v.basis !== 'invented' && v.sources.length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'A researched or adapted value needs at least one source.',
        });
      }
      if (v.basis === 'invented' && v.sources.some((s) => s.tier !== 'studio')) {
        ctx.addIssue({ code: 'custom', message: 'An invented value cites only the studio.' });
      }
      if (v.basis === 'adapted' && !v.adaptation) {
        ctx.addIssue({
          code: 'custom',
          message: 'An adapted value must say what it changed and why.',
        });
      }
      if ((v.confidence === 'low' || v.confidence === 'unknown') && !v.caveat) {
        ctx.addIssue({
          code: 'custom',
          message: 'A low-confidence value must state the uncertainty.',
        });
      }
      if (v.confidence === 'high' && v.sources.length < 2) {
        ctx.addIssue({ code: 'custom', message: 'High confidence needs two independent sources.' });
      }
    });
}

export type Sourced<T> = {
  value: T;
  basis: z.infer<typeof basisSchema>;
  confidence: z.infer<typeof confidenceSchema>;
  sources: z.infer<typeof sourceSchema>[];
  adaptation?: string;
  caveat?: string;
  review?: { reviewedBy: string; reviewedOn: string; verdict: string; note?: string };
};
```

Three consequences, all intended:

1. **A pack with an unsourced country claim does not parse.** The publish step
   in CI runs the same parse the game runs. There is no route around it.
2. **The game can show its working.** Every pack-driven fact in the game can
   carry an information button that shows the source, the date and the
   confidence. That turns the research burden into a visible feature rather
   than invisible cost, and it is honest with players.
3. **`unknown` confidence cannot be presented as fact.** The renderer refuses
   to show it as a statement; the admin panel lists it as an outstanding
   research task.

Values that are _not_ country-specific — the global item catalogue, the UI
tokens, the raccoon meshes — are plain, unwrapped values. Wrapping those would
be noise.

---

## 3. The nineteen sections

Sections 1 to 13 cover the founder's own table (image `docs/refs/global/09`).
Sections 14 to 19 are additions this document proposes, and are marked.

| #   | Section                         | Key              | What it holds                                         |
| --- | ------------------------------- | ---------------- | ----------------------------------------------------- |
| 1   | Identity                        | `identity`       | Ids, names, region, emblem, status, maintainers       |
| 2   | Cities                          | `cities`         | Major cities, their status, climate, price index      |
| 3   | Neighbourhoods                  | `neighbourhoods` | Districts inside each city, their character           |
| 4   | Housing                         | `housing`        | Dwelling types, tenure, costs, who you live with      |
| 5   | Food and drink                  | `food`           | Dishes, meals of the day, markets, eating out         |
| 6   | Clothing                        | `clothing`       | Everyday wear, workwear, occasion dress, weather wear |
| 7   | Transport                       | `transport`      | Modes, how you pay, typical commute, intercity        |
| 8   | Work                            | `work`           | Common jobs, hours, pay bands, workplace types        |
| 9   | Money and prices                | `money`          | Local unit for flavour, price index, typical basket   |
| 10  | Language                        | `language`       | Languages, greetings, courtesy, dialogue flavour      |
| 11  | Social life                     | `social`         | Where people meet, customs, what is rude, hosting     |
| 12  | Calendar                        | `calendar`       | Public holidays, festivals, seasons, school year      |
| 13  | Architecture                    | `architecture`   | Building forms, materials, street furniture, palette  |
| 14  | Daily rhythm _(proposed)_       | `rhythm`         | Hour-by-hour: when people wake, eat, work, go out     |
| 15  | Regional diversity _(proposed)_ | `regions`        | Named regions and how they differ from each other     |
| 16  | Arrival _(proposed)_            | `arrival`        | The fictional entry flow: airport style, document set |
| 17  | Soundscape _(proposed)_         | `sound`          | Ambience, music mood, street noise, traffic character |
| 18  | Assets _(proposed)_             | `assets`         | The manifest: meshes, textures, audio, licences       |
| 19  | Provenance _(proposed)_         | `provenance`     | Pack-level research record, reviewers, open questions |

Section 15 exists because the founder called it out specifically: _"Countries
also contain different regions, cities, communities and lifestyles. The game
should represent that diversity."_ Making it a separate required section means
a pack cannot be approved while it describes a country as one thing.

---

## 4. The schema, section by section

Abbreviated: field names and types are complete, the zod boilerplate is not
repeated. `S<T>` means `sourced(T)`.

```ts
// 1. Identity
export const identitySchema = z.object({
  countryId: z.string().regex(/^[a-z]{2}$/), // ISO 3166-1 alpha-2, lowercase
  schemaVersion: z.literal(1),
  packVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  /** English name and the endonym(s). Both sourced. */
  name: z.object({ en: z.string(), local: z.array(S(z.string())) }),
  region: z.enum(['africa', 'europe', 'asia', 'north-america', 'south-america', 'oceania']),
  /** A flag is political. We use a neutral emblem: a colour pair + motif id. */
  emblem: z.object({ primary: hexColour, secondary: hexColour, motif: z.string() }),
  status: z.enum(['listed', 'preview', 'open', 'retired']),
  maintainers: z.array(z.string()),
  updatedOn: z.iso.date(),
});

// 2. Cities
export const citySchema = z.object({
  cityId: z.string().regex(/^[a-z0-9-]+$/),
  name: z.object({ en: z.string(), local: S(z.string()).optional() }),
  status: z.enum(['listed', 'preview', 'open']),
  /** For the world map pin. Not used for anything that claims accuracy. */
  mapPin: z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }),
  population: S(
    z.object({ value: z.number().int(), basis: z.enum(['city', 'urban', 'metro', 'state']) }),
  ),
  climate: S(
    z.object({
      band: z.enum(['tropical', 'arid', 'temperate', 'continental', 'polar', 'highland']),
      seasons: z.array(
        z.object({
          id: z.string(),
          fromMonth: z.number().int().min(1).max(12),
          toMonth: z.number().int().min(1).max(12),
          tempBand: z.enum(['cold', 'cool', 'mild', 'warm', 'hot']),
          rain: z.enum(['dry', 'showers', 'wet', 'monsoon']),
        }),
      ),
    }),
  ),
  /** 1.00 is the global baseline. Drives rent, food, transport, wages together. */
  priceIndex: S(z.number().min(0.1).max(5)),
  wageIndex: S(z.number().min(0.1).max(5)),
  neighbourhoodIds: z.array(z.string()).min(1),
});
export const citiesSchema = z.array(citySchema).min(1).max(12);

// 3. Neighbourhoods
export const neighbourhoodSchema = z.object({
  neighbourhoodId: z.string(),
  cityId: z.string(),
  name: z.object({ en: z.string(), local: S(z.string()).optional() }),
  character: S(
    z.enum([
      'old-town',
      'residential',
      'high-rise',
      'market',
      'student',
      'industrial',
      'waterfront',
      'suburban',
      'nightlife',
      'institutional',
    ]),
  ),
  density: S(z.enum(['low', 'medium', 'high', 'very-high'])),
  rentMultiplier: S(z.number().min(0.2).max(4)),
  /** Which of the twenty world-area types exist here. See 12-WORLD-AREAS.md. */
  venueTypes: z.array(z.string()).min(1),
  palette: z.object({
    ground: hexColour,
    facade: hexColour,
    accent: hexColour,
    roof: hexColour,
    foliage: hexColour,
  }),
  status: z.enum(['listed', 'preview', 'open']),
});

// 4. Housing
export const housingSchema = z.object({
  dwellings: z
    .array(
      S(
        z.object({
          id: z.string(),
          label: z.string(),
          rooms: z.number().int().min(1).max(10),
          typicalOccupants: z.number().int().min(1).max(12),
          tenure: z.enum(['rent', 'own', 'family', 'employer', 'student']),
          /** Coins per sim-week at priceIndex 1.00; the city index scales it. */
          baseRent: z.number().int().min(0),
          venueTemplateId: z.string(), // which interior layout it uses
        }),
      ),
    )
    .min(1),
  /** Up-front costs, as a multiple of one period's rent. Varies enormously. */
  moveInCost: S(
    z.object({
      deposit: z.number(),
      upfrontNonRefundable: z.number(),
      agentFee: z.number(),
      guarantorRequired: z.boolean(),
    }),
  ),
  sharing: S(z.object({ common: z.boolean(), whoWith: z.array(z.string()), note: z.string() })),
  utilities: z.array(
    S(
      z.object({
        id: z.string(),
        label: z.string(),
        weeklyCost: z.number().int(),
        reliability: z.enum(['steady', 'variable', 'unreliable']),
      }),
    ),
  ),
});

// 5. Food and drink
export const foodSchema = z.object({
  dishes: z
    .array(
      S(
        z.object({
          id: z.string(),
          name: z.string(),
          romanised: z.string().optional(),
          kind: z.enum([
            'staple',
            'street',
            'home',
            'celebration',
            'breakfast',
            'drink',
            'snack',
            'sweet',
          ]),
          region: z.string().optional(), // ties a dish to a region, not a whole country
          price: z.number().int(),
          prepMinutes: z.number().int(),
          needEffect: z.record(z.string(), z.number()), // hunger, mood, energy
          meshRef: z.string(),
          iconRef: z.string(),
        }),
      ),
    )
    .min(8),
  meals: z.array(
    S(
      z.object({
        id: z.string(),
        label: z.string(),
        typicalHour: z.number().min(0).max(23),
        typicalDishIds: z.array(z.string()),
      }),
    ),
  ),
  shopping: z.array(
    S(
      z.object({
        id: z.string(),
        venueType: z.string(),
        label: z.string(),
        priceMultiplier: z.number(),
      }),
    ),
  ),
});

// 6. Clothing  7. Transport  8. Work  9. Money  — same pattern
export const clothingSchema = z.object({
  everyday: z.array(S(garmentSchema)).min(4),
  work: z.array(S(garmentSchema)),
  occasion: z.array(S(garmentSchema)),
  weather: z.array(S(garmentSchema)),
  /** Which garments belong to which region, so one look is not the country. */
  regionalNote: S(z.string()),
});

export const transportSchema = z.object({
  modes: z
    .array(
      S(
        z.object({
          id: z.string(),
          label: z.string(),
          kind: z.enum([
            'walk',
            'cycle',
            'bus',
            'rapid-bus',
            'metro',
            'train',
            'tram',
            'taxi',
            'ride-hail',
            'shared-van',
            'motorcycle-taxi',
            'ferry',
            'car',
          ]),
          fare: z.number().int(),
          speedKph: z.number(),
          reliability: z.enum(['steady', 'variable', 'unreliable']),
          payWith: z.enum(['cash', 'card', 'stored-value', 'app', 'pass']),
          meshRef: z.string(),
        }),
      ),
    )
    .min(3),
  typicalCommuteMinutes: S(z.number().int()),
  intercity: z.array(S(z.object({ id: z.string(), kind: z.string(), label: z.string() }))),
});

export const workSchema = z.object({
  jobs: z
    .array(
      S(
        z.object({
          id: z.string(),
          label: z.string(),
          sector: z.enum([
            'food',
            'retail',
            'transport',
            'office',
            'care',
            'trades',
            'creative',
            'education',
            'tech',
            'agriculture',
            'hospitality',
            'informal',
          ]),
          shiftHours: z.number(),
          payPerShift: z.number().int(),
          entry: z.enum(['none', 'short-training', 'qualification', 'licence']),
          venueType: z.string(),
        }),
      ),
    )
    .min(6),
  workWeek: S(
    z.object({ days: z.number(), typicalStartHour: z.number(), typicalEndHour: z.number() }),
  ),
  /** Pay realism anchor. Never shown as a real wage; scales the coin band. */
  wageAnchor: S(z.object({ note: z.string(), index: z.number() })),
});

export const moneySchema = z.object({
  /** Flavour only. The ledger is always coins. See 01-ARCHITECTURE §4.6. */
  localUnit: S(
    z.object({ name: z.string(), symbol: z.string(), minorName: z.string().optional() }),
  ),
  priceBasket: z
    .array(S(z.object({ id: z.string(), label: z.string(), coins: z.number().int() })))
    .min(6),
  paymentHabits: S(
    z.object({ cash: z.number(), card: z.number(), mobile: z.number(), transfer: z.number() }),
  ), // shares, 0..1, summing to ~1
});

// 10. Language
export const languageSchema = z.object({
  languages: z
    .array(
      S(
        z.object({
          id: z.string(),
          name: z.string(),
          role: z.enum(['official', 'national', 'widely-spoken', 'regional', 'liturgical']),
          whereSpoken: z.string(),
        }),
      ),
    )
    .min(1),
  greetings: z
    .array(
      S(
        z.object({
          id: z.string(),
          language: z.string(),
          text: z.string(),
          romanised: z.string().optional(),
          gloss: z.string(),
          register: z.enum(['casual', 'polite', 'formal', 'elder']),
          timeOfDay: z.enum(['any', 'morning', 'afternoon', 'evening', 'night']),
        }),
      ),
    )
    .min(3),
  courtesy: z.array(S(z.object({ id: z.string(), text: z.string(), gloss: z.string() }))),
  /** How a raccoon's speech bubbles read. Never a comedy accent. */
  dialogueFlavour: S(z.object({ note: z.string(), avoid: z.array(z.string()) })),
});

// 11. Social life
export const socialSchema = z.object({
  hangouts: z
    .array(
      S(
        z.object({
          id: z.string(),
          venueType: z.string(),
          label: z.string(),
          typicalHour: z.number(),
          groupSize: z.number().int(),
        }),
      ),
    )
    .min(4),
  customs: z
    .array(
      S(
        z.object({
          id: z.string(),
          label: z.string(),
          context: z.enum([
            'greeting',
            'hosting',
            'eating',
            'gift',
            'punctuality',
            'queueing',
            'noise',
          ]),
          description: z.string(),
        }),
      ),
    )
    .min(4),
  hosting: S(z.object({ note: z.string(), bringsGift: z.boolean(), shoesOff: z.boolean() })),
  /** Things a player could do that would be rude here. Drives reactions. */
  frictions: z.array(S(z.object({ id: z.string(), action: z.string(), reaction: z.string() }))),
});

// 12. Calendar
export const calendarSchema = z.object({
  publicHolidays: z
    .array(
      S(
        z.object({
          id: z.string(),
          name: z.string(),
          rule: z.discriminatedUnion('kind', [
            z.object({ kind: z.literal('fixed'), month: z.number().int(), day: z.number().int() }),
            z.object({
              kind: z.literal('nth-weekday'),
              month: z.number().int(),
              weekday: z.number().int(),
              nth: z.number().int(),
            }),
            z.object({ kind: z.literal('observed'), note: z.string() }), // moon-sighted, equinox, etc.
          ]),
          substituteDay: z.boolean(),
          inGameEffect: z.enum(['shops-shut', 'transport-light', 'festival', 'family-day', 'none']),
        }),
      ),
    )
    .min(3),
  festivals: z.array(
    S(
      z.object({
        id: z.string(),
        name: z.string(),
        region: z.string().optional(),
        monthHint: z.number().int().optional(),
        eventTemplateId: z.string(),
      }),
    ),
  ),
  schoolYear: S(z.object({ startsMonth: z.number().int(), termBreaks: z.array(z.string()) })),
});

// 13. Architecture  14. Rhythm  15. Regions  16. Arrival  17. Sound
export const architectureSchema = z.object({
  buildingForms: z
    .array(
      S(
        z.object({
          id: z.string(),
          label: z.string(),
          storeys: z.tuple([z.number(), z.number()]),
          roof: z.string(),
          wallMaterial: z.string(),
          meshKitRef: z.string(),
        }),
      ),
    )
    .min(3),
  streetFurniture: z.array(S(z.object({ id: z.string(), label: z.string(), meshRef: z.string() }))),
  interiorNotes: S(z.string()),
  palette: z.object({
    wall: hexColour,
    roof: hexColour,
    ground: hexColour,
    trim: hexColour,
    accent: hexColour,
  }),
});

export const rhythmSchema = z.object({
  /** 24 entries, one per hour: what the street looks like and who is about. */
  hours: z
    .array(
      S(
        z.object({
          hour: z.number().int().min(0).max(23),
          crowd: z.enum(['empty', 'quiet', 'busy', 'packed']),
          activity: z.string(),
          lightMood: z.enum(['dark', 'dawn', 'bright', 'golden', 'dusk']),
        }),
      ),
    )
    .length(24),
  weekendDiffers: S(z.boolean()),
  restDays: S(z.array(z.number().int().min(0).max(6))),
});

export const regionsSchema = z
  .array(
    S(
      z.object({
        regionId: z.string(),
        name: z.string(),
        /** What is genuinely different here: food, language, climate, building style. */
        differsBy: z
          .array(
            z.enum([
              'language',
              'food',
              'climate',
              'architecture',
              'work',
              'clothing',
              'music',
              'calendar',
              'transport',
            ]),
          )
          .min(1),
        summary: z.string().max(600),
        cityIds: z.array(z.string()),
      }),
    ),
  )
  .min(2); // a pack describing a country as one thing cannot publish

export const arrivalSchema = z.object({
  /** All of this is FICTION. See 08-EMBASSY-AND-IMMIGRATION.md. */
  airportStyle: S(
    z.object({
      scale: z.enum(['small', 'medium', 'large', 'hub']),
      meshKitRef: z.string(),
      signageMotif: z.string(),
    }),
  ),
  entrySteps: z
    .array(
      z.enum([
        'arrival-hall',
        'document-desk',
        'biometrics-bay',
        'questions',
        'baggage',
        'declaration',
        'exit',
      ]),
    )
    .min(3),
  /** Invented category names only. The validator rejects real ones. */
  documentTypes: z
    .array(
      z.object({
        id: z.string(),
        inventedName: z.string(),
        purpose: z.enum(['visit', 'study', 'work', 'family', 'transit', 'event']),
        staySimDays: z.number().int(),
        extendable: z.boolean(),
      }),
    )
    .min(1),
  strictness: z.number().min(0).max(1), // drives question count, not approval odds
});

export const soundSchema = z.object({
  ambience: z
    .array(S(z.object({ id: z.string(), context: z.string(), audioRef: z.string() })))
    .min(2),
  musicMood: S(z.object({ note: z.string(), tempoBand: z.enum(['slow', 'mid', 'up']) })),
  /** Never a real song, never a national anthem, never a recognisable riff. */
  avoid: z.array(z.string()),
});

// 18. Assets
export const assetsSchema = z.object({
  manifest: z.array(
    z.object({
      path: z.string(),
      bytes: z.number().int(),
      sha256: z.string().length(64),
      kind: z.enum(['mesh', 'texture', 'audio', 'icon', 'font', 'data']),
      licence: z.enum(['CC0', 'CC-BY', 'studio-original', 'commissioned']),
      author: z.string(),
      sourceUrl: z.url().optional(),
      addedOn: z.iso.date(),
    }),
  ),
  budget: z.object({
    totalBytes: z.number().int(),
    meshBytes: z.number().int(),
    textureBytes: z.number().int(),
    audioBytes: z.number().int(),
  }),
});

// 19. Provenance (pack level)
export const packProvenanceSchema = z.object({
  researchedBy: z.array(z.string()).min(1),
  researchStartedOn: z.iso.date(),
  lastReviewedOn: z.iso.date(),
  reviewers: z
    .array(
      z.object({
        name: z.string(),
        role: z.string(),
        relationshipToCountry: z.enum(['lives-there', 'from-there', 'academic', 'none']),
      }),
    )
    .min(1),
  /** Counts the validator computes and refuses to let drift. */
  confidenceSummary: z.object({
    high: z.number().int(),
    medium: z.number().int(),
    low: z.number().int(),
    unknown: z.number().int(),
  }),
  openQuestions: z.array(z.object({ id: z.string(), question: z.string(), blocking: z.boolean() })),
  changeLog: z
    .array(z.object({ version: z.string(), on: z.iso.date(), by: z.string(), summary: z.string() }))
    .min(1),
});

export const countryPackSchema = z.object({
  identity: identitySchema,
  cities: citiesSchema,
  neighbourhoods: z.array(neighbourhoodSchema).min(1),
  housing: housingSchema,
  food: foodSchema,
  clothing: clothingSchema,
  transport: transportSchema,
  work: workSchema,
  money: moneySchema,
  language: languageSchema,
  social: socialSchema,
  calendar: calendarSchema,
  architecture: architectureSchema,
  rhythm: rhythmSchema,
  regions: regionsSchema,
  arrival: arrivalSchema,
  sound: soundSchema,
  assets: assetsSchema,
  provenance: packProvenanceSchema,
});
export type CountryPack = z.infer<typeof countryPackSchema>;
```

---

## 5. Validation beyond the types

`tools/packs validate` runs the parse and then eight checks the type system
cannot express. All eight block publication.

| Check                    | Why                                                                                                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Real-name guard**      | `arrival.documentTypes[].inventedName` is matched against a deny-list of real visa category names and real government body names. A match fails the build. (`08`)                                          |
| **Stereotype guard**     | Every `regions` entry must list at least one `differsBy`, and at least two regions must differ on different axes. A pack where all regions differ only by `food` fails, because that is the postcard view. |
| **Diversity floor**      | `food.dishes` must carry at least three distinct `region` values, or an explicit `caveat` saying why the country's food is genuinely uniform.                                                              |
| **Confidence floor**     | A pack may publish at status `open` only if ≥ 70 % of sourced fields are `high` or `medium`, zero are `unknown`, and no `openQuestion` is `blocking`. `preview` allows 50 %.                               |
| **Source freshness**     | Any economic or transport value whose newest source `accessedOn` is more than 18 months old is flagged stale and the pack drops to `preview`.                                                              |
| **Reviewer rule**        | At least one reviewer with `relationshipToCountry` of `lives-there` or `from-there`. A pack reviewed only by outsiders cannot reach `open`.                                                                |
| **Asset budget**         | `assets.budget` against the per-city ceilings in `01-ARCHITECTURE §4.12`.                                                                                                                                  |
| **Licence completeness** | Every manifest entry has a licence and an author; CC-BY entries have a `CREDITS.md` line.                                                                                                                  |

The reviewer rule is the one that costs money. It is also the one that
prevents the failure mode the founder is most worried about, and I would not
drop it. Budget for it in `16-RISKS.md`.

---

## 6. Authoring, versioning, publishing

**Authoring.** Packs are written in the admin panel (`11`), not by hand. The
panel is a form per section, each field showing its provenance box alongside
the value, with the source fields required before the save button enables.
A researcher can also work in a spreadsheet export and re-import; the importer
runs the same validator.

**Versioning.** Semantic, per pack.

- **Patch** (`3.1.0 → 3.1.1`): a typo, a better source, a confidence change.
  No gameplay effect. Clients pick it up on next load.
- **Minor** (`3.1.0 → 3.2.0`): new content — a dish, a neighbourhood, a job.
  Additive. Safe for a player mid-journey.
- **Major** (`3.1.0 → 4.0.0`): something removed or re-identified — a city
  retired, an item id reused, a venue template changed. Requires a migration
  note and is **never** applied to a player mid-journey; they finish on the
  version they departed on.

`identity.schemaVersion` is separate and belongs to the _schema_, not the
pack. A schema bump means every pack is re-validated and possibly migrated by
a codemod in `tools/packs`.

**Publishing.** Draft → review → approval → publish → rollback (`11`). Publish
writes `pack/{country}@{version}/` immutably and updates one pointer file,
`registry.json`, mapping each country to its live version. Rollback edits the
pointer. Nothing is ever overwritten in place, so a rollback cannot race a
download.

**Pinning.** A running game session pins the pack version it started with. A
player flying to Tokyo gets the version live at the moment of booking, and
keeps it until they leave. That prevents a mid-flight publish from changing
the destination under them.

---

## 7. Loading a pack at runtime without shipping a hundred

```ts
// apps/client/src/packs/loader.ts  (proposal)
export interface PackIndex {
  // ≈400 KB, cached, covers all 100
  readonly generatedOn: string;
  readonly cards: readonly PackCard[];
}
export interface PackCard {
  // ≈8 KB each: what the world map needs
  readonly countryId: CountryId;
  readonly name: string;
  readonly region: string;
  readonly status: 'listed' | 'preview' | 'open';
  readonly emblem: { primary: string; secondary: string; motif: string };
  readonly cities: readonly { cityId: string; name: string; status: string; mapPin: LatLon }[];
  readonly thumbnail: string;
  readonly live: PackRef;
}
```

The sequence, on a phone:

1. **Boot** — nothing country-specific loads. Same first load as Gate 1.
2. **Open the world map** — fetch `index.json` once, cache it in the Cache API
   with the generation date as the key. ≈400 KB, gzip, one request.
3. **Tap a country** — fetch that country's `cards.json` detail if needed.
   Still kilobytes. The destination card, the city list and the price feel are
   all here.
4. **Commit to travelling** — now fetch `pack.json` (≈200–600 KB) and begin
   the city asset bundle. The _flight is the loading screen_: departure,
   boarding and cruise give two to four minutes of real gameplay while 10–20
   MB downloads with a visible progress strip.
5. **Arrive** — the bundle is in the Cache API, keyed by `ref.digest`. A
   second visit is instant. An eviction policy keeps the three most recent
   cities plus the home city, and tells the player before it clears one.

If the download fails, the player is not stranded: the flight holds at cruise
with an in-fiction "circling" state, a retry, and after three failures a
return to the origin with a full refund. No dead end, ever.

**Server side**, the same registry is fetched at process start and on a
webhook from the publish step, parsed once, cached in memory, and shared by
every room on that process. A room's `Ruleset` is derived once at room
creation. Pack parsing never happens inside a tick.
