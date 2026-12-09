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
 */

import { CHAT_WIRE, type VoiceMime } from '@roomate/shared';
import { getAudioSettings, onAudioSettingsChange, type AudioSettings } from '../../audio/bus.ts';
import { scheduleDrop, useChatStore } from './chatStore.ts';

/** How long a voice bubble lingers once the clip has finished. */
const LINGER_MS = 1_200;

/** A little grace past the wire's cap, for the container's own padding. */
const HARD_STOP_MS = CHAT_WIRE.voiceMaxMs + 400;

interface Queued {
  readonly key: string;
  readonly mime: VoiceMime;
  readonly data: Uint8Array<ArrayBuffer>;
}

const queue: Queued[] = [];
let current: HTMLAudioElement | null = null;

function volumeOf(settings: AudioSettings): number {
  return settings.muted ? 0 : Math.min(1, Math.max(0, settings.sfx * settings.master));
}

/** Put a clip in line. It plays when the one before it has finished. */
export function playVoice(key: string, mime: VoiceMime, data: Uint8Array<ArrayBuffer>): void {
  queue.push({ key, mime, data });
  if (current === null) next();
}

/** Stop everything: the flat was left, or the player turned voice off. */
export function stopAllVoice(): void {
  queue.length = 0;
  current?.pause();
  current = null;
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

  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    clearTimeout(hardStop);
    unlisten();
    audio.pause();
    URL.revokeObjectURL(url);
    useChatStore.getState().setPlaying(clip.key, false);
    scheduleDrop(clip.key, LINGER_MS);
    if (current === audio) current = null;
    next();
  };
  const hardStop = setTimeout(finish, HARD_STOP_MS);

  audio.addEventListener('playing', () => useChatStore.getState().setPlaying(clip.key, true));
  audio.addEventListener('ended', finish);
  audio.addEventListener('error', finish);
  audio.play().catch(finish);
}
