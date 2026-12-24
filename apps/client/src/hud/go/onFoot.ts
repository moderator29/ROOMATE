/**
 * Setting off on foot by walking out of a door (`STREET_DOORS`).
 *
 * It is Go's own long walk home, found by the same `waysTo` with the same
 * minutes, only it ends at the cab stop on the Row, where the pavement does.
 * The door asks and the Go key, which runs every journey begun here, sets off.
 */

import { create } from 'zustand';
import { HOME_UNIT, SEED_DISTRICT, t } from '@roomate/content';
import { mapMinute } from '../../map/format.ts';
import { REGISTRY, playerPoint } from '../../map/registry.ts';
import { waysTo } from '../../map/ways.ts';
import { useGameStore } from '../../game/store.ts';
import type { GoPlace } from './goPlaces.ts';

/** The walk from a place's front door to the Row, or null where Go has none either. */
export function walkFrom(place: string): GoPlace | null {
  const home = REGISTRY.byId.get(HOME_UNIT);
  const row = REGISTRY.byId.get(SEED_DISTRICT);
  if (home === undefined || row === undefined) return null;
  const { clock } = useGameStore.getState();
  const minuteOfDay = mapMinute(clock);
  const minute = clock.day * 1440 + minuteOfDay;
  const way = waysTo(home, playerPoint(place, null), minute, minuteOfDay, 0).find(
    ({ kind }) => kind === 'longwalk',
  );
  if (way === undefined) return null;
  return { id: row.id, name: row.name, line: row.line, kind: 'street', way, why: null };
}

/** What stepping out costs, in Go's own words for it. */
export const walkLine = ({ way }: GoPlace): string =>
  t('map.way.free', { mode: way.label, minutes: String(Math.max(1, Math.round(way.minutes))) });

interface OnFoot {
  /** Where he has just set off for, until the Go key has him on his way. */
  readonly leaving: GoPlace | null;
  readonly setOff: (to: GoPlace) => void;
  readonly away: () => void;
}

export const useOnFoot = create<OnFoot>((set) => ({
  leaving: null,
  setOff: (leaving) => {
    set({ leaving });
  },
  away: () => {
    set({ leaving: null });
  },
}));
