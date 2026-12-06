/**
 * The bathroom's tail.
 *
 * Tile has nothing in it to absorb a sound, so a step in there rings and a
 * step on the landing does not. Rather than hold two copies of every sound,
 * the room takes a send: a tap off the master bus into a short reverb, with
 * the wet amount driven by how far into the bathroom the raccoon is. At zero
 * it is silent and costs a multiply; in the doorway it is already half up.
 *
 * The impulse is generated, not a file: noise under an exponential decay is
 * exactly what a small hard room measures like, and it saves a download.
 */

import { Howler } from 'howler';

/** Long enough to hear tile, short enough not to smear the footsteps. */
const SECONDS = 0.55;
const DECAY = 7.2;
/** Full wet, at the middle of the bathroom. A send, not a swimming pool. */
const MAX_WET = 0.3;
/** How fast the send follows the raccoon. Slow enough to be a room, not a knob. */
const RAMP = 0.25;

interface Send {
  readonly context: AudioContext;
  readonly wet: GainNode;
}

let send: Send | null = null;
let failed = false;

function impulse(context: AudioContext): AudioBuffer {
  const length = Math.max(1, Math.round(context.sampleRate * SECONDS));
  const buffer = context.createBuffer(2, length, context.sampleRate);
  // A fixed sequence, so the room sounds the same on every machine.
  let state = 0x5f3a_c91d;
  const random = (): number => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      data[i] = (random() * 2 - 1) * Math.exp(-t * DECAY) * (1 - t);
    }
  }
  return buffer;
}

function ensure(): Send | null {
  if (send !== null || failed) return send;
  const context: AudioContext | undefined = Howler.ctx;
  const master: GainNode | undefined = Howler.masterGain;
  if (!context || !master) return null;
  try {
    const convolver = context.createConvolver();
    convolver.buffer = impulse(context);
    const wet = context.createGain();
    wet.gain.value = 0;
    master.connect(convolver);
    convolver.connect(wet);
    wet.connect(context.destination);
    send = { context, wet };
    return send;
  } catch {
    // No convolver on this browser: the flat simply has a drier bathroom.
    failed = true;
    return null;
  }
}

/**
 * How wet the room is, 0 to 1. Mute is handled upstream: the send taps the
 * master bus, so silence in gives silence out.
 */
export function setRoomWet(amount: number): void {
  const active = ensure();
  if (!active) return;
  const target = Math.min(1, Math.max(0, amount)) * MAX_WET;
  const { gain } = active.wet;
  if (Math.abs(gain.value - target) < 0.001) return;
  gain.setTargetAtTime(target, active.context.currentTime, RAMP);
}

/**
 * What the send is doing: whether it was built, how wet it is right now, and
 * how long its tail is. Read-only, and read by the audio proof script — the
 * alternative is trusting that a node nobody can see is connected.
 */
export function roomReverbProbe(): { ready: boolean; wet: number; tail: number } {
  if (!send) return { ready: false, wet: 0, tail: 0 };
  return { ready: true, wet: send.wet.gain.value, tail: SECONDS };
}
