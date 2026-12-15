/**
 * The cabin's surfaces, painted in code: woven seat cloth, grained plastic,
 * carpet, the instrument dials, the map screen and the taxi sign.
 *
 * Every texture is near white where it is plain, so the vertex colour of the
 * part it lies on sets the shade and one texture serves every part of a
 * material. Painted once per tab and shared.
 */

import {
  CanvasTexture,
  ClampToEdgeWrapping,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';

/** A small seeded generator, so the weave is the same on every load. */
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

function canvas(
  width: number,
  height: number,
): {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
} {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  if (g === null) throw new Error('no 2d context');
  return { c, g };
}

function finish(c: HTMLCanvasElement, repeat: boolean, colour = true): Texture {
  const texture = new CanvasTexture(c);
  texture.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  if (colour) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Light noise over a near-white ground: the base of every grain. */
function speckle(g: CanvasRenderingContext2D, size: number, seed: number, amount: number): void {
  const rand = seeded(seed);
  const image = g.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const d = (rand() - 0.5) * amount;
    image.data[i] = Math.max(0, Math.min(255, (image.data[i] ?? 0) + d));
    image.data[i + 1] = Math.max(0, Math.min(255, (image.data[i + 1] ?? 0) + d));
    image.data[i + 2] = Math.max(0, Math.min(255, (image.data[i + 2] ?? 0) + d));
  }
  g.putImageData(image, 0, 0);
}

/** Seat cloth: a fine twill with a heathered yarn. */
function paintFabric(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#e4e4e4';
  g.fillRect(0, 0, size, size);
  const rand = seeded(11);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const twill = ((x >> 1) + (y >> 1)) % 4 < 2;
      const v = (twill ? 238 : 206) + (rand() - 0.5) * 26;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, y, 2, 2);
    }
  }
  return finish(c, true);
}

/** Moulded plastic and vinyl: a soft leather-like grain. */
function paintGrain(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#efefef';
  g.fillRect(0, 0, size, size);
  const rand = seeded(23);
  for (let i = 0; i < 2600; i += 1) {
    const v = 214 + rand() * 30;
    g.fillStyle = `rgba(${v},${v},${v},0.6)`;
    g.beginPath();
    g.arc(rand() * size, rand() * size, 0.8 + rand() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  speckle(g, size, 5, 10);
  return finish(c, true);
}

/** Carpet: a dense loop pile. */
function paintCarpet(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, size, size);
  speckle(g, size, 7, 70);
  return finish(c, true);
}

/** The cluster: a speed dial and a rev dial in warm white on black, lit. */
function paintDials(): Texture {
  const w = 512;
  const h = 256;
  const { c, g } = canvas(w, h);
  g.fillStyle = '#07090c';
  g.fillRect(0, 0, w, h);
  const dial = (cx: number, max: number, step: number, needle: number, red: number): void => {
    const r = 104;
    const from = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;
    g.lineCap = 'round';
    g.strokeStyle = '#1d2a33';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, 128, r - 8, from, from + sweep);
    g.stroke();
    g.strokeStyle = '#e8b84a';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, 128, r - 8, from, from + sweep * needle);
    g.stroke();
    for (let v = 0; v <= max; v += step / 2) {
      const a = from + (v / max) * sweep;
      const major = v % step === 0;
      const inner = r - (major ? 26 : 18);
      g.strokeStyle = v >= red ? '#e0523f' : '#f3eee2';
      g.lineWidth = major ? 3 : 1.5;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * (r - 12), 128 + Math.sin(a) * (r - 12));
      g.stroke();
      if (major) {
        g.fillStyle = '#f3eee2';
        g.font = '600 15px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(v), cx + Math.cos(a) * (r - 44), 128 + Math.sin(a) * (r - 44));
      }
    }
    const a = from + sweep * needle;
    g.strokeStyle = '#ff7a3a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx - Math.cos(a) * 12, 128 - Math.sin(a) * 12);
    g.lineTo(cx + Math.cos(a) * (r - 22), 128 + Math.sin(a) * (r - 22));
    g.stroke();
    g.fillStyle = '#20262c';
    g.beginPath();
    g.arc(cx, 128, 13, 0, Math.PI * 2);
    g.fill();
  };
  dial(128, 220, 20, 0.32, 999);
  dial(384, 8, 1, 0.22, 6.5);
  return finish(c, false);
}

/** The middle screen: a map of invented streets, the route in gold. No words. */
function paintScreen(): Texture {
  const w = 320;
  const h = 200;
  const { c, g } = canvas(w, h);
  g.fillStyle = '#1b2731';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#22343f';
  for (let i = 0; i < 9; i += 1) g.fillRect(18 + i * 34, 14 + ((i * 37) % 60), 26, 40);
  g.fillStyle = '#2b5a4a';
  g.beginPath();
  g.ellipse(250, 150, 46, 26, 0.3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#3d4f5c';
  g.lineWidth = 7;
  for (const [x0, y0, x1, y1] of [
    [0, 60, 320, 84],
    [0, 140, 320, 118],
    [90, 0, 120, 200],
    [210, 0, 186, 200],
  ] as const) {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  g.strokeStyle = '#e8b84a';
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(160, 196);
  g.lineTo(150, 130);
  g.lineTo(196, 122);
  g.lineTo(204, 72);
  g.lineTo(300, 82);
  g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(160, 160);
  g.lineTo(150, 184);
  g.lineTo(160, 178);
  g.lineTo(170, 184);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 0, w, 24);
  return finish(c, false);
}

/** The roof sign, lit from inside. The one word a taxi has everywhere. */
function paintSign(): Texture {
  const w = 256;
  const h = 72;
  const { c, g } = canvas(w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(1, '#f3d27a');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2116';
  g.font = '800 46px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TAXI', w / 2, h / 2 + 2);
  return finish(c, false);
}

export interface CabinTextures {
  readonly fabric: Texture;
  readonly grain: Texture;
  readonly carpet: Texture;
  readonly dials: Texture;
  readonly screen: Texture;
  readonly sign: Texture;
}

let painted: CabinTextures | null = null;

/** The cabin's textures, painted on first use and shared by every hero car. */
export function cabinTextures(): CabinTextures {
  painted ??= {
    fabric: paintFabric(),
    grain: paintGrain(),
    carpet: paintCarpet(),
    dials: paintDials(),
    screen: paintScreen(),
    sign: paintSign(),
  };
  return painted;
}
