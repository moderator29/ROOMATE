/**
 * The story camera director: which shot story mode wants, and where to.
 *
 * Story mode never moves the camera itself. The camera is Lane 3's; this is
 * the one place story mode says what it would like to see, and the rig reads
 * it once a frame through `storyCameraPose` and eases onto the answer, then
 * back to the play camera when the shot is cleared. Nothing here is a cut.
 *
 * Three things cue a shot:
 * - a journey playing (`useStoryTravel`): the walk shot, low behind the
 *   shoulder, looking down the street to where the raccoon is going;
 * - the landing: the arrive shot, held for a moment and then let go;
 * - a story scene line (`StoryStage`): the scene shot, level and close.
 *
 * The document carries the shot as `data-story-shot`, for the end-to-end
 * specs to wait on and for any HUD that wants to stand down during one.
 */

import { create } from 'zustand';
import { STORY_SHOTS, type StoryShotId } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';
import { shotPose, type ShotPose, type ShotSubject } from './shotPose.ts';
import { steerToward } from './steer.ts';

export interface StoryPoint {
  readonly x: number;
  readonly z: number;
}

export interface StoryDirector {
  /** The shot story mode wants, or null for the play camera. */
  readonly shot: StoryShotId | null;
  /** Where the story is heading, in the current place's metres. */
  readonly toward: StoryPoint | null;
  /** Where the raccoon is walking itself to, when it is. */
  readonly walkTo: StoryPoint | null;
  readonly cue: (shot: StoryShotId, toward?: StoryPoint | null, walkTo?: StoryPoint | null) => void;
  readonly clear: () => void;
}

function publish(shot: StoryShotId | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (shot === null) delete root.dataset['storyShot'];
  else root.dataset['storyShot'] = shot;
}

export const useStoryDirector = create<StoryDirector>((set, get) => ({
  shot: null,
  toward: null,
  walkTo: null,
  cue: (shot, toward = null, walkTo = null) => {
    const now = get();
    if (now.shot === shot && samePoint(now.toward, toward) && samePoint(now.walkTo, walkTo)) {
      return;
    }
    set({ shot, toward, walkTo });
    publish(shot);
  },
  clear: () => {
    if (get().shot === null && get().walkTo === null) return;
    set({ shot: null, toward: null, walkTo: null });
    publish(null);
  },
}));

function samePoint(a: StoryPoint | null, b: StoryPoint | null): boolean {
  if (a === null || b === null) return a === b;
  return a.x === b.x && a.z === b.z;
}

/**
 * The pose the camera rig should ease onto this frame, or null for the play
 * camera. Read every frame, so it goes through `getState` and never renders.
 */
export function storyCameraPose(
  subject: ShotSubject,
): { readonly pose: ShotPose; readonly easeMs: number } | null {
  const { shot, toward } = useStoryDirector.getState();
  if (shot === null) return null;
  const def = STORY_SHOTS[shot];
  return { pose: shotPose(def, subject, toward), easeMs: def.easeMs };
}

/** The intent that walks the raccoon itself along a journey, or null. */
export function storySteer(at: StoryPoint): MoveInput | null {
  const { walkTo } = useStoryDirector.getState();
  return walkTo === null ? null : steerToward(at, walkTo);
}
