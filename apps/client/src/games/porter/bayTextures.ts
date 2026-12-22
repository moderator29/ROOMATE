/**
 * The bay's painted faces: the hall's name, the van's two doors and the sky.
 * Canvas 2D, made once for the game and thrown away with it.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import { LOOK } from './look.ts';

function canvas(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const context = element.getContext('2d');
  if (context !== null) paint(context);
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const FACE = "'Mona Sans', system-ui, sans-serif";

export function signTexture(): CanvasTexture {
  return canvas(1024, 160, (c) => {
    c.fillStyle = LOOK.fascia;
    c.fillRect(0, 0, 1024, 160);
    c.strokeStyle = LOOK.letters;
    c.globalAlpha = 0.7;
    c.lineWidth = 5;
    c.strokeRect(14, 14, 996, 132);
    c.globalAlpha = 1;
    c.fillStyle = LOOK.letters;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 92px ${FACE}`;
    c.fillText('Market Hall', 512, 86, 900);
  });
}

/** The inside of one open door: half the joke each. */
export function doorTexture(side: 'left' | 'right'): CanvasTexture {
  return canvas(512, 1024, (c) => {
    c.fillStyle = LOOK.van;
    c.fillRect(0, 0, 512, 1024);
    /* The pressed panel and its shadow line. */
    c.fillStyle = 'rgba(70, 52, 30, 0.16)';
    c.fillRect(36, 60, 440, 904);
    c.fillStyle = LOOK.van;
    c.fillRect(44, 68, 424, 888);
    c.fillStyle = LOOK.vanStripe;
    c.fillRect(0, 700, 512, 92);
    c.fillStyle = LOOK.vanStripe;
    c.textAlign = side === 'left' ? 'right' : 'left';
    c.textBaseline = 'middle';
    c.font = `900 138px ${FACE}`;
    c.fillText(side === 'left' ? 'Fresh' : 'ish', side === 'left' ? 470 : 40, 410, 420);
    c.fillStyle = LOOK.vanDark;
    c.font = `650 50px ${FACE}`;
    c.fillText(
      side === 'left' ? 'Fruit, bread' : 'and regret',
      side === 'left' ? 468 : 42,
      530,
      440,
    );
    /* Road dirt along the foot. */
    const dirt = c.createLinearGradient(0, 860, 0, 1024);
    dirt.addColorStop(0, 'rgba(60, 46, 34, 0)');
    dirt.addColorStop(1, 'rgba(60, 46, 34, 0.55)');
    c.fillStyle = dirt;
    c.fillRect(0, 860, 512, 164);
  });
}

/** Six in the morning, with the towers behind the hall. */
export function skyTexture(): CanvasTexture {
  return canvas(1024, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, LOOK.sky.top);
    sky.addColorStop(0.55, LOOK.sky.middle);
    sky.addColorStop(1, LOOK.sky.low);
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 13; i += 1) {
      const x = i * 82 - 20;
      const w = 54 + ((i * 37) % 40);
      const h = 300 + ((i * 131) % 340);
      c.fillStyle = LOOK.tower;
      c.globalAlpha = 0.55 + ((i * 17) % 30) / 100;
      c.fillRect(x, 1024 - h, w, h);
      c.fillStyle = LOOK.towerLit;
      for (let y = 1024 - h + 16; y < 1010; y += 20) {
        for (let k = 0; k < w / 14 - 1; k += 1) {
          if ((i * 7 + k * 13 + y * 3) % 11 < 3) c.fillRect(x + 8 + k * 14, y, 6, 9);
        }
      }
    }
    c.globalAlpha = 1;
  });
}

/** Painted on the floor by the keeper, and mostly walked off again. */
export function floorTexture(): CanvasTexture {
  return canvas(1024, 256, (c) => {
    c.fillStyle = '#f0b429';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 170px ${FACE}`;
    c.fillText('One trip', 512, 134, 980);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i += 1) {
      const x = (i * 197) % 1024;
      const y = (i * 89) % 256;
      c.globalAlpha = 0.35 + ((i * 7) % 10) / 18;
      c.fillRect(x, y, 6 + ((i * 13) % 34), 2 + ((i * 5) % 5));
    }
  });
}
