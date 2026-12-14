/**
 * The mall's surfaces, drawn once on a canvas at start-up: polished terrazzo
 * tiles, a dark stone inlay, limestone cladding, a timber slat soffit, the
 * aluminium grooves of a step and the rubber of a handrail.
 *
 * Drawn rather than downloaded, so the mall adds no bytes to the first load
 * and no licence to check. Every texture is laid out in metres: one UV unit
 * is one metre on the surface (see `mallGeometry.ts`), so `repeat` is one
 * over the metres the picture covers. Noise is a seeded hash, never
 * `Math.random`, so every device draws the same floor.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

/** A small, fast, seeded hash: the same speckle on every load. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  const context = element.getContext('2d');
  if (context === null) throw new Error('2D canvas unavailable');
  return [element, context];
}

function finish(element: HTMLCanvasElement, metres: number, colour: boolean): Texture {
  const texture = new CanvasTexture(element);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

function speckle(
  context: CanvasRenderingContext2D,
  size: number,
  count: number,
  colours: readonly string[],
  radius: readonly [number, number],
  random: () => number,
): void {
  for (let i = 0; i < count; i += 1) {
    context.fillStyle = colours[Math.floor(random() * colours.length)] ?? '#000';
    const r = radius[0] + random() * (radius[1] - radius[0]);
    context.beginPath();
    context.ellipse(
      random() * size,
      random() * size,
      r,
      r * (0.6 + random() * 0.4),
      random() * Math.PI,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

/** Pale warm terrazzo in 1.2 m tiles, two by two per picture, with hairline joints. */
export function terrazzoTexture(): Texture {
  const size = 1024;
  const [element, context] = canvas(size);
  const random = seeded(11);
  const tile = size / 2;
  for (let tx = 0; tx < 2; tx += 1) {
    for (let tz = 0; tz < 2; tz += 1) {
      const shade = 206 + Math.floor(random() * 16) - 8;
      context.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 13})`;
      context.fillRect(tx * tile, tz * tile, tile, tile);
    }
  }
  /* Broad clouding in the matrix, then the chips. */
  for (let i = 0; i < 90; i += 1) {
    context.fillStyle = `rgba(${random() > 0.5 ? '255,250,240' : '150,140,128'}, 0.05)`;
    context.beginPath();
    context.arc(random() * size, random() * size, 30 + random() * 90, 0, Math.PI * 2);
    context.fill();
  }
  speckle(
    context,
    size,
    9000,
    ['#8e8a84', '#a9a39a', '#6d6a66', '#c9c1b4', '#b8ab98'],
    [0.6, 2.2],
    random,
  );
  speckle(context, size, 900, ['#5d5a57', '#7f776c', '#efe9df', '#9a8d7a'], [2, 4.5], random);
  context.fillStyle = 'rgba(58, 52, 46, 0.8)';
  for (let k = 0; k <= 2; k += 1) {
    context.fillRect(k * tile - 1.5, 0, 3, size);
    context.fillRect(0, k * tile - 1.5, size, 3);
  }
  return finish(element, 2.4, true);
}

/** A dark honed stone for the inlay bands and the edges of the void. */
export function darkStoneTexture(): Texture {
  const size = 512;
  const [element, context] = canvas(size);
  const random = seeded(23);
  context.fillStyle = '#3b3a3a';
  context.fillRect(0, 0, size, size);
  speckle(context, size, 5000, ['#2a2a2b', '#4c4b4a', '#575553', '#302f2f'], [0.6, 1.8], random);
  speckle(context, size, 300, ['#6b6966', '#1f1f20'], [1.5, 3], random);
  context.fillStyle = 'rgba(20, 20, 20, 0.6)';
  context.fillRect(0, 0, size, 2);
  context.fillRect(0, 0, 2, size);
  return finish(element, 1.2, true);
}

/** Limestone cladding in 1.2 x 0.6 m panels with shadow joints. */
export function limestoneTexture(): Texture {
  const size = 512;
  const [element, context] = canvas(size);
  const random = seeded(37);
  const w = size / 2;
  const h = size / 4;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const shade = 226 + Math.floor(random() * 12) - 6;
      context.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
      context.fillRect(col * w, row * h, w, h);
    }
  }
  speckle(
    context,
    size,
    2600,
    ['rgba(160,150,132,0.5)', 'rgba(250,246,236,0.5)', 'rgba(185,172,150,0.5)'],
    [0.5, 1.6],
    random,
  );
  for (let i = 0; i < 40; i += 1) {
    context.strokeStyle = 'rgba(170, 160, 140, 0.18)';
    context.lineWidth = 1;
    context.beginPath();
    const y = random() * size;
    context.moveTo(0, y);
    context.bezierCurveTo(size / 3, y + 10 * random(), (2 * size) / 3, y - 10 * random(), size, y);
    context.stroke();
  }
  context.fillStyle = 'rgba(90, 82, 70, 0.7)';
  for (let row = 0; row <= 4; row += 1) context.fillRect(0, row * h - 1.5, size, 3);
  for (let col = 0; col <= 2; col += 1) context.fillRect(col * w - 1.5, 0, 3, size);
  return finish(element, 1.2, true);
}

/** Warm oak slats, 100 mm on a 120 mm pitch, with dark shadow gaps between. */
export function timberSlatTexture(): Texture {
  const size = 512;
  const [element, context] = canvas(size);
  const random = seeded(53);
  context.fillStyle = '#1b1612';
  context.fillRect(0, 0, size, size);
  const pitch = size / 10;
  for (let i = 0; i < 10; i += 1) {
    const shade = random() * 18;
    context.fillStyle = `rgb(${168 + shade}, ${134 + shade * 0.8}, ${98 + shade * 0.5})`;
    context.fillRect(i * pitch + 3, 0, pitch - 9, size);
    for (let g = 0; g < 26; g += 1) {
      context.fillStyle = `rgba(${random() > 0.5 ? '120,78,40' : '215,170,120'}, 0.22)`;
      context.fillRect(i * pitch + 3 + random() * (pitch - 10), 0, 1 + random() * 1.5, size);
    }
  }
  return finish(element, 1.2, true);
}

/** Aluminium tread: grooves running the way the step travels. */
export function stepTexture(): Texture {
  const size = 256;
  const [element, context] = canvas(size);
  context.fillStyle = '#9da1a6';
  context.fillRect(0, 0, size, size);
  const pitch = size / 32;
  for (let i = 0; i < 32; i += 1) {
    context.fillStyle = '#3a3c40';
    context.fillRect(0, i * pitch, size, pitch * 0.45);
  }
  return finish(element, 0.27, true);
}

/** Black rubber with faint cross-ribs every quarter metre, so it can be seen to move. */
export function handrailTexture(): Texture {
  const size = 256;
  const [element, context] = canvas(size);
  context.fillStyle = '#141516';
  context.fillRect(0, 0, size, size);
  context.fillStyle = '#2a2c2f';
  for (let i = 0; i < 4; i += 1) context.fillRect(i * (size / 4), 0, size / 24, size);
  const texture = finish(element, 1, true);
  return texture;
}

/** Brushed metal: fine streaks along one axis. Used as a roughness hint on the steel. */
export function brushedTexture(): Texture {
  const size = 256;
  const [element, context] = canvas(size);
  const random = seeded(71);
  context.fillStyle = '#b9bcc0';
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 600; i += 1) {
    const shade = 150 + Math.floor(random() * 90);
    context.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.35)`;
    context.fillRect(0, random() * size, size, 0.6 + random());
  }
  return finish(element, 1, true);
}

/** A glass curtain wall seen from across the plaza: 1.5 m panes, 3.5 m floors, some offices lit. */
export function curtainWallTexture(): Texture {
  const size = 512;
  const [element, context] = canvas(size);
  const random = seeded(97);
  const cols = 8;
  const rows = 8;
  const w = size / cols;
  const h = size / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const lit = random() < 0.35;
      const tone = 70 + Math.floor(random() * 30);
      context.fillStyle = lit
        ? `rgb(${200 + tone / 3}, ${190 + tone / 3}, ${160 + tone / 4})`
        : `rgb(${tone - 20}, ${tone}, ${tone + 18})`;
      context.fillRect(c * w, r * h, w, h);
      const sheen = context.createLinearGradient(c * w, r * h, c * w + w, r * h + h);
      sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = sheen;
      context.fillRect(c * w, r * h, w, h);
    }
  }
  context.fillStyle = '#23262b';
  for (let c = 0; c <= cols; c += 1) context.fillRect(c * w - 2, 0, 4, size);
  for (let r = 0; r <= rows; r += 1) context.fillRect(0, r * h - 5, size, 10);
  const texture = finish(element, 1, true);
  texture.repeat.set(1 / 12, 1 / 28);
  return texture;
}
