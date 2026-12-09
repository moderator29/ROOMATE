/**
 * Which ways out are within reach of the raccoon right now.
 *
 * Polled rather than computed per frame: a portal coming into reach is a
 * handful of events in a session, and a React render on every frame of a
 * walk would cost more than the whole landing does to draw. Eight times a
 * second is the same rate the HUD is pushed at, and it is indistinguishable
 * from instant at a walking pace.
 */

import { useEffect, useState } from 'react';
import { PORTAL_REACH, interiorAt, portalsAt, type PortalDef } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { perfStats } from '../../perf/stats.ts';

/** How often reach is tested, in milliseconds. */
const POLL_MS = 125;

export interface PortalInReach {
  readonly portal: PortalDef;
  /** Metres from the raccoon to where it is used. */
  readonly distance: number;
}

/**
 * Where the thing a portal hangs on is used, in the place's own metres.
 *
 * Indoors that is an object's interaction point. Outdoors there is no
 * interior and no object table: a portal on the street hangs on a generated
 * building, and the building knows where its own entrance is.
 */
function mouthOf(place: string, portal: PortalDef): { x: number; z: number } | null {
  const interior = interiorAt(place);
  if (interior !== null) {
    const object = interior.objects.find((candidate) => candidate.id === portal.objectId);
    if (object === undefined) return null;
    return object.interactAt ?? { x: object.x, z: object.z };
  }
  const building = MARKET_ROW_LAYOUT.buildings.find(
    (candidate) => candidate.landmarkId === portal.objectId,
  );
  return building === undefined ? null : { x: building.entrance.x, z: building.entrance.z };
}

export interface PortalWatch {
  readonly place: string;
  /** The raccoon, read on each poll. */
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  /** Off while a crossing runs, so the prompt cannot be tapped twice. */
  readonly enabled: boolean;
}

/**
 * The portals in reach, nearest first.
 *
 * A stair and a lift each offer more than one destination, so this returns
 * every portal on a thing rather than one per object: standing at the lift
 * on the third floor genuinely is a choice between two floors.
 */
export function usePortals({ place, at, enabled }: PortalWatch): readonly PortalInReach[] {
  const [inReach, setInReach] = useState<readonly PortalInReach[]>([]);

  useEffect(() => {
    if (!enabled) {
      setInReach([]);
      return;
    }
    const portals = portalsAt(place);
    const mouths = portals.map((portal) => ({ portal, mouth: mouthOf(place, portal) }));
    perfStats.portals = Object.fromEntries(
      mouths.flatMap(({ portal, mouth }) => (mouth === null ? [] : [[portal.id, mouth]])),
    );

    const tick = (): void => {
      const here = at.current;
      const found: PortalInReach[] = [];
      for (const { portal, mouth } of mouths) {
        if (mouth === null) continue;
        const distance = Math.hypot(mouth.x - here.x, mouth.z - here.z);
        if (distance <= PORTAL_REACH) found.push({ portal, distance });
      }
      found.sort((a, b) => a.distance - b.distance);
      setInReach((previous) => {
        const same =
          previous.length === found.length &&
          previous.every((item, index) => item.portal.id === found[index]?.portal.id);
        return same ? previous : found;
      });
    };

    tick();
    const timer = window.setInterval(tick, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [place, at, enabled]);

  return inReach;
}
