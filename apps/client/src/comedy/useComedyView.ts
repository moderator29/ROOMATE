/**
 * What the comedy layer is showing right now, and what it keeps.
 *
 * Showing: the lines of the bit in play, the catch cam, the choice sheet,
 * the chips and the Clip it offer. Kept between sessions: the nicknames
 * each raccoon has been called, the episode each day was, and the flat
 * chat's posts about it. The sim's flat memory is what the engine reads;
 * this is only what the screens show of it.
 */

import { create } from 'zustand';
import { z } from 'zod';
import type { ChoiceKind, RippleChip, SpeechTone } from '@roomate/content';
import type { Replay } from './stage.ts';

export interface ComedyBubble {
  readonly id: number;
  readonly actorId: string;
  readonly text: string;
  readonly tone: SpeechTone;
  /** Page-clock millisecond it appeared. */
  readonly bornAt: number;
  /** How long it holds before it fades, from the beat. */
  readonly holdMs: number;
}

export interface ComedyChip {
  readonly id: number;
  readonly who: string;
  readonly chip: RippleChip;
}

/** Whoever put the question to him, and the last thing they said. */
export interface Asker {
  readonly who: string;
  readonly line: string;
  readonly tone: SpeechTone;
}

export interface ChoiceOffer {
  readonly runId: string;
  /** The bit's own title, the sheet's heading: "The Milk Situation". */
  readonly title: string;
  readonly options: readonly { readonly kind: ChoiceKind; readonly label: string }[];
  /** Nobody, for a night the showcase plays or a question the house puts. */
  readonly asker?: Asker | null;
}

export interface ChatPost {
  readonly id: string;
  readonly from: string;
  readonly text: string;
  readonly day: number;
  readonly minute: number;
}

/** A name the flat has started calling somebody, and the day it stuck. */
export interface Nickname {
  readonly who: string;
  readonly name: string;
  readonly day: number;
}

export interface Episode {
  readonly title: string;
  /** How much the bit left behind: the day's biggest bit names the day. */
  readonly weight: number;
}

export type ClipState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'recording' }
  | { readonly kind: 'ready'; readonly url: string; readonly file: File }
  | { readonly kind: 'failed' };

export interface ComedyState {
  readonly bubbles: readonly ComedyBubble[];
  /** The actor the camera has punched in on, or null. */
  readonly catchCam: string | null;
  /** The five answers, when the choice is the player's own. */
  readonly choice: ChoiceOffer | null;
  /** Whole seconds until the game answers for the player; null when nobody knows. */
  readonly answerIn: number | null;
  /** Counts taps on a key that is resting under the choice: the sheet nudges on each. */
  readonly nudges: number;
  readonly chips: readonly ComedyChip[];
  /** The run on stage, so a second one waits its turn. */
  readonly playing: string | null;
  /** True while a bit is being re-staged for a clip. */
  readonly replaying: boolean;
  /** The last finished bit, which Clip it re-stages. */
  readonly last: { readonly replay: Replay; readonly title: string } | null;
  /** The Clip it chip, on the edge for a few seconds after a bit. */
  readonly clipOffer: boolean;
  readonly clip: ClipState;
  readonly nicknames: readonly Nickname[];
  readonly episodes: Readonly<Record<number, Episode>>;
  readonly chat: readonly ChatPost[];
  readonly set: (next: Partial<ComedyState>) => void;
  /** Returns the bubble's id, so its beat can take it away. */
  readonly say: (actorId: string, text: string, tone: SpeechTone, holdMs: number) => number;
  readonly unsay: (id: number) => void;
  readonly addChip: (who: string, chip: RippleChip) => void;
  readonly dropChip: (id: number) => void;
  readonly earn: (nickname: Nickname) => void;
  readonly episode: (day: number, episode: Episode) => void;
  readonly post: (post: Omit<ChatPost, 'id'>) => void;
}

/** Bubble ids well clear of the flat's own, which count up from one. */
let nextBubble = 1_000_000;
let nextChip = 1;

/** As many lines and chips as a 390px-tall screen reads at once. */
const MAX_BUBBLES = 3;
const MAX_CHIPS = 3;
const CHAT_KEPT = 40;
const NICKNAMES_KEPT = 40;

const STORAGE_KEY = 'roomate.comedy.v1';

const keptSchema = z.object({
  nicknames: z
    .array(z.object({ who: z.string(), name: z.string(), day: z.number().int().min(1) }))
    .default([]),
  episodes: z.record(z.string(), z.object({ title: z.string(), weight: z.number() })).default({}),
  chat: z
    .array(
      z.object({
        id: z.string(),
        from: z.string(),
        text: z.string(),
        day: z.number().int().min(1),
        minute: z.number().min(0),
      }),
    )
    .default([]),
});

type Kept = Pick<ComedyState, 'nicknames' | 'episodes' | 'chat'>;

function readKept(): Kept {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = keptSchema.safeParse(raw === null ? {} : JSON.parse(raw));
    if (parsed.success) {
      const episodes: Record<number, Episode> = {};
      for (const [day, episode] of Object.entries(parsed.data.episodes)) {
        episodes[Number(day)] = episode;
      }
      return { nicknames: parsed.data.nicknames, episodes, chat: parsed.data.chat };
    }
  } catch {
    /* A save that cannot be read costs the jokes, never the game. */
  }
  return { nicknames: [], episodes: {}, chat: [] };
}

function writeKept(state: Kept): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ nicknames: state.nicknames, episodes: state.episodes, chat: state.chat }),
    );
  } catch {
    /* Storage full or blocked: the flat forgets, and play goes on. */
  }
}

const kept: Kept =
  typeof window === 'undefined' ? { nicknames: [], episodes: {}, chat: [] } : readKept();

export const useComedyView = create<ComedyState>((set, get) => ({
  bubbles: [],
  catchCam: null,
  choice: null,
  answerIn: null,
  nudges: 0,
  chips: [],
  playing: null,
  replaying: false,
  last: null,
  clipOffer: false,
  clip: { kind: 'idle' },
  ...kept,
  set: (next) => {
    set(next);
  },
  say: (actorId, text, tone, holdMs) => {
    const bubble = { id: nextBubble++, actorId, text, tone, holdMs, bornAt: performance.now() };
    /* One line per speaker: a new line replaces his last one. */
    const others = get().bubbles.filter((b) => b.actorId !== actorId);
    set({ bubbles: [...others, bubble].slice(-MAX_BUBBLES) });
    return bubble.id;
  },
  unsay: (id) => {
    set({ bubbles: get().bubbles.filter((b) => b.id !== id) });
  },
  addChip: (who, chip) => {
    set({ chips: [...get().chips, { id: nextChip++, who, chip }].slice(-MAX_CHIPS) });
  },
  dropChip: (id) => {
    set({ chips: get().chips.filter((c) => c.id !== id) });
  },
  earn: (nickname) => {
    const had = get().nicknames;
    if (had.some((one) => one.who === nickname.who && one.name === nickname.name)) return;
    set({ nicknames: [...had, nickname].slice(-NICKNAMES_KEPT) });
    writeKept(get());
  },
  episode: (day, episode) => {
    const had = get().episodes[day];
    if (had !== undefined && had.weight >= episode.weight) return;
    set({ episodes: { ...get().episodes, [day]: episode } });
    writeKept(get());
  },
  post: (post) => {
    const id = `bit-${String(post.day)}-${String(Math.round(post.minute))}-${String(get().chat.length)}`;
    set({ chat: [...get().chat, { ...post, id }].slice(-CHAT_KEPT) });
    writeKept(get());
  },
}));
