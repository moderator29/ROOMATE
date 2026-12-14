/**
 * Start the audio on the player's first tap, wherever that tap lands.
 *
 * `CLAUDE.md` section 3: "Audio on iPhone starts only after the first tap:
 * unlock it on the Play button." An iPhone will not start an audio context
 * outside a real gesture, and until it starts, every sound the game plays is
 * silently dropped.
 *
 * `unlockAudio()` existed and was wired to two things: the network harness's
 * own Play button, which no player ever sees, and the volume sliders in
 * Settings. So a player who tapped PLAY on the title screen and went
 * straight into the flat got a silent game, unless they happened to wander
 * into Settings and move a slider. That is the bug this fixes.
 *
 * It listens in the capture phase, so the unlock happens inside the
 * same gesture as the tap that caused it and before any React handler runs —
 * including the Play button's. Capture is what makes "wherever that tap
 * lands" safe: there is no ordering to get wrong and no screen to edit.
 *
 * `keydown` as well, because a desktop player can start the game from the
 * keyboard and a key press is a gesture too.
 */

import {
  audioIsUnlocked,
  audioProbe,
  soundProbe,
  unlockAudio,
  type AudioProbe,
  type SoundProbe,
} from '../audio/index.ts';
import { debugEnabled } from '../perf/stats.ts';

declare global {
  interface Window {
    /** Behind `?debug=1` only: how the e2e spec proves the first tap worked. */
    __roomateAudioUnlocked?: () => boolean;
    /**
     * Behind `?debug=1` only: what the bus is actually doing — the context's
     * state, the master gain node, how many files are decoded and which of
     * them are sounding. A test that only asserts a file exists proves
     * nothing about whether anybody can hear it.
     */
    __roomateAudio?: () => AudioProbe;
    /**
     * Behind `?debug=1` only: the sound engine — the zone the ear is in, the
     * zones heard through the walls, every bed and its level, the buses, the
     * voices against the cap and what one tick of the engine costs.
     */
    __roomateSound?: () => SoundProbe;
  }
}

export function unlockAudioOnFirstTap(): void {
  if (debugEnabled()) {
    window.__roomateAudioUnlocked = audioIsUnlocked;
    window.__roomateAudio = audioProbe;
    window.__roomateSound = soundProbe;
  }

  // `once` takes the listener off after the first one of each, and `capture`
  // puts it ahead of every handler the interface has registered.
  const options: AddEventListenerOptions = { once: true, capture: true };

  const arm = (): void => {
    window.addEventListener('pointerdown', start, options);
    window.addEventListener('keydown', start, options);
  };

  function start(): void {
    void unlockAudio().then((running) => {
      // A browser can refuse a gesture it does not like the look of. If the
      // context did not come up, listen again: the next tap is another
      // chance, and `once` has already taken this listener off.
      if (!running) arm();
    });
  }

  arm();
}
