/**
 * Clip it: record the last bit, re-staged, with the ROOMATE frame on it.
 *
 * The scene's canvas is captured as a stream and drawn, frame by frame, onto
 * a second canvas with the catch cam's live zoom, the line being said as a
 * caption, and the frame (the wordmark, the episode, the tag line). That
 * canvas is what MediaRecorder records. No server, no upload: the clip is a
 * file on the device until the player shares or saves it
 * (`docs/design/COMEDY.md` §4).
 */

import { MOTTO, t } from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { sceneCanvas } from '../CatchCam.tsx';
import { actorName, isSelf } from '../names.ts';
import { useComedyView } from '../useComedyView.ts';

/** The clip's width at most, in pixels: small enough to send in a chat. */
const CLIP_WIDTH = 1280;
const FPS = 30;
/** A beat of the room after the bit ends, so the clip does not cut on a line. */
const TAIL_MS = 500;

const TYPES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

/** Whether this browser can record a clip at all. */
export function canRecordClips(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype &&
    TYPES.some((type) => MediaRecorder.isTypeSupported(type))
  );
}

/** The first recording format this browser supports. */
function clipType(): string {
  return TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? 'video/webm';
}

/** The colours of the frame, read from the game's own tokens. */
function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value === '' ? fallback : value;
}

/** A file name from the episode title: `roomate-the-milk-situation.webm`. */
export function clipName(title: string, type: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `roomate-${slug === '' ? 'clip' : slug}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
}

/**
 * Records while `stage` plays the bit again, and returns the clip as a file.
 * Throws when the scene is not there or the browser cannot record.
 */
export async function recordClip(stage: () => Promise<void>, title: string): Promise<File> {
  const scene = sceneCanvas();
  if (scene === null || !canRecordClips()) throw new Error('No scene to record.');

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  const source = scene.captureStream(FPS);
  video.srcObject = source;
  await video.play();

  const box = scene.getBoundingClientRect();
  const out = document.createElement('canvas');
  out.width = Math.min(CLIP_WIDTH, Math.round(box.width * window.devicePixelRatio));
  out.height = Math.round((out.width * box.height) / box.width);
  const ctx = out.getContext('2d');
  if (ctx === null) throw new Error('No 2D context for the clip.');

  const look = {
    night: token('--c-night-deep', '#14121c'),
    cream: token('--c-cream', '#f6efe2'),
    soft: token('--c-cream-soft', '#cfc6b6'),
    gold: token('--c-gold', '#f2b43c'),
    display: token('--font-display', 'sans-serif'),
    text: token('--font-text', 'sans-serif'),
  };

  let frame = 0;
  const draw = (): void => {
    drawScene(ctx, video, scene, box, out);
    drawCaption(ctx, out, look);
    drawFrame(ctx, out, title, look);
    frame = requestAnimationFrame(draw);
  };
  draw();

  const stream = out.captureStream(FPS);
  const type = clipType();
  const recorder = new MediaRecorder(stream, { mimeType: type });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      resolve();
    };
  });

  try {
    recorder.start(250);
    await stage();
    await new Promise((resolve) => window.setTimeout(resolve, TAIL_MS));
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    await stopped;
    cancelAnimationFrame(frame);
    for (const track of [...source.getTracks(), ...stream.getTracks()]) track.stop();
    video.srcObject = null;
  }

  const blob = new Blob(chunks, { type });
  if (blob.size === 0) throw new Error('The clip came out empty.');
  return new File([blob], clipName(title, type), { type });
}

/** The scene, with whatever zoom the catch cam has on it this frame. */
function drawScene(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  scene: HTMLCanvasElement,
  box: DOMRect,
  out: HTMLCanvasElement,
): void {
  const k = out.width / box.width;
  const style = getComputedStyle(scene);
  const matrix = style.transform === 'none' ? new DOMMatrix() : new DOMMatrix(style.transform);
  const [ox = 0, oy = 0] = style.transformOrigin.split(' ').map((v) => Number.parseFloat(v));
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.scale(k, k);
  ctx.translate(ox, oy);
  ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
  ctx.translate(-ox, -oy);
  ctx.drawImage(video, 0, 0, box.width, box.height);
  ctx.restore();
}

interface Look {
  readonly night: string;
  readonly cream: string;
  readonly soft: string;
  readonly gold: string;
  readonly display: string;
  readonly text: string;
}

/** The line being said, as a caption with the speaker's name. */
function drawCaption(ctx: CanvasRenderingContext2D, out: HTMLCanvasElement, look: Look): void {
  const line = useComedyView.getState().bubbles.at(-1);
  if (line === undefined) return;
  const who = isSelf(line.actorId) ? useProfile.getState().name : actorName(line.actorId);
  const size = Math.round(out.height * 0.05);
  ctx.save();
  ctx.font = `700 ${String(size)}px ${look.display}`;
  const text = who === '' ? line.text : `${who}: ${line.text}`;
  const width = Math.min(out.width * 0.86, ctx.measureText(text).width + size * 1.4);
  const x = (out.width - width) / 2;
  /* High enough to clear the sign-off in the bottom corner. */
  const y = out.height * 0.76;
  ctx.fillStyle = look.night;
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  ctx.roundRect(x, y, width, size * 1.8, size * 0.5);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = look.cream;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, out.width / 2, y + size * 0.9, width - size);
  ctx.restore();
}

/**
 * The ROOMATE frame: the wordmark and the tag line, the episode, and the
 * motto signing the clip off in the bottom corner, in its two halves.
 */
function drawFrame(
  ctx: CanvasRenderingContext2D,
  out: HTMLCanvasElement,
  title: string,
  look: Look,
): void {
  const pad = Math.round(out.height * 0.035);
  const border = Math.max(4, Math.round(out.height * 0.012));
  ctx.save();
  ctx.strokeStyle = look.cream;
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, out.width - border, out.height - border);

  const mark = Math.round(out.height * 0.055);
  ctx.font = `800 ${String(mark)}px ${look.display}`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = look.gold;
  ctx.fillText('ROOMATE', pad + border, pad + border);

  const small = Math.round(out.height * 0.034);
  ctx.font = `700 ${String(small)}px ${look.display}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = look.cream;
  const day = useGameStore.getState().clock.day;
  ctx.fillText(t('recap.episode', { day, title }), out.width - pad - border, pad + border);

  const tag = Math.round(out.height * 0.03);
  ctx.textAlign = 'left';
  ctx.font = `700 ${String(tag)}px ${look.display}`;
  ctx.fillStyle = look.soft;
  ctx.fillText(t('comedy.frame.tag'), pad + border, pad + border + mark * 1.1);

  /* The sign-off: the calm half small and soft, the raccoons' answer under it. */
  const right = out.width - pad - border;
  const foot = out.height - pad - border;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.font = `800 ${String(small)}px ${look.display}`;
  ctx.fillStyle = look.cream;
  ctx.fillText(MOTTO.chaos, right, foot);
  ctx.font = `600 ${String(tag)}px ${look.text}`;
  ctx.fillStyle = look.soft;
  ctx.fillText(MOTTO.calm, right, foot - small * 1.25);
  ctx.restore();
}
