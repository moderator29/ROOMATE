/**
 * What a kit building sounds like from the inside (SOUND.md §14b): each
 * escalator hums along its length as one area emitter, and standing in a
 * lobby or an atrium puts the ear in that zone's bed.
 *
 * The buildings only say where; the engine says how loud and when.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BUILDING_SOUND, type LobbySoundZone } from '@roomate/content';
import type { Incline, LobbyZone } from '@roomate/world';
import { registerEmitter, setSubZone } from '../../../audio/engine/engine.ts';
import { lobbyAt } from './lobbyAt.ts';

/** Where the viewer stands on the ground: the same ref the building set plans its tiers by. */
type ViewerRef = { readonly current: { readonly x: number; readonly z: number } | null };

/** How often the ear's lobby is looked up, seconds; the engine itself reads at 5 Hz. */
const ZONE_POLL = 0.2;

export interface BuildingSoundsProps {
  readonly inclines: readonly Incline[];
  readonly lobbies: readonly LobbyZone[];
  readonly viewerRef: ViewerRef;
}

export function BuildingSounds({ inclines, lobbies, viewerRef }: BuildingSoundsProps): null {
  useEffect(() => {
    const { escalator } = BUILDING_SOUND;
    const handles = inclines
      .filter((run) => run.kind !== 'stair')
      .map((run) => {
        const pad = run.width / 2;
        return registerEmitter({
          sound: escalator.sound,
          cls: escalator.cls,
          loop: escalator.loop,
          box: {
            x: [Math.min(run.from.x, run.to.x) - pad, Math.max(run.from.x, run.to.x) + pad],
            z: [Math.min(run.from.z, run.to.z) - pad, Math.max(run.from.z, run.to.z) + pad],
          },
          height: (run.from.y + run.to.y) / 2 + 0.5,
        });
      });
    return () => {
      for (const handle of handles) handle.dispose();
    };
  }, [inclines]);

  const zone = useRef<LobbySoundZone | null>(null);
  const since = useRef(0);
  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < ZONE_POLL) return;
    since.current = 0;
    const viewer = viewerRef.current;
    const here = viewer === null ? null : lobbyAt(lobbies, viewer.x, viewer.z);
    if (here === zone.current) return;
    zone.current = here;
    setSubZone(here);
  });
  useEffect(
    () => () => {
      if (zone.current !== null) setSubZone(null);
    },
    [],
  );
  return null;
}
