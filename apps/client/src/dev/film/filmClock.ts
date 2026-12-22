/**
 * The film's clocks, and the interface's state worked out from them.
 *
 * A reel on a directed set runs on the stage's own scene clock; a card or a
 * street reel keeps one of its own here. Either is exposed to the capture
 * script as `window.__styleFrame` by the reel that owns it.
 */

import { getCharacter, type ReelScript } from '@roomate/content';
import { clockPhase } from '@roomate/sim';
import type { SceneClock } from '../../comedy/directed/DirectedStage.tsx';
import { useGameStore } from '../../game/store.ts';

/** A clock that only moves when the frame loop moves it. */
export function ownClock(): SceneClock & { readonly advance: (seconds: number) => void } {
  const clock = {
    time: 0,
    ready: false,
    reset() {
      clock.time = 0;
    },
    advance(seconds: number) {
      clock.time += seconds;
    },
  };
  return clock;
}

function lerp(pair: readonly [number, number], k: number): number {
  return pair[0] + (pair[1] - pair[0]) * k;
}

/** The clock between its keys: held before the first and after the last. */
function keyed(
  keys: readonly { readonly t: number; readonly minute: number }[],
  time: number,
): number {
  const first = keys[0];
  if (first === undefined) return 0;
  let at = first.minute;
  for (let i = 0; i < keys.length; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a === undefined) continue;
    if (time < a.t) break;
    at =
      b === undefined || time >= b.t
        ? a.minute
        : a.minute + (b.minute - a.minute) * ((time - a.t) / (b.t - a.t));
  }
  return at;
}

/**
 * The household the interface reads: the clock, the meters and the room,
 * patched in only when something a player would see has changed.
 */
export function interfaceAt(script: ReelScript, seconds: number, time: number): () => void {
  const k = Math.min(1, Math.max(0, time / seconds));
  const minuteOfDay = Math.floor(
    script.clockKeys === undefined ? lerp(script.minutes, k) : keyed(script.clockKeys, time),
  );
  const clock = { day: script.day, minuteOfDay };
  const room = [...script.rooms].reverse().find((one) => one.t <= time)?.name ?? null;
  const meters = {
    health: Math.round(lerp(script.meters.health, k)),
    hunger: Math.round(lerp(script.meters.hunger, k)),
    sanity: Math.round(lerp(script.meters.sanity, k)),
  };
  return () => {
    const now = useGameStore.getState();
    const same =
      now.clock.minuteOfDay === minuteOfDay &&
      now.clock.day === clock.day &&
      now.roomName === room &&
      now.meters.health === meters.health &&
      now.meters.hunger === meters.hunger &&
      now.meters.sanity === meters.sanity;
    if (same) return;
    now.patch({ clock, phase: clockPhase(clock), roomName: room, meters });
  };
}

/** The flat's roommates as the phone and the household chip list them. */
export function castAsRoommates(script: ReelScript): void {
  const members = script.chat?.members ?? [];
  useGameStore.getState().patch({
    roommates: members.map((id) => ({
      id,
      name: getCharacter(id)?.name ?? id,
      level: 3,
      online: true,
      host: false,
      doing: 'At home',
      mark: 'heart',
      met: true,
    })),
  });
}
