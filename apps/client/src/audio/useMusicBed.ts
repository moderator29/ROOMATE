/**
 * The music, and which screen gets it.
 *
 * The title and the menus have their theme. Play has no score at all
 * (D-S1, SOUND.md §10): out of doors the city is the music, in a venue the
 * music comes from its speakers, and at home the calm bed plays from the
 * living room's radio, an emitter in Flat 3B's zone that rides the music
 * slider. One tune following the player everywhere is exactly the "same
 * ambient loop everywhere" the founder's §15 rules out.
 *
 * Mounted on the shell beside `useSoundscape`, so the theme does not
 * restart on a screen change. It asks on every route change rather than
 * once, because audio only unlocks inside the player's first tap.
 */

import { useEffect } from 'react';
import { useRouter, type Route } from '../state/router.ts';
import { audioIsUnlocked, playMusic, stopMusic } from './bus.ts';

/** The screens that are the game being played, rather than menus around it. */
const IN_PLAY: readonly Route[] = ['play', 'raccoon', 'kerb', 'forecourt', 'place', 'map'];

/** Screens with no music at all: the boot screen has nothing to say yet. */
const SILENT: readonly Route[] = ['boot'];

export function useMusicBed(): void {
  const route = useRouter((state) => state.route);

  useEffect(() => {
    if (SILENT.includes(route) || IN_PLAY.includes(route)) {
      stopMusic();
      return;
    }
    const wanted = 'musicTitle';
    if (audioIsUnlocked()) {
      playMusic(wanted);
      return;
    }
    /*
     * Not unlocked yet, which on a first visit is every route up to the tap
     * on Play. Ask again on the next gesture rather than giving up for the
     * session: `unlockAudioOnFirstTap` has already started the context by
     * the time this listener runs, because it listens in the capture phase.
     */
    const retry = (): void => {
      playMusic(wanted);
    };
    window.addEventListener('pointerup', retry, { once: true });
    window.addEventListener('keyup', retry, { once: true });
    return () => {
      window.removeEventListener('pointerup', retry);
      window.removeEventListener('keyup', retry);
    };
  }, [route]);
}
