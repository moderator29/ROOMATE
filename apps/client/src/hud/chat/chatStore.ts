/**
 * What the chat knows: the history, the bubbles over heads, what the player
 * will hear, and which sheet view is open.
 *
 * Every line in here arrived from the server. Nothing the player typed is
 * shown until the server has tidied it, judged it and sent it back — the
 * client sends intents, never results — so the bubble over your own head
 * shows exactly what everybody else is reading.
 */

import { create } from 'zustand';
import { CHAT_GUARD, bubbleHoldMs } from '@roomate/content';

/** Which way a line arrived. */
export type LineKind = 'say' | 'text' | 'voice';

/** One line in the history. */
export interface HistoryLine {
  readonly key: string;
  readonly by: string;
  readonly kind: LineKind;
  /** The words, for a typed or quick line. Empty for a voice note. */
  readonly text: string;
  /** How long the clip runs, for a voice note. */
  readonly durationMs: number;
}

/** One bubble over one raccoon's head. A new line from them replaces it. */
export interface ChatBubble {
  readonly key: string;
  readonly by: string;
  readonly kind: LineKind;
  readonly text: string;
  readonly durationMs: number;
  /** True while a voice note is coming out of the speaker. */
  readonly playing: boolean;
}

export interface ChatPrefs {
  readonly text: boolean;
  readonly voice: boolean;
  /** Live voice with the people near you, in and out. */
  readonly live: boolean;
}

const DEFAULT_PREFS: ChatPrefs = { text: true, voice: true, live: true };

export type ChatView = 'talk' | 'safety';

const PREFS_KEY = 'roomate.chat';

function readPrefs(): ChatPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw === null) return DEFAULT_PREFS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFS;
    const candidate = parsed as Partial<ChatPrefs>;
    return {
      text: candidate.text !== false,
      voice: candidate.voice !== false,
      live: candidate.live !== false,
    };
  } catch {
    // No storage: the defaults stand for this visit.
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: ChatPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Nothing to do: the switch simply will not survive the visit.
  }
}

interface ChatStore {
  history: readonly HistoryLine[];
  bubbles: readonly ChatBubble[];
  prefs: ChatPrefs;
  open: boolean;
  view: ChatView;
  /** Whose options are showing in the sheet, or null for none. */
  person: string | null;
  /** Lines that arrived while the sheet was shut. */
  unread: number;
  /** A short line for the sheet: a refusal, a recorder problem, a confirmation. */
  notice: string | null;
  /** Whether this player's microphone is on for live voice. Off until they tap it. */
  micOn: boolean;
  /** Who is audibly talking live right now, this player included. */
  speaking: readonly string[];
  setMicOn: (on: boolean) => void;
  setSpeaking: (speaking: readonly string[]) => void;
  hear: (line: HistoryLine, selfId: string) => void;
  setPlaying: (key: string, playing: boolean) => void;
  dropBubble: (key: string) => void;
  setPrefs: (prefs: ChatPrefs) => void;
  openSheet: (view?: ChatView) => void;
  openPerson: (sessionId: string) => void;
  closePerson: () => void;
  closeSheet: () => void;
  setView: (view: ChatView) => void;
  setNotice: (notice: string | null) => void;
  /** Forget everything said: the flat was left. */
  reset: () => void;
}

/** One timer per bubble key, so a replaced bubble's timer cannot take the new one down. */
const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Take a bubble down after `ms`, replacing any timer it already had. */
export function scheduleDrop(key: string, ms: number): void {
  const old = timers.get(key);
  if (old !== undefined) clearTimeout(old);
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      useChatStore.getState().dropBubble(key);
    }, ms),
  );
}

export const useChatStore = create<ChatStore>((set) => ({
  history: [],
  bubbles: [],
  prefs: readPrefs(),
  open: false,
  view: 'talk',
  person: null,
  unread: 0,
  notice: null,
  micOn: false,
  speaking: [],
  setMicOn: (micOn) => set({ micOn }),
  setSpeaking: (speaking) =>
    set((state) =>
      state.speaking.length === speaking.length &&
      state.speaking.every((id) => speaking.includes(id))
        ? state
        : { speaking },
    ),
  hear: (line, selfId) => {
    const bubble: ChatBubble = {
      key: line.key,
      by: line.by,
      kind: line.kind,
      text: line.text,
      durationMs: line.durationMs,
      playing: false,
    };
    set((state) => ({
      history: [...state.history, line].slice(-CHAT_GUARD.historyKept),
      bubbles: [...state.bubbles.filter((b) => b.by !== line.by), bubble],
      unread: state.open || line.by === selfId ? state.unread : state.unread + 1,
    }));
    // A voice bubble stays for as long as the clip plays: the player holds it.
    if (line.kind !== 'voice') scheduleDrop(line.key, bubbleHoldMs(line.text));
  },
  setPlaying: (key, playing) =>
    set((state) => ({
      bubbles: state.bubbles.map((b) => (b.key === key ? { ...b, playing } : b)),
    })),
  dropBubble: (key) => set((state) => ({ bubbles: state.bubbles.filter((b) => b.key !== key) })),
  setPrefs: (prefs) => {
    writePrefs(prefs);
    set({ prefs });
  },
  openSheet: (view) =>
    set((state) => ({ open: true, unread: 0, view: view ?? state.view, person: null })),
  openPerson: (sessionId) => set({ open: true, unread: 0, view: 'talk', person: sessionId }),
  closePerson: () => set({ person: null }),
  closeSheet: () => set({ open: false, person: null, notice: null }),
  setView: (view) => set({ view, person: null }),
  setNotice: (notice) => set({ notice }),
  reset: () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    set({
      history: [],
      bubbles: [],
      unread: 0,
      person: null,
      notice: null,
      micOn: false,
      speaking: [],
    });
  },
}));
