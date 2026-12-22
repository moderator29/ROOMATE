/**
 * The people of the flat who are somewhere in the city right now, for the map:
 * whichever flatmate is out, and the Landlord.
 *
 * Nobody is put anywhere here. A flatmate is where the timetable the street
 * reads has him (`state/outings.ts`), on the pavement he is walking
 * (`world/mates/matePath.ts`); the Landlord is where his own routine says. At
 * home, on the stairs and between places there is no face, because there is
 * nowhere to show one.
 */

import { LANDLORD_ON_THE_MAP, getCharacter, type CharacterId } from '@roomate/content';
import {
  clockAtRotaMinute,
  landlordWhereabouts,
  type CityPoint,
  type MateWhereabouts,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { minuteNow } from '../state/oneClock.ts';
import { outingWorld, whereIsMate } from '../state/outings.ts';
import { matePath, poseAlong } from '../world/mates/matePath.ts';
import { recordOf } from './registry.ts';

export interface PersonNow {
  readonly id: CharacterId;
  /** The place he is at, going to, or coming from. */
  readonly place: string;
  /** What he is doing, in one true line, or his own words when he is on the way home. */
  readonly doing: string;
  readonly is: 'bound' | 'there' | 'homeward';
}

/** `minuteNow` counts from day nought, the rota from day one. */
const DAY = 1440;
const rotaNow = (): number => minuteNow() - DAY;

function mateAt(where: MateWhereabouts): CityPoint | null {
  if (where.at === 'home' || where.at === 'stairs') return null;
  const path = matePath(where.outing.place);
  if (path === null) return null;
  const gone = where.at === 'place' ? 1 : where.back ? 1 - where.gone : where.gone;
  return poseAlong(path, gone, false);
}

function landlordNow(): { readonly place: string; readonly doing: string } | null {
  const { landlord, household } = useGameStore.getState();
  const where = landlordWhereabouts(clockAtRotaMinute(rotaNow()), landlord, household);
  /* At the flat's own door he is a scene in the flat; on his way he is nowhere yet. */
  if (where.at !== 'home' && where.at !== 'office') return null;
  return { place: where.place, doing: LANDLORD_ON_THE_MAP[where.at] };
}

/** Where on the map somebody is at this very moment, or null when there is nowhere to show. */
export function pointOfPerson(id: string): CityPoint | null {
  if (id === 'landlord') {
    const now = landlordNow();
    return now === null ? null : (recordOf(now.place)?.point ?? null);
  }
  const who = outingWorld().cast.find((one) => one === id);
  return who === undefined ? null : mateAt(whereIsMate(who, rotaNow()));
}

/** Everybody with a face on the map now. */
export function peopleNow(): readonly PersonNow[] {
  const mates = outingWorld().cast.flatMap((id): PersonNow[] => {
    const where = whereIsMate(id, rotaNow());
    if (mateAt(where) === null || where.at === 'home') return [];
    const { place, lines } = where.outing;
    const homeward = where.at === 'way' && where.back;
    return [
      {
        id,
        place,
        doing: homeward ? lines.back : lines.doing,
        is: homeward ? 'homeward' : where.at === 'way' ? 'bound' : 'there',
      },
    ];
  });
  const landlord = landlordNow();
  return landlord === null ? mates : [...mates, { id: 'landlord', is: 'there', ...landlord }];
}

/** The same as one string, for a store to compare: it changes when somebody's day does. */
export const peopleSeen = (): string => JSON.stringify(peopleNow());
export const peopleFrom = (seen: string): readonly PersonNow[] =>
  JSON.parse(seen) as readonly PersonNow[];

/** What the engine carries a face by. */
export const personKey = (id: string): string => `person:${id}`;
export const personOfKey = (key: string): string | null =>
  key.startsWith('person:') ? key.slice('person:'.length) : null;

export const nameOfPerson = (id: CharacterId): string => getCharacter(id).name;
