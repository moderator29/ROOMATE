/**
 * Making the settings real.
 *
 * The profile store remembers what the player chose; this file is the part
 * that acts on it. Everything a setting touches outside React lives here, in
 * one place, so no screen has to know that the sound bus and the document
 * element both need telling.
 *
 * Three jobs:
 *   1. The volume sliders and the mute drive the audio buses.
 *   2. Text size, contrast, graphics quality and reduced motion are written
 *      to the document element, where `styles/accessibility.css` and
 *      the renderer can read them.
 *   3. The vibration switch is handed to the component kit's haptics gate,
 *      so every buzz in the game answers to it and not just this screen's.
 */

import { useEffect } from 'react';
import { setAudioSettings } from '../audio/index.ts';
import { setHapticsEnabled } from '../ui/index.ts';
import { useProfile, type Settings } from './profile.ts';

/**
 * The sliders are a chain: master scales every bus, and the Den's two
 * switches cut them. Off is silent, not quiet — a switch that only turned
 * the music down would be a switch that did not work. The city's ambience
 * and other players' voices are sound, not music, so the sound switch cuts
 * them; each has its own slider (SOUND.md §4).
 */
function channels(settings: Settings): {
  music: number;
  sfx: number;
  ambience: number;
  voice: number;
  muted: boolean;
} {
  const sound = settings.sound ? settings.masterVolume : 0;
  return {
    music: settings.music ? settings.masterVolume * settings.musicVolume : 0,
    sfx: sound * settings.soundVolume,
    ambience: sound * settings.ambienceVolume,
    voice: sound * settings.voiceVolume,
    muted: settings.muted,
  };
}

/** Push one settings object everywhere outside React that cares about it. */
export function applySettings(settings: Settings): void {
  setAudioSettings(channels(settings));
  const root = document.documentElement;
  root.dataset['motion'] = settings.reducedMotion ? 'reduced' : 'full';
  root.dataset['text'] = settings.textSize;
  root.dataset['contrast'] = settings.highContrast ? 'high' : 'normal';
  root.dataset['quality'] = settings.quality;
  /*
   * Which way the player means to hold the phone. The stylesheets lay out
   * against the viewport and never read this; the rotate card does, and so
   * does the orientation lock, which only tries when the answer is sideways.
   */
  root.dataset['orientation'] = settings.orientation;
  setHapticsEnabled(settings.haptics);
}

/**
 * Keeps the document and the audio bus in step with the profile for as long
 * as the app is mounted. Called once, from the shell.
 */
export function useSettingsEffects(): void {
  const settings = useProfile((s) => s.settings);
  useEffect(() => {
    applySettings(settings);
  }, [settings]);
}
