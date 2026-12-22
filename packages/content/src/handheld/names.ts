/**
 * The everyday clips, by name: the small actions of a day done with a
 * thing in the paw (the founder, 22 December: "bottle water ... that
 * character would pick in his hand like how human pick water and put it
 * [to] their mouth while holding it and drinking").
 *
 * Names only, with nothing imported, so `clips/authored.ts` can list them
 * beside the other families. The keys are in `handheld/clips.ts`, what is
 * in the paw and when in `handheld/cues.ts`.
 */
export const EVERYDAY_CLIP_NAMES = [
  /* A bottle of water: reach, unscrew, two drinks, cap on, put back. */
  'drink-bottle',
  /* The same, down the wrong pipe: coughed back, a long look at the bottle. */
  'drink-bottle-splutter',
  /* The bottle as the grand drink it: the label read like a vintage, chin up, a paw on the belly. */
  'drink-bottle-grand',
  /* As the nervy do: who is looking, quick small gulps, a freeze, the level checked. */
  'drink-bottle-nervy',
  /* As a freeloader does: all of it, the last drop shaken out, a look inside, the empty put back. */
  'drink-bottle-greedy',
  /* A mug of tea: lifted, blown on, two careful sips, put down. */
  'sip-mug',
  /* The same without the blowing: scalded, fanned, blown on late, sipped with suspicion. */
  'sip-mug-hot',
  /* A sandwich: picked up, three bites with chewing between, the rest put down. */
  'eat-sandwich',
  /* The same, lost on the second bite: it hits the floor and he looks at it for a long time. */
  'eat-sandwich-drop',
] as const;

export type EverydayClip = (typeof EVERYDAY_CLIP_NAMES)[number];

/** What a model with no skeleton to build these on plays instead, nearest first (`CLIP_FALLBACK`). */
export const EVERYDAY_CLIP_FALLBACK: Readonly<
  Record<EverydayClip, readonly ('eat' | 'reach' | 'scrub' | 'stand-use')[]>
> = {
  'drink-bottle': ['eat', 'reach'],
  'drink-bottle-splutter': ['eat', 'reach'],
  'drink-bottle-grand': ['eat', 'reach'],
  'drink-bottle-nervy': ['eat', 'reach'],
  'drink-bottle-greedy': ['eat', 'reach'],
  'sip-mug': ['eat', 'reach'],
  'sip-mug-hot': ['eat', 'reach'],
  'eat-sandwich': ['eat', 'reach'],
  'eat-sandwich-drop': ['eat', 'reach'],
};
