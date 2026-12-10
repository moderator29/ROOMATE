/**
 * Voice notes, out of the speaker, one at a time.
 *
 * A clip arrives as bytes from the server and is played once from memory:
 * it becomes a blob URL, an audio element plays it, and the URL is revoked
 * when it ends. Nothing is written anywhere. While it plays, the bubble over
 * the sender's head shows the moving waveform.
 *
 * The volume follows the game's own settings — the mute, the master and the
 * effects slider, read from the audio bus — and follows them mid-clip, so a
 * player who turns the game down while somebody is talking is obeyed at
 * once. The playback is cut at the wire's ten seconds whatever the clip
 * says about itself, because a sender can lie about a duration.
 *
 * One clip plays at a time and the queue is bounded. Each clip owns exactly
 * one tidy-up — the blob URL revoked, the settings listener dropped, the cut
 * timer cleared — and it runs once, whether the clip ended, failed, ran long
 * or was stopped (audit 2026-12-09, finding 18).
 */

import { CHAT_GUARD } from '@roomate/content';
import { CHAT_WIRE, type VoiceMime } from '@roomate/shared';
import { getAudioSettings, onAudioSettingsChange, type AudioSettings } from '../../audio/bus.ts';
import { scheduleDrop, useChatStore } from './chatStore.ts';

/** A little grace past the wire's cap, for the container's own padding. */
const HARD_STOP_MS = CHAT_WIRE.voiceMaxMs + 400;

interface Queued {
  readonly key: string;
  readonly mime: VoiceMime;
  readonly data: Uint8Array<ArrayBuffer>;
}

const queue: Queued[] = [];
let current: HTMLAudioElement | null = null;
/** Lets go of whatever the clip that is playing is holding. Null when none is. */
let release: (() => void) | null = null;

function volumeOf(settings: AudioSettings): number {
  return settings.muted ? 0 : Math.min(1, Math.max(0, settings.sfx * settings.master));
}

/**
 * Put a clip in line. It plays when the one before it has finished.
 *
 * The line has an end: past `voiceQueueMax` the oldest clip still waiting is
 * dropped, so three flatmates recording at once cannot hold the speaker for
 * minutes with sound nobody asked to keep hearing.
 */
export function playVoice(key: string, mime: VoiceMime, data: Uint8Array<ArrayBuffer>): void {
  queue.push({ key, mime, data });
  while (queue.length > CHAT_GUARD.voiceQueueMax) {
    const dropped = queue.shift();
    if (dropped !== undefined) scheduleDrop(dropped.key, CHAT_GUARD.voiceLingerMs);
  }
  if (current === null) next();
}

/** Stop everything: the flat was left, or the player turned voice off. */
export function stopAllVoice(): void {
  queue.length = 0;
  // Tidy up properly rather than dropping the element: the old code left the
  // blob URL and the settings listener behind, and left the cut timer running
  // to start the *next* clip a moment later (finding 18).
  release?.();
}

function next(): void {
  const clip = queue.shift();
  if (clip === undefined) return;

  const url = URL.createObjectURL(new Blob([clip.data], { type: clip.mime }));
  const audio = new Audio(url);
  current = audio;
  audio.volume = volumeOf(getAudioSettings());
  const unlisten = onAudioSettingsChange((settings) => {
    audio.volume = volumeOf(settings);
  });

  let done = false;
  /** Everything this clip holds, let go of once. `onwards` plays the next one. */
  const finish = (onwards: boolean): void => {
    if (done) return;
    done = true;
    clearTimeout(hardStop);
    unlisten();
    audio.pause();
    URL.revokeObjectURL(url);
    useChatStore.getState().setPlaying(clip.key, false);
    scheduleDrop(clip.key, CHAT_GUARD.voiceLingerMs);
    if (current === audio) {
      current = null;
      release = null;
    }
    if (onwards) next();
  };
  release = () => finish(false);
  const hardStop = setTimeout(() => finish(true), HARD_STOP_MS);

  audio.addEventListener('playing', () => useChatStore.getState().setPlaying(clip.key, true));
  audio.addEventListener('ended', () => finish(true));
  audio.addEventListener('error', () => finish(true));
  audio.play().catch(() => finish(true));
}
