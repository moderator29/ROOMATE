/**
 * Keeps the last picture up for a moment when a scene cuts.
 *
 * Which walls are drawn goes by where the camera stands, and is worked out a
 * frame or two after it has moved. On a cut that put the lens behind a wall
 * for as long as that took: a flash of bare plaster between two faces. The
 * picture before the cut stays on the screen until the walls have caught up.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ShotKey } from '@roomate/content';
import { drawingHeld, holdDrawing, worldPending } from '../../perf/worldLoad.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { sceneClock } from '../directed/DirectedStage.tsx';

/** Frames not drawn at a cut: one for the lens, one for the walls to be told, one for them to go. */
const HELD_FRAMES = 3;

export function CleanCut({
  camera,
}: {
  readonly camera: readonly ShotKey[];
}): React.JSX.Element | null {
  const shot = useRef<ShotKey | undefined>(undefined);
  const left = useRef(0);
  const post = useGraphicsTier().settings.post;
  useEffect(
    () => () => {
      if (left.current > 0) holdDrawing(false);
    },
    [],
  );
  useFrame(() => {
    /* Behind the door the drawing is held by whoever is getting the place ready. */
    if (worldPending()) return;
    const now = camera.filter(({ cut, t }) => cut === true && t <= sceneClock.time).at(-1);
    if (now?.t !== shot.current?.t) {
      if (shot.current !== undefined) {
        left.current = HELD_FRAMES;
        holdDrawing(true);
      }
      shot.current = now;
      return;
    }
    if (left.current === 0) return;
    left.current -= 1;
    if (left.current === 0) holdDrawing(false);
  });
  return post ? null : <PlainFrame />;
}

/** With no post stack the canvas draws itself, held or not. This draws it instead, and minds the hold. */
function PlainFrame(): null {
  useFrame(({ gl, scene, camera }) => {
    if (!drawingHeld()) gl.render(scene, camera);
  }, 1);
  return null;
}
