/**
 * The one line from the world to the story.
 *
 * The flat, the counters and the streets each know a thing happened — a
 * roommate was spoken to, a bag was bought, a door was walked through — and
 * none of them should know a story exists. They say it here; the story
 * runner listens. No store, no React, nothing to import but a type, so the
 * local simulation can report to it without depending on any screen.
 */

import type { StoryEvent } from '@roomate/sim';

type Listener = (event: StoryEvent) => void;

const listeners = new Set<Listener>();

/** Tell the story something happened in the world. Safe with nobody listening. */
export function tellStory(event: StoryEvent): void {
  for (const listener of listeners) listener(event);
}

/** Listen for what the world reports. Returns the way to stop. */
export function hearStory(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
