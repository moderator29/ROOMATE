/**
 * The painted parts of the Deep End's front, drawn once on canvases: the
 * words cut in the stone band, the neon's halo on the wall (the wave and the
 * club's name), and the pool of light the neon throws on the wet pavement.
 * Each is a texture for a plain plane in `DeepEndFront`.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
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

/** The band's words, cut into the stone: a shadowed groove with a lit lower lip. */
export function bandTexture(stone: string, widthM: number): CanvasTexture | null {
  const band = DEEP_END_FRONT.facade.band;
  const h = 128;
  const w = Math.round((h * widthM) / band.heightM);
  const made = canvasOf(w, h);
  if (made === null) return null;
  const [canvas, ctx] = made;
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, w, h);
  ctx.font = '600 72px Georgia, "Times New Roman", serif';
  ctx.letterSpacing = '14px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,248,232,0.55)';
  ctx.fillText(band.words, w / 2, h / 2 + 3);
  ctx.fillStyle = 'rgba(52,40,28,0.85)';
  ctx.fillText(band.words, w / 2, h / 2);
  ctx.strokeStyle = 'rgba(60,46,30,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  return textureOf(canvas);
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
  ctx.letterSpacing = '10px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [blur, colour, width] of [
    [48, 'rgba(255,90,168,0.8)', 14],
    [16, 'rgba(255,90,168,0.9)', 6],
    [4, 'rgba(255,214,236,1)', 2.5],
  ] as const) {
    ctx.shadowColor = F.neonWarm;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.strokeText(n.words, px(0), py(n.yM));
  }
  /* The letters filled, so the name reads from across the road and not only its glow. */
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(255,150,200,1)';
  ctx.fillText(n.words, px(0), py(n.yM));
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
