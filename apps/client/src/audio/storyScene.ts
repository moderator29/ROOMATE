/**
 * Where the background should think the player is, while a story is running.
 *
 * A journey is the one time the player's place id and the player's ears
 * disagree. The place does not change until the raccoon lands, so for the
 * whole walk `usePlace` still says the flat — and the flat's room tone over
 * a raccoon crossing the Row is the single thing `docs/design/STORY-SOUND.md`
 * is written to stop. The founder's rule there is that story mode never
 * mutes the city; it moves through it.
 *
 * So the story hands its current beat's scene to the background, which is
 * already built to cross-fade when the scene changes, and takes it back on
 * arrival. One value, one setter, no subscription: the sound engine looks at
 * it five times a second on the tick it already runs, and a React store would buy
 * nothing but a re-render.
 */

import type { AmbientScene } from '@roomate/content';

let override: AmbientScene | null = null;

/** The scene a running story is in, or null when nobody is travelling. */
export function storyScene(): AmbientScene | null {
  return override;
}

/** Take the background over for a beat, or hand it back with `null`. */
export function setStoryScene(scene: AmbientScene | null): void {
  override = scene;
}
