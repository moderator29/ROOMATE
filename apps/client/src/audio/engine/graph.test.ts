/**
 * The bus graph: mute is zero, each slider moves only its own bus, the
 * interface bus is silent, and a duck is a ramp that comes back.
 *
 * A Web Audio context is not available under the test runner, so this
 * builds the graph on a small stand-in that records what each gain was
 * asked to reach. It checks the wiring and the numbers, not the speakers.
 */

import { describe, expect, it } from 'vitest';
import { AUDIO_DUCKING, SOUND_BUSES } from '@roomate/content';
import { SOUND_IDS, SOUNDS } from '../sounds.ts';
import { buildGraph, duckPulse, setBusLevels, type BusLevels } from './graph.ts';

interface FakeParam {
  value: number;
  /** The last target a ramp was asked for, or the value if none. */
  target: number;
  readonly targets: number[];
  setTargetAtTime(target: number): void;
  cancelScheduledValues(): void;
}

interface FakeGain {
  readonly gain: FakeParam;
  readonly outputs: unknown[];
  connect(node: unknown): void;
}

function param(): FakeParam {
  const p: FakeParam = {
    value: 1,
    target: 1,
    targets: [],
    setTargetAtTime(target) {
      p.target = target;
      p.targets.push(target);
    },
    cancelScheduledValues() {
      // Nothing scheduled in the stand-in.
    },
  };
  return p;
}

function fakeContext(): { context: AudioContext; gains: FakeGain[] } {
  const gains: FakeGain[] = [];
  const context = {
    currentTime: 0,
    createGain(): FakeGain {
      const node: FakeGain = {
        gain: param(),
        outputs: [],
        connect(to) {
          node.outputs.push(to);
        },
      };
      gains.push(node);
      return node;
    },
  };
  return { context: context as unknown as AudioContext, gains };
}

const LEVELS: BusLevels = {
  master: 0.9,
  muted: false,
  music: 0.7,
  ambience: 0.8,
  world: 0.9,
  voice: 1,
};

function gainOf(node: GainNode): FakeParam {
  return node.gain as unknown as FakeParam;
}

describe('the bus graph', () => {
  it('builds one slider and one duck per bus, all into the master', () => {
    const { context } = fakeContext();
    const destination = {} as AudioNode;
    const graph = buildGraph(context, destination);
    expect(Object.keys(graph.inputs).sort()).toEqual([...SOUND_BUSES].sort());
    expect((graph.master as unknown as FakeGain).outputs).toEqual([destination]);
    for (const bus of SOUND_BUSES) {
      expect((graph.ducks[bus] as unknown as FakeGain).outputs).toEqual([graph.master]);
    }
  });

  it('keeps the interface bus silent: no control has a sound', () => {
    const { context } = fakeContext();
    const graph = buildGraph(context, {} as AudioNode);
    setBusLevels(graph, LEVELS);
    expect(gainOf(graph.inputs.ui).value).toBe(0);
    expect(gainOf(graph.inputs.ui).targets).toEqual([]);
    // And nothing in the set is routed to it in the first place.
    for (const id of SOUND_IDS) expect(['music', 'ambience', 'sfx']).toContain(SOUNDS[id].channel);
  });

  it('moves only its own bus when one slider moves', () => {
    const { context } = fakeContext();
    const graph = buildGraph(context, {} as AudioNode);
    setBusLevels(graph, LEVELS);
    setBusLevels(graph, { ...LEVELS, ambience: 0.2 });
    expect(gainOf(graph.inputs.ambience).target).toBe(0.2);
    expect(gainOf(graph.inputs.music).target).toBe(0.7);
    expect(gainOf(graph.inputs.world).target).toBe(0.9);
    expect(gainOf(graph.inputs.voice).target).toBe(1);
    expect(gainOf(graph.master).target).toBe(0.9);
  });

  it('gives zero output when muted', () => {
    const { context } = fakeContext();
    const graph = buildGraph(context, {} as AudioNode);
    setBusLevels(graph, { ...LEVELS, muted: true });
    expect(gainOf(graph.master).target).toBe(0);
  });

  it('ducks the music for a coin and brings it back, leaving the city alone', () => {
    const { context } = fakeContext();
    const graph = buildGraph(context, {} as AudioNode);
    duckPulse(graph, AUDIO_DUCKING.accent);
    expect(gainOf(graph.ducks.music).targets).toEqual([AUDIO_DUCKING.accent.music, 1]);
    expect(gainOf(graph.ducks.ambience).targets).toEqual([]);
    expect(gainOf(graph.ducks.world).targets).toEqual([]);
  });
});
