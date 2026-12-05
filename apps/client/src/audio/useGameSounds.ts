/**
 * Wires what happens in the flat to what the player hears.
 *
 * Simulation events are the server's word, so these sounds are the honest
 * ones: the fridge sound plays when the fridge really opened, for everybody
 * in the room, not when a button was tapped.
 */

import { useEffect, useRef } from 'react';
import { useNet } from '../net/NetProvider.tsx';
import { useNetStore } from '../net/store.ts';
import { playSound, startMusic } from './bus.ts';

export function useGameSounds(): void {
  const net = useNet();
  const status = useNetStore((s) => s.status);
  const previousStatus = useRef(status);

  useEffect(() => {
    return net.onSimEvent((event) => {
      switch (event.kind) {
        case 'fridgeOpen':
          void playSound('fridgeOpen');
          break;
        case 'fridgeClose':
          void playSound('fridgeClose');
          break;
        case 'emote':
          void playSound('emote');
          break;
        default:
          // Needs, the clock and chore outcomes land with Agent A3's systems;
          // they get their own sounds when those arrive.
          break;
      }
    });
  }, [net]);

  useEffect(() => {
    const before = previousStatus.current;
    previousStatus.current = status;
    if (status === before) return;
    if (status === 'connected') {
      void playSound('success');
      startMusic();
    }
    if (status === 'reconnecting' || status === 'failed') {
      void playSound('error');
    }
  }, [status]);
}
