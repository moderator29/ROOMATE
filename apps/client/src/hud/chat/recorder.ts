/**
 * Holding the record button: the microphone, a recorder, and a clip.
 *
 * Browser APIs only — `getUserMedia` and `MediaRecorder` — and no library.
 * The microphone is asked for the first time the player holds the button,
 * never before, and the tracks are stopped the moment a clip ends so the
 * browser's recording light goes off with it.
 *
 * The recorder asks for one channel and a low bit rate, because a voice
 * note is speech heard through a phone speaker and every byte is relayed to
 * three other people. It stops itself at the cap, so a thumb resting on the
 * button cannot run past ten seconds.
 */

import { CHAT_GUARD } from '@roomate/content';
import type { VoiceMime } from '@roomate/shared';

/** What a finished recording hands back. */
export interface Clip {
  readonly mime: VoiceMime;
  readonly durationMs: number;
  readonly data: Uint8Array<ArrayBuffer>;
}

/** Why a recording could not start. */
export type RecordFailure = 'denied' | 'unsupported';

/** What the browser can record into, best first, and the container each one is. */
const FORMATS: readonly { readonly type: string; readonly mime: VoiceMime }[] = [
  { type: 'audio/webm;codecs=opus', mime: 'audio/webm' },
  { type: 'audio/ogg;codecs=opus', mime: 'audio/ogg' },
  { type: 'audio/webm', mime: 'audio/webm' },
  { type: 'audio/mp4', mime: 'audio/mp4' },
];

/** True when this browser could record a voice note at all. */
export function canRecord(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    FORMATS.some((format) => MediaRecorder.isTypeSupported(format.type))
  );
}

/** One recording in progress. */
export interface Recording {
  /** Finish and hand the clip back, or null if it was too short to send. */
  readonly stop: () => Promise<Clip | null>;
  /** Throw it away. Nothing is sent. */
  readonly cancel: () => void;
  /** Resolves when the recorder has stopped itself at the cap. */
  readonly capped: Promise<void>;
}

/**
 * Start recording. Rejects with a `RecordFailure` when the browser cannot,
 * or the player said no to the microphone.
 */
export async function startRecording(): Promise<Recording> {
  const format = FORMATS.find((candidate) => MediaRecorder.isTypeSupported(candidate.type));
  if (format === undefined || !canRecord()) throw failure('unsupported');

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
  } catch {
    throw failure('denied');
  }

  const recorder = new MediaRecorder(stream, {
    mimeType: format.type,
    audioBitsPerSecond: CHAT_GUARD.voiceBitsPerSecond,
  });
  const parts: Blob[] = [];
  recorder.addEventListener('dataavailable', (event) => {
    if (event.data.size > 0) parts.push(event.data);
  });

  const startedAt = performance.now();
  let stoppedAt = startedAt;
  const ended = new Promise<void>((resolve) => {
    recorder.addEventListener('stop', () => {
      stoppedAt = performance.now();
      for (const track of stream.getTracks()) track.stop();
      resolve();
    });
  });

  let resolveCapped: () => void = () => undefined;
  const capped = new Promise<void>((resolve) => {
    resolveCapped = resolve;
  });
  const cap = setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
    resolveCapped();
  }, CHAT_GUARD.voiceMaxMs);

  recorder.start();

  return {
    capped,
    stop: async () => {
      clearTimeout(cap);
      if (recorder.state === 'recording') recorder.stop();
      await ended;
      const durationMs = Math.min(CHAT_GUARD.voiceMaxMs, Math.round(stoppedAt - startedAt));
      if (durationMs < CHAT_GUARD.voiceMinMs || parts.length === 0) return null;
      const buffer = await new Blob(parts, { type: format.mime }).arrayBuffer();
      return { mime: format.mime, durationMs, data: new Uint8Array(buffer) };
    },
    cancel: () => {
      clearTimeout(cap);
      parts.length = 0;
      if (recorder.state === 'recording') recorder.stop();
      else for (const track of stream.getTracks()) track.stop();
    },
  };
}

/** A failure the caller can tell apart from any other thrown thing. */
export class RecordError extends Error {
  constructor(readonly reason: RecordFailure) {
    super(reason);
    this.name = 'RecordError';
  }
}

function failure(reason: RecordFailure): RecordError {
  return new RecordError(reason);
}
