/**
 * The seafront's painted surfaces, drawn once on canvases at load.
 *
 * Generated rather than downloaded so the title costs no texture requests
 * and no licence: worn asphalt with grain and tar seams, hazard stripes for
 * the barrier arms and the crossbucks, and the tram's side with its windows,
 * doors and pinstripe. No text, no operator mark, no number.
 */

import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { SEAFRONT_COLOURS as C } from '@roomate/content';

/** A tiny seeded generator, so the asphalt is the same on every load. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function canvas(
  width: number,
  height: number,
): {
  readonly element: HTMLCanvasElement;
  readonly paint: CanvasRenderingContext2D;
} {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const paint = element.getContext('2d');
  if (paint === null) throw new Error('2D canvas unavailable');
  return { element, paint };
}

function finish(element: HTMLCanvasElement, repeat: boolean): CanvasTexture {
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Worn asphalt: base, fine grain, lighter aggregate, a few dark tar seams. */
export function asphaltTexture(base: string = C.asphalt): CanvasTexture {
  const { element, paint } = canvas(512, 512);
  const random = seeded(7);
  paint.fillStyle = base;
  paint.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i += 1) {
    const light = random() > 0.5;
    paint.fillStyle = light
      ? `rgba(255,255,255,${(0.04 + random() * 0.07).toFixed(3)})`
      : `rgba(0,0,0,${(0.05 + random() * 0.08).toFixed(3)})`;
    const size = random() < 0.92 ? 1 : 2;
    paint.fillRect(random() * 512, random() * 512, size, size);
  }
  for (let i = 0; i < 26; i += 1) {
    paint.fillStyle = `rgba(0,0,0,${(0.03 + random() * 0.05).toFixed(3)})`;
    paint.beginPath();
    paint.ellipse(
      random() * 512,
      random() * 512,
      20 + random() * 70,
      10 + random() * 40,
      random() * 3,
      0,
      Math.PI * 2,
    );
    paint.fill();
  }
  paint.strokeStyle = 'rgba(10,10,12,0.35)';
  paint.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    paint.beginPath();
    let x = random() * 512;
    let y = 0;
    paint.moveTo(x, y);
    while (y < 512) {
      x += (random() - 0.5) * 18;
      y += 10 + random() * 16;
      paint.lineTo(x, y);
    }
    paint.stroke();
  }
  return finish(element, true);
}

/** Diagonal hazard stripes, black on yellow. */
export function hazardTexture(): CanvasTexture {
  const { element, paint } = canvas(256, 64);
  paint.fillStyle = C.hazardYellow;
  paint.fillRect(0, 0, 256, 64);
  paint.fillStyle = C.hazardBlack;
  for (let x = -64; x < 256 + 64; x += 64) {
    paint.beginPath();
    paint.moveTo(x, 64);
    paint.lineTo(x + 32, 64);
    paint.lineTo(x + 64, 0);
    paint.lineTo(x + 32, 0);
    paint.closePath();
    paint.fill();
  }
  return finish(element, true);
}

/** The crossing deck: yellow plates with seams and wear where tyres run. */
export function deckTexture(): CanvasTexture {
  const { element, paint } = canvas(512, 128);
  const random = seeded(11);
  paint.fillStyle = C.deck;
  paint.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 5000; i += 1) {
    paint.fillStyle = `rgba(0,0,0,${(random() * 0.08).toFixed(3)})`;
    paint.fillRect(random() * 512, random() * 128, 1, 1);
  }
  paint.strokeStyle = 'rgba(40,30,10,0.55)';
  paint.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    paint.beginPath();
    paint.moveTo(x, 0);
    paint.lineTo(x, 128);
    paint.stroke();
  }
  paint.beginPath();
  paint.moveTo(0, 64);
  paint.lineTo(512, 64);
  paint.stroke();
  const wear = paint.createLinearGradient(0, 0, 512, 0);
  wear.addColorStop(0.2, 'rgba(60,50,40,0)');
  wear.addColorStop(0.32, 'rgba(60,50,40,0.25)');
  wear.addColorStop(0.44, 'rgba(60,50,40,0)');
  wear.addColorStop(0.58, 'rgba(60,50,40,0)');
  wear.addColorStop(0.7, 'rgba(60,50,40,0.25)');
  wear.addColorStop(0.82, 'rgba(60,50,40,0)');
  paint.fillStyle = wear;
  paint.fillRect(0, 0, 512, 128);
  return finish(element, false);
}

/** The platform's tactile strip: raised dots on yellow. */
export function tactileTexture(): CanvasTexture {
  const { element, paint } = canvas(128, 128);
  paint.fillStyle = C.tactile;
  paint.fillRect(0, 0, 128, 128);
  for (let y = 8; y < 128; y += 16) {
    for (let x = 8; x < 128; x += 16) {
      paint.fillStyle = 'rgba(255,255,255,0.35)';
      paint.beginPath();
      paint.arc(x - 1, y - 1, 4, 0, Math.PI * 2);
      paint.fill();
      paint.fillStyle = 'rgba(90,60,0,0.35)';
      paint.beginPath();
      paint.arc(x + 1, y + 1, 4, 0, Math.PI * 2);
      paint.fill();
    }
  }
  return finish(element, true);
}

/**
 * One side of a tram car: cream upper with a row of windows, teal lower with
 * a cream pinstripe, two sets of doors, the glass lit warm from inside.
 * 1024 wide for a 13.5 m car.
 */
export function tramSideTexture(): CanvasTexture {
  const { element, paint } = canvas(1024, 256);
  paint.fillStyle = C.tramUpper;
  paint.fillRect(0, 0, 1024, 256);
  paint.fillStyle = C.tramLower;
  paint.fillRect(0, 150, 1024, 106);
  paint.fillStyle = C.tramUpper;
  paint.fillRect(0, 168, 1024, 4);
  paint.fillStyle = C.tramRoof;
  paint.fillRect(0, 0, 1024, 14);

  const glass = (x: number, y: number, w: number, h: number): void => {
    const inside = paint.createLinearGradient(x, y, x, y + h);
    inside.addColorStop(0, C.tramInterior);
    inside.addColorStop(0.55, '#c99a63');
    inside.addColorStop(1, C.tramGlass);
    paint.fillStyle = 'rgba(30,30,30,0.9)';
    paint.fillRect(x - 4, y - 4, w + 8, h + 8);
    paint.fillStyle = inside;
    paint.fillRect(x, y, w, h);
    const sheen = paint.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.4, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.12)');
    paint.fillStyle = sheen;
    paint.fillRect(x, y, w, h);
  };

  const doors = [170, 780];
  for (const d of doors) {
    paint.fillStyle = C.tramLower;
    paint.fillRect(d - 4, 30, 88, 226);
    glass(d + 6, 44, 32, 90);
    glass(d + 46, 44, 32, 90);
    paint.fillStyle = 'rgba(0,0,0,0.5)';
    paint.fillRect(d + 40, 30, 3, 226);
  }
  const windows = [40, 270, 380, 490, 600, 900];
  for (const w of windows) glass(w, 42, 92, 84);
  return finish(element, false);
}

/** The tram's face: a cab window pair, two lamps, a teal apron. */
export function tramFaceTexture(): CanvasTexture {
  const { element, paint } = canvas(256, 256);
  paint.fillStyle = C.tramUpper;
  paint.fillRect(0, 0, 256, 256);
  paint.fillStyle = C.tramLower;
  paint.fillRect(0, 150, 256, 106);
  paint.fillStyle = C.tramUpper;
  paint.fillRect(0, 168, 256, 4);
  paint.fillStyle = 'rgba(20,20,20,0.9)';
  paint.fillRect(18, 36, 220, 100);
  paint.fillStyle = C.tramGlass;
  paint.fillRect(24, 42, 100, 88);
  paint.fillRect(132, 42, 100, 88);
  const sheen = paint.createLinearGradient(0, 40, 256, 130);
  sheen.addColorStop(0, 'rgba(255,220,170,0.45)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.05)');
  paint.fillStyle = sheen;
  paint.fillRect(24, 42, 208, 88);
  return finish(element, false);
}
