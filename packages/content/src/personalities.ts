/**
 * Personalities a player picks during character creation.
 *
 * Tuning lives here, never in a screen. `drift` is the per-hour nudge a
 * personality gives a need once the needs system reads it; zero means the
 * personality leaves that need alone. The creation screen only shows the
 * name and the blurb.
 */

export type PersonalityId = 'chill' | 'messy' | 'hustler' | 'nightowl' | 'bossy';

export interface PersonalityDef {
  readonly id: PersonalityId;
  /** Shown on the picker chip. One word where possible. */
  readonly name: string;
  /** One line under the picker. Twelve words or fewer. */
  readonly blurb: string;
  /** Per-hour need drift, in need points. Read by the needs system. */
  readonly drift: {
    readonly energy: number;
    readonly hygiene: number;
    readonly fun: number;
    readonly social: number;
  };
}

export const PERSONALITIES: readonly PersonalityDef[] = [
  {
    id: 'chill',
    name: 'Chill',
    blurb: 'Nothing is urgent. Rent day is a rumour.',
    drift: { energy: 1, hygiene: 0, fun: 1, social: 0 },
  },
  {
    id: 'messy',
    name: 'Messy',
    blurb: 'Leaves a trail. Finds it again later.',
    drift: { energy: 0, hygiene: -2, fun: 1, social: 0 },
  },
  {
    id: 'hustler',
    name: 'Hustler',
    blurb: 'Three jobs, one nap, zero regrets.',
    /*
     * Energy was -2. On top of the need's own 4 a sim hour that is a full
     * bar in under seventeen hours, and the Boss's waking day is sixteen:
     * he reached bedtime on empty every single day, which pinned him in the
     * critical band, made every decision a critical-energy decision and had
     * him sleeping through the afternoon. A personality should colour a day,
     * not spend the whole meter. -1 leaves him the most tired of the three
     * with about twenty points in hand at bedtime.
     */
    drift: { energy: -1, hygiene: 0, fun: -1, social: 1 },
  },
  {
    id: 'nightowl',
    name: 'Night owl',
    blurb: 'Awake at three. Useless at nine.',
    drift: { energy: -1, hygiene: 0, fun: 2, social: 1 },
  },
  {
    /*
     * The Boss Lady's (`docs/design/COMEDY.md` §2): order, respect and the
     * remote. Tidying is how she relaxes, and a flat that will not be run
     * wears her down.
     */
    id: 'bossy',
    name: 'In charge',
    blurb: 'Writes the rota. Nobody asked.',
    drift: { energy: 0, hygiene: 1, fun: -1, social: 1 },
  },
] as const;

/** The pick a player gets before they choose anything. */
export const DEFAULT_PERSONALITY_ID: PersonalityId = 'chill';

export function getPersonality(id: PersonalityId): PersonalityDef {
  const found = PERSONALITIES.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown personality: ${id}`);
  return found;
}
