/**
 * Who the people on the street are.
 *
 * A citizen is an identity, not a simulation: a role, a personality, a look
 * and five places they have reason to be. All of it is a pure function of
 * the district's seed and the citizen's index, which is the property the
 * whole tiered design leans on — a person walking in from the far tier is
 * not created when they come near, they were always this person, and the
 * near tier simply starts thinking for them.
 *
 * Seeded throughout: no `Math.random`, no clock.
 */

import {
  PERSON_SCALE,
  CITIZEN_ROLES,
  CROWD_KINDS,
  CROWD_LOOKS,
  PERSONALITIES,
  WORKWEAR,
  type CitizenRole,
  type CrowdKind,
  type PersonalityId,
  type StopKind,
} from '@roomate/content';
import { createRng, nextInt, nextRandom, pickWeighted, seedFromString } from '../../core/rng.js';
import type { CrowdGround, CrowdStation } from './ground.js';

/**
 * Which hair colour a person has, without spending a roll on it.
 *
 * Hair is a new thing about a citizen, and the obvious way to pick it —
 * one more `nextInt` in the loop — would shift every draw after it and so
 * change the entire seeded crowd: different builds, different coats,
 * different people at different counters, on every device, for a haircut.
 * So it is mixed out of draws this citizen has already made, plus their
 * place in the queue, which keeps every existing attribute bit-for-bit
 * what it was.
 *
 * Three different sources on purpose: taken from the fur roll alone, hair
 * would track skin exactly, which is the fault this whole change exists
 * to fix.
 */
export function hairColour(mix: number): string {
  const list = CROWD_LOOKS.hairs;
  const at = ((mix % list.length) + list.length) % list.length;
  return list[at] ?? list[0] ?? '#2f2119';
}

/**
 * The garment this person is wearing right now, or null for their own coat.
 *
 * It is a function of the role and the stop they are at, not a property of
 * the citizen: the same trader is in an apron behind their stall at noon
 * and out of it on the way home at seven, which is the whole point of
 * dressing the crowd for work rather than for life. `docs/FEEL.md` §6 —
 * the street has to be readable at the distance you see it from, and the
 * person serving you should not be wearing what the person queuing wears.
 *
 * Pure: a lookup in two tuning tables and no roll, so it costs nothing and
 * cannot shift the seeded crowd.
 */
export function workwearFor(role: CitizenRole, stop: StopKind): string | null {
  const wear = role.workwear;
  if (wear === null || wear.at !== stop) return null;
  return WORKWEAR[wear.wear];
}

export interface CitizenLook {
  /** Which kind of person this is. One row of `CROWD_KINDS`, never a model. */
  readonly kind: CrowdKind;
  readonly fur: string;
  /** Only drawn on the human-headed kinds; everybody carries one. */
  readonly hair: string;
  readonly coat: string;
  readonly height: number;
  readonly girth: number;
}

export interface Citizen {
  readonly id: string;
  readonly index: number;
  readonly role: CitizenRole;
  readonly personality: PersonalityId;
  readonly look: CitizenLook;
  /** Metres a second, before the weather has its say. */
  readonly pace: number;
  /** The station this person uses for each kind of stop. */
  readonly stops: Readonly<Record<StopKind, CrowdStation>>;
  /**
   * Minutes this person's whole day runs late or early against their role's
   * timetable, and the small per-stop drift on top of it. Without these a
   * role is a shift bell: forty people step out of forty doors on the same
   * minute, and the street is empty again by five past.
   */
  readonly shiftMinutes: number;
  /**
   * A stable order over the whole population. The hour's outdoor cap keeps
   * the lowest ranks out and sends the rest home, and a queue forms in this
   * order when two people arrive on the same tick.
   */
  readonly rank: number;
}

const STOP_KINDS: readonly StopKind[] = [
  'home',
  'work',
  'market',
  'green',
  'errand',
  'cafe',
  'transport',
  'browse',
  'photo',
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** A citizen's own station of each kind, or their home when there is none. */
function stopsFor(
  ground: CrowdGround,
  index: number,
  seed: string,
  home: CrowdStation,
): Record<StopKind, CrowdStation> {
  const stops = {} as Record<StopKind, CrowdStation>;
  for (const kind of STOP_KINDS) {
    const options = ground.stations.filter((station) => station.kind === kind);
    if (options.length === 0) {
      stops[kind] = home;
      continue;
    }
    const roll = nextInt(createRng(seedFromString(`${seed}:${kind}:${index}`)), options.length);
    stops[kind] = options[roll.value] ?? home;
  }
  return stops;
}

/**
 * The district's people, generated once.
 *
 * The same seed and the same ground give the same crowd on every device, so
 * two players standing on the same pavement see the same person in the same
 * coat walking to the same stall.
 */
export function makeCitizens(seed: string, ground: CrowdGround, count: number): readonly Citizen[] {
  const homes = ground.stations.filter((station) => station.kind === 'home');
  const fallback = ground.stations[0];
  if (fallback === undefined || count <= 0) return [];

  const out: Citizen[] = [];
  for (let index = 0; index < count; index += 1) {
    let rng = createRng(seedFromString(`${seed}:citizen:${index}`));

    const rolePick = pickWeighted(rng, CITIZEN_ROLES, (role) => role.weight);
    rng = rolePick.state;
    const role = rolePick.value ?? CITIZEN_ROLES[0];
    if (role === undefined) break;

    const homeRoll = nextInt(rng, Math.max(1, homes.length));
    rng = homeRoll.state;
    const home = homes[homeRoll.value] ?? fallback;

    const kindPick = pickWeighted(rng, CROWD_KINDS, (kind) => kind.weight);
    rng = kindPick.state;
    const furRoll = nextInt(rng, CROWD_LOOKS.fur.length);
    rng = furRoll.state;
    const coatRoll = nextInt(rng, CROWD_LOOKS.coats.length);
    rng = coatRoll.state;
    const heightRoll = nextRandom(rng);
    rng = heightRoll.state;
    const girthRoll = nextRandom(rng);
    rng = girthRoll.state;
    const paceRoll = nextRandom(rng);
    rng = paceRoll.state;
    const personRoll = nextInt(rng, PERSONALITIES.length);
    rng = personRoll.state;
    const shiftRoll = nextRandom(rng);
    rng = shiftRoll.state;
    const rankRoll = nextRandom(rng);

    const kind = kindPick.value ?? CROWD_KINDS[0];
    if (kind === undefined) break;

    /*
     * Fur or skin, off the same roll.
     *
     * The browns and greys that make a raccoon read as an animal make a
     * person read as stone, so the townsfolk take their colour from the
     * skin list instead. The roll itself is untouched — the same index,
     * folded into whichever list is shorter — so the dice, and therefore
     * every seeded crowd, are exactly what they were.
     */
    const palette = kind.species === 'townsfolk' ? CROWD_LOOKS.skins : CROWD_LOOKS.fur;
    const colour = palette[furRoll.value % palette.length];

    const look: CitizenLook = {
      kind,
      fur: colour ?? CROWD_LOOKS.fur[0] ?? '#6b4330',
      hair: hairColour(furRoll.value * 7 + coatRoll.value * 3 + personRoll.value + out.length),
      coat: CROWD_LOOKS.coats[coatRoll.value] ?? CROWD_LOOKS.coats[0] ?? '#c86f52',
      /*
       * Their own build, then their kind's. `CrowdKind.heightScale` had been
       * in the schema since the kinds were written and read by nobody, so
       * every kind of townsperson came out the same height as a raccoon and
       * the only difference above the shoulders was the head. The roll comes
       * first and the scale after it, so the dice are untouched and the same
       * seed gives the same crowd it did before on every device.
       */
      height:
        lerp(CROWD_LOOKS.height.min, CROWD_LOOKS.height.max, heightRoll.value) *
        kind.heightScale *
        PERSON_SCALE,
      girth:
        lerp(CROWD_LOOKS.girth.min, CROWD_LOOKS.girth.max, girthRoll.value) *
        (kind.girthScale ?? 1),
    };

    out.push({
      id: `citizen-${index.toString().padStart(3, '0')}`,
      index,
      role,
      personality: PERSONALITIES[personRoll.value]?.id ?? 'chill',
      look,
      // A person's own walk, within a tenth either side of their role's pace.
      pace: role.pace * lerp(0.9, 1.1, paceRoll.value),
      shiftMinutes: lerp(-55, 55, shiftRoll.value),
      stops: stopsFor(ground, index, seed, home),
      rank: rankRoll.value,
    });
  }

  /*
   * Rank is a stable order over the population, not the generation order:
   * ordering by index would put the hour's cap on the same faces every time
   * and leave one half of the district permanently indoors.
   */
  const ordered = [...out].sort((a, b) =>
    a.rank === b.rank ? a.index - b.index : a.rank - b.rank,
  );
  return ordered.map((citizen, position) => ({ ...citizen, rank: position }));
}
