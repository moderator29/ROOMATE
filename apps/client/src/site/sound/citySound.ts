/**
 * The city at night under the site, off until somebody asks for it.
 *
 * One quiet loop the game already owns (`tone-night-city`, made in
 * `tools/audio/make-sounds.ts`), played through a plain audio element so
 * the landing never loads the game's sound engine. It starts only from a
 * tap on the sound key, which is also what lets an iPhone play it, fades
 * in and out instead of cutting, and rests while the tab is hidden.
 */

import { create } from 'zustand';

const SRC = '/assets/audio/tone-night-city.mp3';
/** Under the page, never over it. */
const LEVEL = 0.35;
const FADE_MS = 900;
const STEP_MS = 50;

let player: HTMLAudioElement | null = null;
let fader = 0;

function fadeTo(target: number, then?: () => void): void {
  const audio = player;
  if (audio === null) return;
  window.clearInterval(fader);
  const step = (LEVEL * STEP_MS) / FADE_MS;
  fader = window.setInterval(() => {
    const next =
      audio.volume < target
        ? Math.min(target, audio.volume + step)
        : Math.max(target, audio.volume - step);
    audio.volume = next;
    if (next === target) {
      window.clearInterval(fader);
      then?.();
    }
  }, STEP_MS);
}

function start(): Promise<void> {
  if (player === null) {
    player = new Audio(SRC);
    player.loop = true;
    player.preload = 'auto';
    document.addEventListener('visibilitychange', rest);
  }
  player.volume = 0;
  return player.play().then(() => {
    fadeTo(LEVEL);
  });
}

function stop(): void {
  fadeTo(0, () => player?.pause());
}

/** Hidden tab: silence. Back again: the city again, if it was on. */
function rest(): void {
  if (!useCitySound.getState().on) return;
  if (document.visibilityState === 'hidden') {
    window.clearInterval(fader);
    player?.pause();
  } else {
    void start().catch(() => {
      useCitySound.setState({ on: false });
    });
  }
}

export interface CitySoundStore {
  readonly on: boolean;
  readonly toggle: () => void;
}

export const useCitySound = create<CitySoundStore>((set, get) => ({
  on: false,
  toggle: () => {
    if (get().on) {
      set({ on: false });
      stop();
      return;
    }
    set({ on: true });
    /* A browser that still says no leaves the key showing silence. */
    start().catch(() => {
      set({ on: false });
    });
  },
}));
