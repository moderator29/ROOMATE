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

/**
 * Inside the hall, seen from the bay: the iron roof, its lamps, the bunting,
 * a gallery of stock, and the early shift at their stalls. Two panes side by
 * side, so neighbouring windows differ.
 */
export function windowTexture(): CanvasTexture {
  return canvas(512, 360, (c) => {
    const glow = c.createRadialGradient(256, 210, 30, 256, 200, 330);
    glow.addColorStop(0, '#ffdc98');
    glow.addColorStop(0.55, '#ee9f47');
    glow.addColorStop(1, '#a4572a');
    c.fillStyle = glow;
    c.fillRect(0, 0, 512, 360);
    c.strokeStyle = '#7d3f1e';
    c.lineWidth = 5;
    for (let x = -40; x < 560; x += 64) {
      c.beginPath();
      c.moveTo(x, 78);
      c.lineTo(x + 32, 34);
      c.lineTo(x + 64, 78);
      c.stroke();
    }
    c.fillStyle = '#7d3f1e';
    c.fillRect(0, 76, 512, 8);
    /* The gallery: a rail, and jars and sacks behind it. */
    const jars = ['#8f2f22', '#5f7a35', '#c98a2b', '#6f4326'] as const;
    for (let x = 6; x < 512; x += 22) {
      const tall = 20 + ((x * 13) % 24);
      c.fillStyle = jars[(x * 7) % jars.length] ?? jars[0];
      c.fillRect(x, 222 - tall, 16, tall);
    }
    c.fillStyle = '#7d3f1e';
    c.fillRect(0, 222, 512, 9);
    /* Two striped stalls under it. */
    for (const [at, colour] of [
      [34, '#b8392a'],
      [300, '#1f6b5e'],
    ] as const) {
      for (let i = 0; i < 8; i += 1) {
        c.fillStyle = i % 2 === 0 ? colour : '#fff0d2';
        c.beginPath();
        c.moveTo(at + 14 + i * 18, 262);
        c.lineTo(at + 32 + i * 18, 262);
        c.lineTo(at + 26 + i * 21, 296);
        c.lineTo(at + 5 + i * 21, 296);
        c.fill();
      }
      c.fillStyle = '#5a2f18';
      c.fillRect(at, 326, 176, 34);
    }
    /* The early shift: three pairs of ears. */
    c.fillStyle = '#4a2817';
    for (const [x, y] of [
      [212, 304],
      [118, 312],
      [452, 306],
    ] as const) {
      c.beginPath();
      c.ellipse(x, y, 21, 17, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(x, y + 42, 25, 30, 0, 0, Math.PI * 2);
      c.fill();
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + side * 20, y - 4);
        c.lineTo(x + side * 19, y - 26);
        c.lineTo(x + side * 4, y - 14);
        c.fill();
      }
    }
    /* Lamps on their wires, and bunting between them. */
    for (const x of [88, 214, 344, 470]) {
      c.fillStyle = '#7d3f1e';
      c.fillRect(x - 1, 84, 3, 44);
      c.fillStyle = '#fff6d8';
      c.beginPath();
      c.arc(x, 138, 14, 0, Math.PI * 2);
      c.fill();
    }
    const flags = ['#c8472f', '#fff0d2', '#1f6b5e'] as const;
    for (let i = 0; i < 26; i += 1) {
      c.fillStyle = flags[i % flags.length] ?? flags[0];
      const y = 168 + Math.sin((i / 26) * Math.PI * 4) * 9;
      c.beginPath();
      c.moveTo(i * 20, y);
      c.lineTo(i * 20 + 15, y);
      c.lineTo(i * 20 + 7, y + 17);
      c.fill();
    }
  });
}

/** A warm haze the shape of a crate, soft all the way out: it goes behind one in the air. */
export function hazeTexture(): CanvasTexture {
  return canvas(128, 128, (c) => {
    c.filter = 'blur(11px)';
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect(30, 34, 68, 60, 14);
    c.fill();
  });
}
