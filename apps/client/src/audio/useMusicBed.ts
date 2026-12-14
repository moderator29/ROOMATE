/**
 * The music, and which screen gets which bed.
 *
 * Two beds, sixteen seconds each and written to loop: a bright one over the
 * title and the menus, and a calm one under play. They cross-fade, so going
 * into the flat is a change of mood rather than a cut, and they ride the
 * music slider in Settings — separate from effects, so a player who wants
 * the flat's own sounds and no tune can have exactly that.
 *
 * Mounted on the shell beside `useSoundscape`, for the same reason: music must
 * not restart every time a scene remounts. It asks on every route change
 * rather than once, because audio only unlocks inside the player's first tap
 * and a bed started before that would never have begun.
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
    if (SILENT.includes(route)) {
      stopMusic();
      return;
    }
    const wanted = IN_PLAY.includes(route) ? 'musicPlay' : 'musicTitle';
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
