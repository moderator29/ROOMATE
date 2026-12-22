/** The kitchen's painted surfaces: canvas 2D, made for the game and thrown away with it. */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { LOOK } from './look.ts';

export function canvas(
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

/** One soft round puff. */
export function smokeTexture(): CanvasTexture {
  return canvas(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
}

/** A skirt of gas: tongues side by side, blunt at the root, no two as tall. It wraps round. */
export function flameTexture(): CanvasTexture {
  const texture = canvas(256, 64, (c) => {
    const tall = [50, 34, 56, 40, 30, 52, 38, 46];
    tall.forEach((high, i) => {
      const x = i * 32 + 16;
      const g = c.createLinearGradient(0, 64, 0, 64 - high);
      g.addColorStop(0, 'rgba(255,255,255,0.15)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 16, 64);
      c.quadraticCurveTo(x - 9, 64 - high * 0.55, x + (i % 2 === 0 ? 5 : -4), 64 - high);
      c.quadraticCurveTo(x + 10, 64 - high * 0.5, x + 16, 64);
      c.fill();
    });
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

/** Big square tiles, cream and slate, no two quite the same. */
export function floorTexture(): CanvasTexture {
  const texture = canvas(512, 512, (c) => {
    for (let i = 0; i < 64; i += 1) {
      const x = i % 8;
      const y = Math.floor(i / 8);
      const shade = ((i * 37) % 7) - 3;
      c.fillStyle =
        (x + y) % 2 === 0
          ? `hsl(36 30% ${String(78 + shade)}%)`
          : `hsl(208 16% ${String(38 + shade)}%)`;
      c.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3.4, 3.4);
  return texture;
}

/** A woven runner in front of the island, with a fringe. */
export function rugTexture(): CanvasTexture {
  return canvas(512, 292, (c) => {
    c.strokeStyle = '#e8d9b8';
    c.lineWidth = 2;
    for (let y = 8; y < 290; y += 7) {
      c.beginPath();
      c.moveTo(2, y);
      c.lineTo(510, y + 1);
      c.stroke();
    }
    c.fillStyle = '#a8432f';
    c.fillRect(18, 4, 476, 284);
    c.fillStyle = '#e8d9b8';
    for (const y of [22, 254]) c.fillRect(18, y, 476, 12);
    c.fillStyle = '#23405a';
    c.fillRect(18, 58, 476, 176);
    c.fillStyle = '#e0a13a';
    for (let i = 0; i < 9; i += 1) {
      c.save();
      c.translate(46 + i * 52, 146);
      c.rotate(Math.PI / 4);
      c.fillRect(-21, -21, 42, 42);
      c.fillStyle = '#a8432f';
      c.fillRect(-10, -10, 20, 20);
      c.fillStyle = '#e0a13a';
      c.restore();
    }
    /* The weave: rows of light and dark over all of it. */
    for (let y = 4; y < 288; y += 3) {
      c.fillStyle = y % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      c.fillRect(18, y, 476, 1);
    }
  });
}

/** What the window looks out on: last light over the roofs, and who is still up. */
export function eveningTexture(): CanvasTexture {
  return canvas(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, LOOK.night.top);
    g.addColorStop(0.72, '#8f5f8d');
    g.addColorStop(1, LOOK.night.low);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9; i += 1) {
      const tall = 60 + ((i * 47) % 80);
      c.fillStyle = i % 2 === 0 ? '#1c2348' : '#252b55';
      c.fillRect(i * 30 - 6, 256 - tall, 34, tall);
      c.fillStyle = '#ffd58c';
      for (let j = 0; j < 7; j += 1) {
        if ((i * 5 + j * 3) % 4 === 0) c.fillRect(i * 30 + (j % 2) * 12, 262 - tall + j * 15, 6, 8);
      }
    }
  });
}
