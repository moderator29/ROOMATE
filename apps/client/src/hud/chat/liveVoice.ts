/**
 * Live voice: talking out loud to the raccoons near you.
 *
 * One WebRTC peer connection per pair of players, made only while **both**
 * of them have their microphone open, both have live voice switched on and
 * neither has muted the other. The flat's room carries the signalling
 * (offer, answer, candidates) to the one player named; the sound goes peer
 * to peer and never through the server.
 *
 * Both microphones, not one, because a connection is not free to the player
 * who merely listens: answering an offer completes ICE, and ICE hands the
 * offerer this device's addresses. So the pair is a call two people chose to
 * be in — an open microphone is the choosing — and an offer from anybody
 * else is dropped without a connection ever being built (`#onSignal`).
 *
 * Each pair has one audio transceiver, opened in both directions when the
 * call is made. Turning a microphone on or off later swaps the track on it
 * (`replaceTrack`), so a mic tap is instant and never renegotiates.
 *
 * What comes in plays through the game's own audio context: a gain for
 * distance (`liveGain`: full at arm's length, gone across the room) times
 * the player's volume settings, and a gentle pan for which side they are
 * on. The lower-id player of a pair always makes the offer, so two players
 * who turn their mics on in the same moment do not both call each other.
 *
 * **What this does not promise, 10 December.** "The raccoons near you" is
 * true of an honest client and not yet true of a rewritten one. The server
 * relays a signal only between players within `LIVE_VOICE.callMetres` of
 * each other, but it learns where a joining player stands from that player:
 * `HouseRoom.#firstPose` accepts the pose sent with the join, and with no
 * previous pose to compare it against the speed check cannot run, so it is
 * clamped only to the bounds of the whole place. A modified client can
 * therefore join standing next to anyone it names, and the distance gate
 * will agree that it is standing there.
 *
 * What still holds is the consent gate, and it is the one that matters for
 * the leak the audit found: the pair must both have live voice on and both
 * have a microphone open, and an offer from anybody else is dropped before
 * a connection exists. So the exposure is not "everybody in a public
 * place", as it was, but "the people who are already talking out loud".
 * That is a real reduction and not the guarantee this comment used to
 * imply. The fix belongs on the server — a join pose has to be checked
 * against the place's own arrival point, which means the server needs the
 * place geometry it does not have today. Backlog B-041.
 */

import { Howler } from 'howler';
import { LIVE_VOICE, liveGain, livePan } from '@roomate/content';
import type { RtcSignal, RtcSignalIntent } from '@roomate/shared';
import { getAudioSettings } from '../../audio/bus.ts';
import { liveSignals } from './liveSignals.ts';

/** Where somebody is standing, in metres on the floor. */
export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** What the manager is told about everyone else, each time the roster changes. */
export interface LivePeerInfo {
  readonly id: string;
  readonly liveMic: boolean;
}

export interface LiveVoiceDeps {
  readonly send: (signal: RtcSignalIntent) => void;
  /** Where a player is now; null when they are not in the flat. */
  readonly spotOf: (id: string) => Spot | null;
  /** Who is audibly talking, written a few times a second. */
  readonly onSpeaking: (ids: readonly string[]) => void;
}

interface Peer {
  readonly id: string;
  readonly pc: RTCPeerConnection;
  transceiver: RTCRtpTransceiver | null;
  /** Candidates that arrived before the remote description did. */
  readonly early: RTCIceCandidateInit[];
  gain: GainNode | null;
  pan: StereoPannerNode | null;
  analyser: AnalyserNode | null;
  /** Holds the incoming stream: Chrome only feeds a remote stream to Web Audio while one is attached. */
  sink: HTMLAudioElement | null;
  /** How many audio tracks have arrived on this connection. */
  tracks: number;
}

/** Root mean square of a time-domain buffer: how loud, 0 to about 1. */
function levelOf(analyser: AnalyserNode, buffer: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(buffer);
  let sum = 0;
  for (const sample of buffer) sum += sample * sample;
  return Math.sqrt(sum / buffer.length);
}

function volume(): number {
  const settings = getAudioSettings();
  return settings.muted ? 0 : settings.sfx * settings.master;
}

export class LiveVoice {
  readonly #deps: LiveVoiceDeps;
  readonly #peers = new Map<string, Peer>();
  #selfId = '';
  #mic: MediaStream | null = null;
  #micAnalyser: AnalyserNode | null = null;
  /**
   * Whether this player takes part in live voice at all. Off until the
   * setting says otherwise, so a manager that has just been built answers
   * nobody: the place decides the default, and it is off in public.
   */
  #enabled = false;
  #wanted = new Set<string>();
  readonly #timer: ReturnType<typeof setInterval>;
  readonly #unlisten: () => void;
  readonly #buffer = new Float32Array(256);

  constructor(deps: LiveVoiceDeps) {
    this.#deps = deps;
    this.#unlisten = liveSignals.listen((signal) => {
      void this.#onSignal(signal);
    });
    this.#timer = setInterval(() => this.#follow(), LIVE_VOICE.gainUpdateMs);
  }

  /** The audio context the game already unlocked on its Play tap. */
  #context(): AudioContext {
    // Howler starts with `ctx` set to null, not undefined, until a Howl is built.
    const shared: AudioContext | null | undefined = Howler.ctx;
    if (shared !== null && shared !== undefined) return shared;
    // No Howl has been built yet: build the context the same way Howler would.
    return (Howler.ctx = new AudioContext());
  }

  /**
   * Bring the connections in line with the roster.
   *
   * A pair is called while both ends' microphones are open; it is hung up
   * when either goes off, when either is muted, or when somebody leaves.
   */
  sync(selfId: string, others: readonly LivePeerInfo[], muted: readonly string[]): void {
    this.#selfId = selfId;
    const wanted = new Set<string>();
    if (this.#enabled && selfId !== '' && this.#mic !== null) {
      for (const other of others) {
        if (muted.includes(other.id)) continue;
        if (!other.liveMic) continue;
        /*
         * Out of earshot is out of the call: the server will not carry the
         * signalling past `callMetres` either, so there is nothing to set
         * up. A distance this device does not know yet — a raccoon it has
         * had no snapshot of — is not a reason to refuse: the next pass,
         * a tenth of a second later, knows.
         */
        const apart = this.#apart(other.id);
        if (apart !== null && apart > LIVE_VOICE.callMetres) continue;
        wanted.add(other.id);
      }
    }
    this.#wanted = wanted;
    const present = new Set(others.map((other) => other.id));
    for (const id of [...this.#peers.keys()]) {
      if (wanted.has(id)) continue;
      /*
       * The caller of a pair decides when a call is over. The answering end
       * only hangs up for a reason of its own — a mute, a leaver, live
       * voice switched off, its own microphone closed — because its picture
       * of the other mic can be a patch behind the offer that just arrived.
       */
      const mine = selfId < id;
      const ownReason =
        muted.includes(id) || !present.has(id) || !this.#enabled || this.#mic === null;
      if (mine || ownReason) this.#hangUp(id, true);
    }
    for (const id of wanted) {
      if (!this.#peers.has(id) && selfId < id) void this.#call(id);
    }
  }

  /** Live voice switched on or off in the settings. Off hangs everything up. */
  setEnabled(enabled: boolean): void {
    this.#enabled = enabled;
    if (!enabled) for (const id of [...this.#peers.keys()]) this.#hangUp(id, true);
  }

  /** The microphone, or null for off. Swapped onto every call without renegotiating. */
  setMic(stream: MediaStream | null): void {
    this.#mic = stream;
    const track = stream?.getAudioTracks()[0] ?? null;
    for (const peer of this.#peers.values()) {
      void peer.transceiver?.sender.replaceTrack(track);
    }
    if (stream === null) {
      this.#micAnalyser = null;
      return;
    }
    const context = this.#context();
    const analyser = context.createAnalyser();
    analyser.fftSize = this.#buffer.length;
    context.createMediaStreamSource(stream).connect(analyser);
    this.#micAnalyser = analyser;
  }

  /** What a test or the debug overlay can read. */
  snapshot(): { id: string; state: string; tracks: number; gain: number }[] {
    return [...this.#peers.values()].map((peer) => ({
      id: peer.id,
      state: peer.pc.connectionState,
      tracks: peer.tracks,
      gain: peer.gain?.gain.value ?? 0,
    }));
  }

  dispose(): void {
    clearInterval(this.#timer);
    this.#unlisten();
    for (const id of [...this.#peers.keys()]) this.#hangUp(id, true);
  }

  #open(id: string): Peer {
    const pc = new RTCPeerConnection({ iceServers: liveSignals.iceServers() });
    const peer: Peer = {
      id,
      pc,
      transceiver: null,
      early: [],
      gain: null,
      pan: null,
      analyser: null,
      sink: null,
      tracks: 0,
    };
    pc.addEventListener('icecandidate', (event) => {
      if (event.candidate === null) return;
      this.#deps.send({ to: id, kind: 'ice', data: JSON.stringify(event.candidate.toJSON()) });
    });
    pc.addEventListener('track', (event) => this.#hear(peer, event));
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed') this.#hangUp(id, false);
    });
    this.#peers.set(id, peer);
    return peer;
  }

  async #call(id: string): Promise<void> {
    const peer = this.#open(id);
    peer.transceiver = peer.pc.addTransceiver('audio', { direction: 'sendrecv' });
    const track = this.#mic?.getAudioTracks()[0] ?? null;
    if (track !== null) await peer.transceiver.sender.replaceTrack(track);
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription(offer);
    this.#deps.send({ to: id, kind: 'offer', data: offer.sdp ?? '' });
  }

  async #onSignal(signal: RtcSignal): Promise<void> {
    if (!this.#enabled) return;
    try {
      switch (signal.kind) {
        case 'offer': {
          /*
           * The one place a connection is built for somebody else's message,
           * so it is the one place that could hand this device's addresses to
           * a stranger: answering completes ICE, and ICE candidates carry the
           * player's own addresses to whoever offered.
           *
           * So an offer is answered only from a peer this player is already
           * calling for — in `#wanted`, which means live voice on, that peer
           * not muted, and their microphone open — and only while this
           * player's own microphone is open. Anything else is dropped here,
           * before any peer connection exists. The server's own gate is not
           * enough on its own: it answers to switches, and a rewritten client
           * in a public place would otherwise collect an address from
           * everybody simply by offering them a call.
           */
          if (!this.#wanted.has(signal.from) || this.#mic === null) return;
          this.#hangUp(signal.from, false);
          const peer = this.#open(signal.from);
          await peer.pc.setRemoteDescription({ type: 'offer', sdp: signal.data });
          peer.transceiver = peer.pc.getTransceivers()[0] ?? null;
          if (peer.transceiver !== null) {
            peer.transceiver.direction = 'sendrecv';
            const track = this.#mic?.getAudioTracks()[0] ?? null;
            if (track !== null) await peer.transceiver.sender.replaceTrack(track);
          }
          const answer = await peer.pc.createAnswer();
          await peer.pc.setLocalDescription(answer);
          this.#deps.send({ to: signal.from, kind: 'answer', data: answer.sdp ?? '' });
          await this.#flush(peer);
          return;
        }
        case 'answer': {
          const peer = this.#peers.get(signal.from);
          if (peer === undefined || peer.pc.signalingState !== 'have-local-offer') return;
          await peer.pc.setRemoteDescription({ type: 'answer', sdp: signal.data });
          await this.#flush(peer);
          return;
        }
        case 'ice': {
          const peer = this.#peers.get(signal.from);
          if (peer === undefined) return;
          const candidate: unknown = JSON.parse(signal.data);
          if (typeof candidate !== 'object' || candidate === null) return;
          const init = candidate as RTCIceCandidateInit;
          if (peer.pc.remoteDescription === null) peer.early.push(init);
          else await peer.pc.addIceCandidate(init);
          return;
        }
        case 'bye':
          this.#hangUp(signal.from, false);
          return;
      }
    } catch {
      // A broken offer or candidate loses this one call; the next sync makes a new one.
      this.#hangUp(signal.from, false);
    }
  }

  async #flush(peer: Peer): Promise<void> {
    for (const candidate of peer.early.splice(0)) await peer.pc.addIceCandidate(candidate);
  }

  #hear(peer: Peer, event: RTCTrackEvent): void {
    peer.tracks += 1;
    const stream = event.streams[0] ?? new MediaStream([event.track]);
    const sink = new Audio();
    sink.muted = true;
    sink.srcObject = stream;
    void sink.play().catch(() => undefined);
    const context = this.#context();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = this.#buffer.length;
    const pan = context.createStereoPanner();
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(analyser);
    analyser.connect(pan).connect(gain).connect(context.destination);
    peer.sink = sink;
    peer.analyser = analyser;
    peer.pan = pan;
    peer.gain = gain;
  }

  /** How far away a peer is standing, or null when this device cannot tell. */
  #apart(id: string): number | null {
    const me = this.#deps.spotOf(this.#selfId);
    const them = this.#deps.spotOf(id);
    if (me === null || them === null) return null;
    return Math.hypot(them.x - me.x, them.z - me.z);
  }

  /** Volumes follow the raccoons; the speaking ring follows the voices. */
  #follow(): void {
    /*
     * Walking away ends the call, without waiting to be told: the server
     * hangs the pair up from its own copy of where everybody is, and this
     * end does the same from its own, so neither depends on the other.
     */
    for (const id of [...this.#peers.keys()]) {
      const apart = this.#apart(id);
      if (apart !== null && apart > LIVE_VOICE.callMetres) this.#hangUp(id, true);
    }
    const me = this.#deps.spotOf(this.#selfId);
    const level = volume();
    const speaking: string[] = [];
    if (
      this.#micAnalyser !== null &&
      levelOf(this.#micAnalyser, this.#buffer) > LIVE_VOICE.speakingLevel
    ) {
      speaking.push(this.#selfId);
    }
    /*
     * Only a voice that is playing needs the clock. Asking for it with nobody
     * connected would build an audio context on a page that has not been
     * tapped yet, and that is the browser's to refuse.
     */
    const live = [...this.#peers.values()].filter(
      (peer) => peer.gain !== null && peer.pan !== null,
    );
    const now = live.length === 0 ? 0 : this.#context().currentTime;
    for (const peer of live) {
      if (peer.gain === null || peer.pan === null) continue;
      const them = this.#deps.spotOf(peer.id);
      const metres =
        me === null || them === null ? Infinity : Math.hypot(them.x - me.x, them.z - me.z);
      // Eased over one update, so a voice never steps as somebody walks.
      peer.gain.gain.setTargetAtTime(liveGain(metres) * level, now, LIVE_VOICE.gainUpdateMs / 3000);
      peer.pan.pan.setTargetAtTime(
        me === null || them === null ? 0 : livePan(them.x - me.x),
        now,
        LIVE_VOICE.gainUpdateMs / 3000,
      );
      if (
        peer.analyser !== null &&
        levelOf(peer.analyser, this.#buffer) > LIVE_VOICE.speakingLevel
      ) {
        speaking.push(peer.id);
      }
    }
    this.#deps.onSpeaking(speaking);
  }

  #hangUp(id: string, tell: boolean): void {
    const peer = this.#peers.get(id);
    if (peer === undefined) return;
    this.#peers.delete(id);
    if (tell) this.#deps.send({ to: id, kind: 'bye', data: '' });
    peer.gain?.disconnect();
    if (peer.sink !== null) peer.sink.srcObject = null;
    peer.pc.close();
    // Still wanted, and ours to call: call again (a failed route, a fresh offer).
    if (!tell && this.#wanted.has(id) && this.#selfId < id && this.#enabled) {
      setTimeout(() => {
        if (this.#wanted.has(id) && !this.#peers.has(id)) void this.#call(id);
      }, 1_000);
    }
  }
}
