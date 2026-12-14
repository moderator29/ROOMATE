/**
 * Wires what happens in the flat to what the player hears.
 *
 * Simulation events are the server's word, so these sounds are the honest
 * ones: the fridge sound plays when the fridge really opened, for everybody
 * in the room, not when a button was tapped. A roommate across the flat
 * opening a drawer is heard here too, which is most of what makes a shared
 * flat feel inhabited.
 */

import { useEffect, useRef } from 'react';
import { useNet } from '../net/NetProvider.tsx';
import { useNetStore } from '../net/store.ts';
import { playSound } from './bus.ts';
import { playEvent } from './events.ts';
import { soundForVerb } from './verbVoice.ts';

export function useGameSounds(): void {
  const net = useNet();
  const status = useNetStore((s) => s.status);
  const previousStatus = useRef(status);
  /** The last hour we chimed, so one clock event per hour is one chime. */
  const chimedHour = useRef(-1);

  useEffect(() => {
    return net.onSimEvent((event) => {
      switch (event.kind) {
        case 'fridgeOpen':
          playSound('fridgeOpen');
          break;
        case 'fridgeClose':
          playSound('fridgeClose');
          break;
        case 'emote':
          playSound('emote');
          break;
        case 'need':
          // Only the bad news: a need recovering is its own reward.
          if (event.state === 'low') playEvent('need-low');
          if (event.state === 'critical') playEvent('need-critical');
          break;
        case 'clock': {
          const hour = Math.floor(event.minuteOfDay / 60);
          if (hour === chimedHour.current) break;
          chimedHour.current = hour;
          // A new day is a bigger noise than a new hour.
          playEvent(event.minuteOfDay === 0 ? 'day-turns' : 'hour-turns');
          break;
        }
        case 'gift':
          playEvent('gift-lands');
          break;
        case 'interaction': {
          /*
           * Somebody else's chore, in the object's own voice. Quieter than
           * the player's own, because it is happening across the room, and
           * only on the two beats that make a sound a listener can place.
           */
          const voice = soundForVerb(event.verb);
          if (voice === undefined) break;
          if (event.outcome === 'started') playSound(voice.start, { gain: 0.55 });
          if (event.outcome === 'done' && voice.finish !== undefined) {
            playSound(voice.finish, { gain: 0.55 });
          }
          if (event.outcome === 'refused') playSound('error', { gain: 0.5 });
          break;
        }
        default:
          // A build that meets an event it does not know stays quiet.
          break;
      }
    });
  }, [net]);

  useEffect(() => {
    const before = previousStatus.current;
    previousStatus.current = status;
    if (status === before) return;
    /*
     * Connecting makes no sound at all: the interface is not allowed one
     * (the founder, 9 December) and arriving in the flat already sounds
     * like arriving in the flat — the beds come up and the fridge starts.
     * Losing the connection does, because it is the one thing a player
     * needs to know without looking at the screen.
     */
    if (status === 'reconnecting' || status === 'failed') {
      playEvent('connection-lost');
    }
  }, [status]);
}
