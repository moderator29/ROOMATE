/**
 * The day under the site, off until somebody asks for it.
 *
 * Quiet loops the game already owns (`tools/audio/make-sounds.ts`), one for
 * each hour of the page: the street, the flat, birds at noon, the fridge at
 * three. Scrolling into another hour fades one into the next. They play
 * through plain audio elements, so the landing never loads the game's sound
 * engine, and a loop is fetched only when its hour comes with the sound on.
 * It starts only from a tap on the sound key, which is also what lets an
 * iPhone play it, and rests while the tab is hidden.
 */

import { create } from 'zustand';
import type { StopId } from '../copy/landing.ts';
import { useDay } from '../day/dayClock.ts';

const AT = '/assets/audio';
const TONE: Readonly<Record<StopId, string>> = {
  top: 'tone-street',
  's-flat': 'tone-room',
  's-characters': 'tone-room',
  's-day': 'tone-room',
  's-race': 'tone-street',
  's-world': 'tone-birdsong',
  's-gameplay': 'tone-street',
  's-together': 'tone-room',
  's-night': 'tone-row-night',
  's-coming': 'tone-night-city',
  's-tomorrow': 'tone-row-night',
  's-news': 'tone-night',
  's-early': 'tone-night',
  's-faq': 'fridge-hum',
  's-final': 'tone-birdsong',
};
/** Under the page, never over it. */
const LEVEL = 0.35;
const FADE_MS = 1200;
const STEP_MS = 50;

const players = new Map<string, HTMLAudioElement>();
let fader = 0;

/** What should be heard now; nothing when it is off or the tab is hidden. */
function wanted(): string | null {
  if (!useCitySound.getState().on || document.visibilityState === 'hidden') return null;
  return TONE[useDay.getState().stop];
}

/** Every loop moves to its level together, so one hour runs into the next. */
function mix(): void {
  window.clearInterval(fader);
  const step = (LEVEL * STEP_MS) / FADE_MS;
  fader = window.setInterval(() => {
    const now = wanted();
    let moving = false;
    for (const [tone, audio] of players) {
      const target = tone === now ? LEVEL : 0;
      if (audio.volume === target) {
        if (target === 0 && !audio.paused) audio.pause();
        continue;
      }
      moving = true;
      audio.volume =
        audio.volume < target
          ? Math.min(target, audio.volume + step)
          : Math.max(target, audio.volume - step);
    }
    if (!moving) window.clearInterval(fader);
  }, STEP_MS);
}

function play(): Promise<void> {
  const tone = wanted();
  mix();
  if (tone === null) return Promise.resolve();
  let audio = players.get(tone);
  if (audio === undefined) {
    audio = new Audio(`${AT}/${tone}.mp3`);
    audio.loop = true;
    audio.volume = 0;
    players.set(tone, audio);
  }
  return audio.paused ? audio.play() : Promise.resolve();
}

/** A browser that says no leaves the key showing silence. */
function follow(): void {
  play().catch(() => {
    useCitySound.setState({ on: false });
  });
}

let following = false;

function begin(): void {
  if (following) return;
  following = true;
  document.addEventListener('visibilitychange', follow);
  useDay.subscribe((day, before) => {
    if (day.stop !== before.stop && useCitySound.getState().on) follow();
  });
}

export interface CitySoundStore {
  readonly on: boolean;
  readonly toggle: () => void;
}

export const useCitySound = create<CitySoundStore>((set, get) => ({
  on: false,
  toggle: () => {
    set({ on: !get().on });
    begin();
    follow();
  },
}));
