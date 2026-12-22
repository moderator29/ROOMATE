/**
 * Where the story is, kept across a closed tab.
 *
 * Directive §24: "a story mission that cannot save or resume is not
 * finished." The state is the simulation's (`packages/sim/src/story`) and it
 * only changes through its functions, so this module's whole job is to write
 * it after every change and read it back honestly:
 *
 * - **Validated on the way in.** A save is parsed with zod; anything that
 *   does not parse is a new story rather than a crash, and a save from an
 *   older build is brought into line with today's chapters by
 *   `reconcileStory` (a renamed mission is dropped back to "not started").
 * - **Written on every change.** The save *is* the checkpoint: an objective
 *   finished, a decision made, a reward claimed are each on disk before the
 *   screen says so.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { BREAKFAST_MISSION, CHAPTERS } from '@roomate/content';
import { beginQuietly, createStoryState, reconcileStory, type StoryState } from '@roomate/sim';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.story.v1';

const id = z.string().min(1).max(80);
const KEPT = 200;

const storySchema = z.object({
  version: z.literal(1),
  active: z
    .object({
      id,
      step: z.number().int().min(0).max(50),
      count: z.number().int().min(0).max(1000),
      opened: z.boolean(),
    })
    .nullable(),
  done: z.array(id).max(KEPT),
  owed: z.array(id).max(KEPT),
  paid: z.array(id).max(KEPT),
  flags: z.array(id).max(KEPT),
  choices: z.record(id, id),
  trust: z.record(z.string().min(3).max(80), z.number().int().min(-1000).max(1000)),
});

/** A stored story, or a new one when it does not parse. Never throws. */
export function parseStory(stored: unknown): StoryState {
  const result = storySchema.safeParse(stored);
  if (!result.success) {
    reportSaveIssue('unreadable');
    return createStoryState();
  }
  return reconcileStory(result.data, CHAPTERS);
}

function read(): StoryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return createStoryState();
    return parseStory(JSON.parse(raw) as unknown);
  } catch {
    /* Private browsing, or a half-written key: a new story, not a crash. */
    reportSaveIssue('unreadable');
    return createStoryState();
  }
}

function write(state: StoryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    reportSaveIssue('blocked');
  }
}

export interface StorySaveStore {
  readonly story: StoryState;
  /** Replace the story with what a sim function returned, and save it. */
  readonly commit: (next: StoryState) => void;
  readonly reset: () => void;
}

export const useStorySave = create<StorySaveStore>((set, get) => ({
  story: typeof window === 'undefined' ? createStoryState() : read(),
  commit: (next) => {
    if (next === get().story) return;
    set({ story: next });
    write(next);
  },
  reset: () => {
    const fresh = createStoryState();
    set({ story: fresh });
    write(fresh);
  },
}));

/** The breakfast scene is over: the errand it ends on is in hand. */
export function sendForBreakfast(): void {
  const { story, commit } = useStorySave.getState();
  commit(beginQuietly(story, CHAPTERS, BREAKFAST_MISSION));
}
