/**
 * How many points a place is drawn with to each point of the screen.
 *
 * Read at every render of a canvas and handed to it as `dpr`. The canvas sets
 * its ratio to that value each time it is rendered, so a fixed one undid
 * whatever `AdaptiveQuality` had chosen the next time anything round the
 * canvas changed: a phone meant to draw at 1.5, or brought down to 1 because
 * it was slow, was back at 2 within seconds and stayed there.
 */

import { RENDER_QUALITY } from '@roomate/content';
import { useProfile, type GraphicsQuality } from '../state/profile.ts';
import { useRelief } from './relief.ts';

function handheld(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** The ratios this device may step through on `auto`, best first. */
export function ratioLadder(): readonly number[] {
  return handheld() ? RENDER_QUALITY.handheldLadder : RENDER_QUALITY.ladder;
}

/** The rung this device starts on. */
export function homeStep(): number {
  return RENDER_QUALITY.startStep[handheld() ? 'handheld' : 'desk'];
}

export function ratioAt(quality: GraphicsQuality, step: number): number {
  const asked = quality === 'auto' ? (ratioLadder()[step] ?? 1) : RENDER_QUALITY.pinned[quality];
  return Math.min(window.devicePixelRatio || 1, asked);
}

/** What a canvas should be drawing at now. */
export function drawnRatio(): number {
  return ratioAt(
    useProfile.getState().settings.quality,
    useRelief.getState().rung?.step ?? homeStep(),
  );
}
