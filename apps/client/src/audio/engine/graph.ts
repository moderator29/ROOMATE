/**
 * The bus graph, on Howler's own audio context (SOUND.md §4).
 *
 *   voice → bus slider → bus duck ─┐
 *                                  ├→ master (slider × mute) → Howler's master → speakers
 *   (music, ambience, world, voice, ui)
 *
 * Each bus has two gains in a row: the player's slider, and a duck the
 * engine rides with AudioParam ramps. Two nodes so a duck never fights a
 * slider, and neither is ever moved by a timer. The master sits upstream of
 * Howler's own master gain, so the bathroom's reverb send (which taps
 * Howler's master) hears the engine's voices as well as Howler's.
 */

import { SOUND_BUSES, type DuckDef, type SoundBus } from '@roomate/content';

export interface BusGraph {
  readonly context: AudioContext;
  readonly master: GainNode;
  /** Where a voice on each bus connects. */
  readonly inputs: Readonly<Record<SoundBus, GainNode>>;
  readonly ducks: Readonly<Record<SoundBus, GainNode>>;
}

export interface BusLevels {
  readonly master: number;
  readonly muted: boolean;
  readonly music: number;
  readonly ambience: number;
  readonly world: number;
  readonly voice: number;
}

/** A slider move is heard as a move, not a step: a 20 ms glide. */
const SLIDER_GLIDE = 0.02;

export function buildGraph(context: AudioContext, destination: AudioNode): BusGraph {
  const master = context.createGain();
  master.connect(destination);
  const inputs = {} as Record<SoundBus, GainNode>;
  const ducks = {} as Record<SoundBus, GainNode>;
  for (const bus of SOUND_BUSES) {
    const slider = context.createGain();
    const duck = context.createGain();
    slider.connect(duck);
    duck.connect(master);
    inputs[bus] = slider;
    ducks[bus] = duck;
  }
  // The interface bus is silent by rule, whatever is ever routed to it.
  inputs.ui.gain.value = 0;
  return { context, master, inputs, ducks };
}

function glide(param: AudioParam, value: number, context: AudioContext): void {
  param.cancelScheduledValues(context.currentTime);
  param.setTargetAtTime(value, context.currentTime, SLIDER_GLIDE);
}

export function setBusLevels(graph: BusGraph, levels: BusLevels): void {
  const { context } = graph;
  glide(graph.master.gain, levels.muted ? 0 : levels.master, context);
  glide(graph.inputs.music.gain, levels.music, context);
  glide(graph.inputs.ambience.gain, levels.ambience, context);
  glide(graph.inputs.world.gain, levels.world, context);
  glide(graph.inputs.voice.gain, levels.voice, context);
}

const DUCKED_BUSES = ['music', 'ambience', 'world'] as const;

/**
 * Dip the buses for a moment and bring them back: down over `attack`, back
 * over `release`. Ramps only, scheduled on the audio clock.
 */
export function duckPulse(graph: BusGraph, def: DuckDef): void {
  const now = graph.context.currentTime;
  for (const bus of DUCKED_BUSES) {
    const to = def[bus];
    if (to >= 1) continue;
    const param = graph.ducks[bus].gain;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(to, now, def.attack / 3);
    param.setTargetAtTime(1, now + def.attack, def.release / 3);
  }
}

/** Hold the buses down while something lasts (a voice speaking), or let go. */
export function duckHold(graph: BusGraph, def: DuckDef, held: boolean): void {
  const now = graph.context.currentTime;
  for (const bus of DUCKED_BUSES) {
    const to = def[bus];
    if (to >= 1) continue;
    const param = graph.ducks[bus].gain;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(held ? to : 1, now, (held ? def.attack : def.release) / 3);
  }
}

/** The graph's gains as they stand, for the probe. */
export function busReadout(graph: BusGraph): Readonly<Record<SoundBus | 'master', number>> {
  const read = (node: GainNode): number => Math.round(node.gain.value * 1000) / 1000;
  return {
    master: read(graph.master),
    music: read(graph.inputs.music) * read(graph.ducks.music),
    ambience: read(graph.inputs.ambience) * read(graph.ducks.ambience),
    world: read(graph.inputs.world) * read(graph.ducks.world),
    voice: read(graph.inputs.voice) * read(graph.ducks.voice),
    ui: read(graph.inputs.ui),
  };
}
