/**
 * The painted parts of the Deep End's front, drawn once on canvases: the
 * words cut in the stone band, the neon's halo on the wall (the wave and the
 * club's name), and the pool of light the neon throws on the wet pavement.
 * Each is a texture for a plain plane in `DeepEndFront`.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { DEEP_END_FRONT } from '@roomate/content';

/** Canvas pixels per metre for the halo. */
const HALO_PX = 128;

/** The halo plane: metres wide and tall, and its centre's height. */
export const HALO = { widthM: 8, tallM: 4, yM: 7.6 } as const;

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return ctx === null ? null : [canvas, ctx];
}

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * The band's words, cut deep into the stone: each letter a dark groove with
 * its upper edge in shadow and its lower lip catching the light, so they
 * read against pale stone from across the road.
 */
export function bandTexture(stone: string, widthM: number): CanvasTexture | null {
  const band = DEEP_END_FRONT.facade.band;
  const h = 128;
  const w = Math.round((h * widthM) / band.heightM);
  const made = canvasOf(w, h);
  if (made === null) return null;
  const [canvas, ctx] = made;
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, w, h);
  ctx.font = '700 80px Georgia, "Times New Roman", serif';
  ctx.letterSpacing = '16px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const x = w / 2;
  const y = h / 2 + 4;
  ctx.fillStyle = 'rgba(255,250,236,0.8)';
  ctx.fillText(band.words, x + 1, y + 4);
  ctx.fillStyle = 'rgba(30,22,14,0.95)';
  ctx.fillText(band.words, x, y);
  ctx.fillStyle = 'rgba(70,54,36,0.9)';
  ctx.fillText(band.words, x + 1, y + 2);
  ctx.fillStyle = 'rgba(30,22,14,0.55)';
  ctx.fillRect(0, 6, w, 5);
  ctx.fillRect(0, h - 11, w, 5);
  return textureOf(canvas);
}

/** A small, fixed hash: the same block gets the same tone every time. */
function blockTone(i: number, j: number): number {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Ashlar: limestone blocks in courses, each block a touch lighter or darker
 * than the next, the joints recessed. A colour map and a roughness map, one
 * tile of two courses and four blocks, repeated across the face in metres.
 */
export function ashlarTextures(stone: string): { map: CanvasTexture; rough: CanvasTexture } | null {
  const a = DEEP_END_FRONT.facade.ashlar;
  const blocks = 4;
  const w = 1024;
  const h = Math.round((w * 2 * a.courseM) / (blocks * a.blockM));
  const colour = canvasOf(w, h);
  const rough = canvasOf(w, h);
  if (colour === null || rough === null) return null;
  const [canvas, ctx] = colour;
  const [roughCanvas, rctx] = rough;
  const bw = w / blocks;
  const ch = h / 2;
  const joint = 4;
  ctx.fillStyle = '#6f5f45';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#ffffff';
  rctx.fillRect(0, 0, w, h);
  for (let row = 0; row < 2; row += 1)
    for (let k = -1; k <= blocks; k += 1) {
      const x0 = k * bw + (row === 1 ? bw / 2 : 0);
      const t = blockTone(k + blocks * row, row);
      ctx.fillStyle = stone;
      ctx.fillRect(x0 + joint / 2, row * ch + joint / 2, bw - joint, ch - joint);
      ctx.fillStyle =
        t > 0.5
          ? `rgba(255,248,230,${String((t - 0.5) * 0.22)})`
          : `rgba(60,44,26,${String((0.5 - t) * 0.22)})`;
      ctx.fillRect(x0 + joint / 2, row * ch + joint / 2, bw - joint, ch - joint);
      ctx.fillStyle = 'rgba(255,250,236,0.18)';
      ctx.fillRect(x0 + joint / 2, row * ch + ch - joint / 2 - 2, bw - joint, 2);
      const g = Math.round(190 + t * 50);
      rctx.fillStyle = `rgb(${String(g)},${String(g)},${String(g)})`;
      rctx.fillRect(x0 + joint / 2, row * ch + joint / 2, bw - joint, ch - joint);
    }
  const map = textureOf(canvas);
  const roughMap = new CanvasTexture(roughCanvas);
  for (const texture of [map, roughMap]) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / (blocks * a.blockM), 1 / (2 * a.courseM));
  }
  return { map, rough: roughMap };
}

/** The wave's line in front-local metres: x along the wall, y up. */
export function waveY(x: number, offset = 0): number {
  const v = DEEP_END_FRONT.facade.wave;
  return v.yM + offset + v.ampM * Math.sin((2 * Math.PI * v.waves * (x + v.widthM / 2)) / v.widthM);
}

/** The neon's glow on the wall: the wave's halo, and the club's name in pink tube. */
export function haloTexture(): CanvasTexture | null {
  const F = DEEP_END_FRONT;
  const w = HALO.widthM * HALO_PX;
  const h = HALO.tallM * HALO_PX;
  const made = canvasOf(w, h);
  if (made === null) return null;
  const [canvas, ctx] = made;
  const px = (x: number): number => (x + HALO.widthM / 2) * HALO_PX;
  const py = (y: number): number => (HALO.yM + HALO.tallM / 2 - y) * HALO_PX;
  const v = F.facade.wave;
  const wave = (offset: number): void => {
    ctx.beginPath();
    for (let i = 0; i <= 96; i += 1) {
      const x = -v.widthM / 2 + (v.widthM * i) / 96;
      if (i === 0) ctx.moveTo(px(x), py(waveY(x, offset)));
      else ctx.lineTo(px(x), py(waveY(x, offset)));
    }
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  for (const [blur, width, alpha] of [
    [70, 26, 0.35],
    [34, 16, 0.5],
    [14, 8, 0.7],
  ] as const) {
    ctx.shadowColor = F.neon;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = `rgba(65,224,232,${String(alpha)})`;
    ctx.lineWidth = width;
    wave(0);
    ctx.lineWidth = width * 0.7;
    wave(-0.42);
  }
  const n = F.name;
  ctx.font = `700 ${String(Math.round(n.tallM * HALO_PX))}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
  ctx.letterSpacing = '14px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  /*
   * The name as a tube: a wide pink glow, the tube itself, then a white-hot
   * core down its middle. The dark plate behind it is solid geometry.
   */
  const at = [px(0), py(n.yM)] as const;
  ctx.lineJoin = 'round';
  for (const [blur, colour, width] of [
    [60, 'rgba(255,90,168,0.9)', 12],
    [22, 'rgba(255,90,168,1)', 8],
    [8, 'rgba(255,170,212,1)', 4.5],
    [2, 'rgba(255,240,248,1)', 2],
  ] as const) {
    ctx.shadowColor = F.neonWarm;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.strokeText(n.words, at[0], at[1]);
  }
  return textureOf(canvas);
}

/** The pool on the pavement: warm at the door, cyan out across the wet stone, gone by the kerb. */
export function spillTexture(): CanvasTexture | null {
  const w = 512;
  const h = 256;
  const made = canvasOf(w, h);
  if (made === null) return null;
  const [canvas, ctx] = made;
  ctx.save();
  ctx.scale(1, h / w);
  const cyan = ctx.createRadialGradient(w / 2, w * 0.1, 0, w / 2, w * 0.1, w * 0.5);
  cyan.addColorStop(0, 'rgba(65,224,232,0.85)');
  cyan.addColorStop(0.5, 'rgba(65,224,232,0.35)');
  cyan.addColorStop(1, 'rgba(65,224,232,0)');
  ctx.fillStyle = cyan;
  ctx.fillRect(0, 0, w, w);
  const warm = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, w * 0.22);
  warm.addColorStop(0, 'rgba(255,176,102,0.75)');
  warm.addColorStop(1, 'rgba(255,176,102,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, w, w);
  ctx.restore();
  return textureOf(canvas);
}
