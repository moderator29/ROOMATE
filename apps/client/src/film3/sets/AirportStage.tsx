/**
 * Riverside International as the game mounts it (`game/FlatGame.tsx`): the
 * terminal's hall in the director's `HouseScene`, its staff and passengers
 * (`AIRPORT_CROWD`), the flight boards, the airfield with its traffic and
 * the hall's shell. The airfield's clock is the film's, so an aircraft
 * rolls and lifts off on the frame the script wants.
 *
 * The crowd's raccoons who share a model with the crew are played by the
 * game's stand-ins, so nobody meets his twin at the trays.
 */

import { useCallback, useMemo } from 'react';
import {
  AIRPORT_CROWD,
  CROWD_STAND_INS,
  RIVERSIDE_INTL,
  type PlaceCrowdDef,
} from '@roomate/content';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { AirportShell } from '../../world/airport/AirportShell.tsx';
import { AirportWorld } from '../../world/airport/AirportWorld.tsx';
import { FlightBoards } from '../../world/airport/FlightBoards.tsx';
import { PlacePeople } from '../../world/people/PlacePeople.tsx';
import { filmSeconds } from '../clock.ts';

const CREW: ReadonlySet<string> = new Set([
  'freeloader',
  'gymbro',
  'billpayer',
  'boss',
  'nightowl',
]);

/** A copy of the data with every crew model swapped for a stand-in. */
function recast<T>(value: T, turn: { n: number }): T {
  if (Array.isArray(value)) return value.map((v: unknown) => recast(v, turn)) as T;
  if (value === null || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (key === 'model' && typeof v === 'string' && CREW.has(v)) {
      out[key] = CROWD_STAND_INS[turn.n % CROWD_STAND_INS.length];
      turn.n += 1;
    } else out[key] = key === 'interior' ? v : recast(v, turn);
  }
  return out as T;
}

/** The film's crowd: the arrival and the cleaner walk the doors' lens line, so they keep off camera. */
const OFF_LENS = new Set(['walk-arrival', 'walk-cleaner']);
const RECAST: PlaceCrowdDef = recast(AIRPORT_CROWD, { n: 0 });
export const FILM_AIRPORT_CROWD: PlaceCrowdDef = {
  ...RECAST,
  walkers: RECAST.walkers.filter((w) => !OFF_LENS.has(w.id)),
};

interface AirportStageProps {
  /** The sim minute the airfield shows at a film second. */
  readonly minuteAt: (t: number) => number;
  readonly hour: number;
  /** Where the director's eye aims its cutaway. */
  readonly focus: readonly [number, number, number];
  readonly people?: boolean;
  readonly children?: React.ReactNode;
}

export function AirportStage({
  minuteAt,
  hour,
  focus,
  people = true,
  children,
}: AirportStageProps): React.JSX.Element {
  const minute = useCallback(() => minuteAt(filmSeconds()), [minuteAt]);
  const crowd = useMemo(() => FILM_AIRPORT_CROWD, []);
  return (
    <HouseScene director hours={hour} focus={focus} interior={RIVERSIDE_INTL}>
      {people ? <PlacePeople crowd={crowd} /> : null}
      <FlightBoards minute={minute} />
      <AirportWorld minute={minute} hour={hour} />
      <AirportShell hour={hour} />
      {children}
    </HouseScene>
  );
}
