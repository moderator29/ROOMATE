/**
 * The airport talks: ground and tower on the radio by the gate windows,
 * keyed to what the aircraft outside are doing, and the announcer over the
 * hall between them (`AIRPORT_RADIO` in `packages/content`).
 *
 * `RadioDesk` is the plan, plain and testable: it hears each aircraft
 * start a phase, queues the exchange that goes with it, and fills the quiet
 * with routine calls and the odd joke. `useAirportRadio` plays the plan
 * through the sound engine while the player is in the terminal, a radio line
 * louder the nearer he stands to a gate window.
 */

import { useEffect } from 'react';
import {
  AIRPORT_RADIO,
  AIRPORT_RADIO_EXCHANGES,
  AIRPORT_RADIO_FEEL,
  AIRPORT_RADIO_FILL,
  type AirportChannel,
} from '@roomate/content';
import { bufferAt, playBuffer } from './engine/engine.ts';
import { airfieldPoses } from '../world/airport/airfieldClock.ts';

const RADIO_BASE = '/assets/audio/radio';
const CHIME = 'pa-chime';
/** How often the desk looks at the airfield, milliseconds. */
const TICK_MS = 200;
/** An exchange queued while this many lines wait is dropped: the radio never falls minutes behind. */
const MAX_QUEUE = 4;

const CHANNEL: ReadonlyMap<string, AirportChannel> = new Map(
  AIRPORT_RADIO.map((line) => [line.id, line.channel]),
);

/** One thing for the speakers to play now. */
export interface RadioCue {
  readonly id: string;
  readonly channel: AirportChannel;
  /** Seconds from now: the line after its chime. */
  readonly delaySeconds: number;
}

/** A number from 0 to 1 from a counter: the desk's dice. */
function dice(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export class RadioDesk {
  private readonly phases = new Map<string, string>();
  private readonly queue: string[] = [];
  private busyUntil = 0;
  private nextFillAt: number;
  private fill = 0;
  private rolls = 0;

  constructor(now: number) {
    /* A first call soon after arriving, so the terminal is not silent. */
    this.nextFillAt = now + AIRPORT_RADIO_FEEL.minGapSeconds * 0.4;
  }

  /** The aircraft as they are now: a new phase queues its exchange. */
  hear(aircraft: readonly { readonly id: string; readonly phase: string }[]): void {
    for (const plane of aircraft) {
      const was = this.phases.get(plane.id);
      this.phases.set(plane.id, plane.phase);
      /* The first sight of an aircraft is not news: it was already doing this. */
      if (was === undefined || was === plane.phase) continue;
      const exchange = AIRPORT_RADIO_EXCHANGES[plane.phase];
      if (exchange !== undefined && this.queue.length < MAX_QUEUE) this.queue.push(...exchange);
    }
  }

  /**
   * What to play at `now`, if anything. `seconds` says how long a line
   * runs, or null while its file is still on its way (the line waits).
   */
  next(now: number, seconds: (id: string) => number | null): readonly RadioCue[] {
    if (now < this.busyUntil) return [];
    if (this.queue.length === 0 && now >= this.nextFillAt) {
      const group = AIRPORT_RADIO_FILL[this.fill % AIRPORT_RADIO_FILL.length] ?? [];
      this.fill += 1;
      this.queue.push(...group);
    }
    const id = this.queue[0];
    if (id === undefined) return [];
    const length = seconds(id);
    if (length === null) return [];
    this.queue.shift();
    const channel = CHANNEL.get(id) ?? 'radio';
    const lead = channel === 'hall' ? AIRPORT_RADIO_FEEL.chimeLeadSeconds : 0;
    this.busyUntil = now + lead + length + AIRPORT_RADIO_FEEL.turnSeconds;
    if (this.queue.length === 0) {
      this.rolls += 1;
      const { minGapSeconds, maxGapSeconds } = AIRPORT_RADIO_FEEL;
      this.nextFillAt =
        this.busyUntil + minGapSeconds + dice(this.rolls) * (maxGapSeconds - minGapSeconds);
    }
    const line: RadioCue = { id, channel, delaySeconds: lead };
    return channel === 'hall' ? [{ id: CHIME, channel: 'hall', delaySeconds: 0 }, line] : [line];
  }
}

/** How loud a radio line is where he stands: full at a gate window, gone past `hearMetres`. */
export function radioGainAt(x: number, z: number): number {
  const near = Math.min(
    ...AIRPORT_RADIO_FEEL.speakers.map((speaker) => Math.hypot(speaker.x - x, speaker.z - z)),
  );
  const share = Math.max(0, 1 - near / AIRPORT_RADIO_FEEL.hearMetres);
  return AIRPORT_RADIO_FEEL.radioGain * share * share;
}

function urlOf(id: string): string {
  return `${RADIO_BASE}/${id}.mp3`;
}

/** The airport's radio and announcements, while `active`, heard from where `at` stands. */
export function useAirportRadio(
  active: boolean,
  at: { readonly current: { readonly x: number; readonly z: number } },
): void {
  useEffect(() => {
    if (!active) return;
    const desk = new RadioDesk(performance.now() / 1000);
    const timer = window.setInterval(() => {
      const now = performance.now() / 1000;
      desk.hear(airfieldPoses());
      const cues = desk.next(now, (id) => {
        const buffer = bufferAt(urlOf(id));
        /* The chime for a hall line is asked for with it, so both are in together. */
        if (CHANNEL.get(id) === 'hall') bufferAt(urlOf(CHIME));
        return buffer === null ? null : buffer.duration;
      });
      for (const cue of cues) {
        const buffer = bufferAt(urlOf(cue.id));
        if (buffer === null) continue;
        const gain =
          cue.channel === 'hall'
            ? AIRPORT_RADIO_FEEL.hallGain
            : radioGainAt(at.current.x, at.current.z);
        if (gain <= 0.001) continue;
        playBuffer(buffer, { bus: 'world', gain, delaySeconds: cue.delaySeconds });
      }
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [active, at]);
}
