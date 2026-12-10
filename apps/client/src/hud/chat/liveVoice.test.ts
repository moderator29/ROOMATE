import { afterEach, describe, expect, it, vi } from 'vitest';
import { Howler } from 'howler';
import { LIVE_VOICE } from '@roomate/content';
import type { RtcSignalIntent } from '@roomate/shared';
import { liveSignals } from './liveSignals.ts';
import { LiveVoice } from './liveVoice.ts';

/** Reach the globals WebRTC and Web Audio live on, without a browser. */
const globals = globalThis as unknown as {
  RTCPeerConnection: unknown;
  AudioContext: unknown;
};

/** How many peer connections the code under test has built. */
let built = 0;

/**
 * Enough of an `RTCPeerConnection` for the signalling to run, and a counter.
 *
 * The count is the whole point of the live voice tests below: a connection
 * that is never built is a device whose addresses never left it.
 */
interface StubTransceiver {
  direction: string;
  readonly sender: { readonly replaceTrack: () => Promise<void> };
}

class CountedPeerConnection {
  connectionState = 'new';
  signalingState = 'stable';
  remoteDescription: unknown = null;
  readonly #transceiver: StubTransceiver = {
    direction: 'sendrecv',
    sender: { replaceTrack: (): Promise<void> => Promise.resolve() },
  };

  constructor() {
    built += 1;
  }

  addEventListener(): void {
    // Nothing in these tests fires an event.
  }

  addTransceiver(): StubTransceiver {
    return this.#transceiver;
  }

  getTransceivers(): StubTransceiver[] {
    return [this.#transceiver];
  }

  createOffer(): Promise<{ type: string; sdp: string }> {
    return Promise.resolve({ type: 'offer', sdp: 'offer-sdp' });
  }

  createAnswer(): Promise<{ type: string; sdp: string }> {
    return Promise.resolve({ type: 'answer', sdp: 'answer-sdp' });
  }

  setLocalDescription(): Promise<void> {
    return Promise.resolve();
  }

  setRemoteDescription(description: unknown): Promise<void> {
    this.remoteDescription = description;
    this.signalingState = 'have-remote-offer';
    return Promise.resolve();
  }

  addIceCandidate(): Promise<void> {
    return Promise.resolve();
  }

  close(): void {
    this.connectionState = 'closed';
  }
}

/** Just enough Web Audio for the microphone's own level meter. */
class StubAudioContext {
  currentTime = 0;

  createAnalyser(): {
    fftSize: number;
    connect: () => void;
    getFloatTimeDomainData: () => void;
  } {
    return { fftSize: 0, connect: () => undefined, getFloatTimeDomainData: () => undefined };
  }

  createMediaStreamSource(): { connect: (node: unknown) => unknown } {
    return { connect: (node: unknown) => node };
  }
}

/** A microphone stream, as far as live voice ever looks at one. */
function stubMic(): MediaStream {
  return {
    getAudioTracks: () => [{ kind: 'audio' }],
    getTracks: () => [{ kind: 'audio' }],
  } as unknown as MediaStream;
}

/** A manager with its outgoing signals collected. */
function manager(): { voice: LiveVoice; sent: RtcSignalIntent[] } {
  const sent: RtcSignalIntent[] = [];
  const voice = new LiveVoice({
    send: (signal) => sent.push(signal),
    spotOf: () => ({ x: 0, z: 0 }),
    onSpeaking: () => undefined,
  });
  return { voice, sent };
}

/** Let the signal handler's promise chain run out. */
async function settle(): Promise<void> {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
}

afterEach(() => {
  vi.useRealTimers();
  built = 0;
  // Leave Howler as it was found: the first test below reads its starting state.
  (Howler as unknown as { ctx: unknown }).ctx = null;
});

describe('live voice before anybody has tapped', () => {
  it('follows the raccoons without touching an audio context that is not there', () => {
    vi.useFakeTimers();
    // Howler's own starting state: no context until the first Howl.
    expect(Howler.ctx).toBeNull();
    const speaking: (readonly string[])[] = [];
    const voice = new LiveVoice({
      send: () => undefined,
      spotOf: () => ({ x: 0, z: 0 }),
      onSpeaking: (ids) => speaking.push(ids),
    });
    expect(() => vi.advanceTimersByTime(LIVE_VOICE.gainUpdateMs * 5)).not.toThrow();
    expect(speaking.length).toBeGreaterThan(0);
    expect(Howler.ctx).toBeNull();
    voice.dispose();
  });
});

/**
 * Audit 2026-12-09, finding 1: a relayed offer must not be answered just
 * because the setting is on. Answering completes ICE, and ICE candidates
 * carry this device's addresses to whoever offered, so a rewritten client in
 * a public place could collect an address from every player it offered a
 * call to. Each of these counts the peer connections built.
 */
describe('an offer from somebody this player is not calling', () => {
  it('is dropped without building a peer connection, with no microphone open', async () => {
    globals.RTCPeerConnection = CountedPeerConnection;
    globals.AudioContext = StubAudioContext;
    const { voice, sent } = manager();
    voice.setEnabled(true);
    voice.sync('zz', [{ id: 'aa', liveMic: false }], []);

    liveSignals.emit({ from: 'aa', kind: 'offer', data: 'v=0' });
    await settle();

    expect(built).toBe(0);
    expect(sent).toEqual([]);
    voice.dispose();
  });

  it('is dropped when the offerer has no microphone open either', async () => {
    globals.RTCPeerConnection = CountedPeerConnection;
    globals.AudioContext = StubAudioContext;
    const { voice, sent } = manager();
    voice.setEnabled(true);
    voice.setMic(stubMic());
    voice.sync('zz', [{ id: 'aa', liveMic: false }], []);

    liveSignals.emit({ from: 'aa', kind: 'offer', data: 'v=0' });
    await settle();

    expect(built).toBe(0);
    expect(sent).toEqual([]);
    voice.dispose();
  });

  it('is dropped from a player this one has muted', async () => {
    globals.RTCPeerConnection = CountedPeerConnection;
    globals.AudioContext = StubAudioContext;
    const { voice, sent } = manager();
    voice.setEnabled(true);
    voice.setMic(stubMic());
    voice.sync('zz', [{ id: 'aa', liveMic: true }], ['aa']);

    liveSignals.emit({ from: 'aa', kind: 'offer', data: 'v=0' });
    await settle();

    expect(built).toBe(0);
    expect(sent).toEqual([]);
    voice.dispose();
  });

  it('is answered when both microphones are open and nobody is muted', async () => {
    globals.RTCPeerConnection = CountedPeerConnection;
    globals.AudioContext = StubAudioContext;
    const { voice, sent } = manager();
    voice.setEnabled(true);
    voice.setMic(stubMic());
    // 'zz' is the higher id of the pair, so this end is the one that answers.
    voice.sync('zz', [{ id: 'aa', liveMic: true }], []);

    liveSignals.emit({ from: 'aa', kind: 'offer', data: 'v=0' });
    await settle();

    expect(built).toBe(1);
    expect(sent).toEqual([{ to: 'aa', kind: 'answer', data: 'answer-sdp' }]);
    voice.dispose();
  });
});
