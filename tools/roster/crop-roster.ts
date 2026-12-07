/**
 * Cut the founder's three five-up roster sheets into one image per character,
 * taking the brand-like marks off them on the way.
 *
 *   pnpm roster:crop
 *
 * Why this is a script and not a one-off edit: CLAUDE.md §12 forbids shipping
 * anything carrying a logo or a brand mark, and several of the sheet
 * characters wear one — a swoosh on two pairs of trainers, a woven label on a
 * hat, a smiley and a note patch on a denim jacket, a wordmark on a tee. The
 * marks come off *here*, before the image is ever handed to Meshy, so no
 * branded shoe is ever modelled and then fixed afterwards. Keeping the
 * coordinates in a file means the next person can see exactly what was
 * changed and re-run it if the founder sends a new sheet.
 *
 * What it is matching, as CLAUDE.md §5 asks: the framing of the approved
 * T-pose images in docs/refs/characters/ — one raccoon, full body, generous
 * margin, pure white, 0.936 wide to tall. Nothing is upscaled: the sheets are
 * 1774x887 and inventing pixels would only make Meshy's job harder.
 */

import { readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const ROSTER = resolve(REPO, 'docs/refs/characters/roster');

type Rgb = readonly [number, number, number];

/** Where one character ends and the next begins, measured off the sheets. */
interface Figure {
  readonly id: string;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
}

/** A mark painted out with the fabric it sits on. */
interface Patch {
  readonly what: string;
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  /** The colour to paint, picked off the garment by hand. */
  readonly fill?: Rgb;
  /** Or a clean rectangle of the same fabric to take a median from. */
  readonly from?: readonly [number, number, number, number];
}

/** A panel taken off a known colourway and onto one of ours. */
interface Recolour {
  readonly what: string;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly to: Rgb;
}

interface Sheet {
  readonly file: string;
  readonly figures: readonly Figure[];
  readonly recolour: readonly Recolour[];
  readonly patches: readonly Patch[];
  /** Tonal embossing that reads as a mark: softened rather than repainted. */
  readonly soften: readonly {
    readonly what: string;
    readonly x0: number;
    readonly y0: number;
    readonly x1: number;
    readonly y1: number;
  }[];
}

/** The contact shadow under every figure ends here on all three sheets. */
const GROUND_Y = 772;
/** The approved T-poses are 1213x1296. Every crop keeps that shape. */
const ASPECT = 1213 / 1296;
/** White above the ears and below the shadow, as a share of the figure. */
const MARGIN = 0.045;

const SHEETS: readonly Sheet[] = [
  {
    file: 'sheet-01-services.png',
    figures: [
      { id: 'nurse', x0: 10, x1: 318, y0: 159 },
      { id: 'landlord', x0: 323, x1: 733, y0: 128 },
      // The sheet's rider is the same character as tpose-03. Kept as an
      // alternative reference, never modelled twice.
      { id: 'rider-alt', x0: 738, x1: 1029, y0: 96 },
      // The sheet's meter man is the same character as tpose-08. Reference only.
      { id: 'meterman-alt', x0: 1034, x1: 1385, y0: 146 },
      // The fifth figure on this sheet is deliberately not cropped: the
      // founder withdrew the character on 2026-12-07. Do not add her back.
    ],
    recolour: [],
    patches: [],
    soften: [],
  },
  {
    file: 'sheet-02-city.png',
    figures: [
      { id: 'student', x0: 12, x1: 323, y0: 187 },
      { id: 'influencer', x0: 328, x1: 693, y0: 120 },
      { id: 'musician', x0: 709, x1: 1053, y0: 103 },
      { id: 'techbro', x0: 1061, x1: 1394, y0: 109 },
      { id: 'banker', x0: 1405, x1: 1756, y0: 50 },
    ],
    recolour: [{ what: 'musician shoes', x0: 735, y0: 695, x1: 1068, y1: 800, to: [47, 111, 120] }],
    patches: [
      { what: 'musician smiley patch', cx: 820, cy: 398, rx: 17, ry: 17, from: [795, 370, 18, 14] },
      { what: 'musician note patch', cx: 954, cy: 398, rx: 16, ry: 16, from: [974, 370, 18, 14] },
      { what: 'musician left shoe mark', cx: 848, cy: 744, rx: 18, ry: 11, fill: [241, 234, 231] },
      { what: 'musician right shoe mark', cx: 950, cy: 744, rx: 18, ry: 11, fill: [238, 230, 227] },
      { what: 'influencer hat label', cx: 541, cy: 144, rx: 28, ry: 10, from: [500, 150, 20, 12] },
      {
        what: 'tech bro chest wordmark',
        cx: 1341,
        cy: 407,
        rx: 11,
        ry: 7,
        from: [1330, 376, 16, 12],
      },
    ],
    soften: [{ what: 'influencer shoe embossing', x0: 400, y0: 700, x1: 630, y1: 772 }],
  },
  {
    file: 'sheet-03-flatmates.png',
    figures: [
      // These two are The Bill-Payer and The Freeloader, who already have
      // models. Cropped for reference only.
      { id: 'billpayer-alt', x0: 10, x1: 341, y0: 131 },
      { id: 'freeloader-alt', x0: 346, x1: 685, y0: 127 },
      { id: 'cryptodegen', x0: 695, x1: 1045, y0: 117 },
      { id: 'nightowl', x0: 1050, x1: 1367, y0: 150 },
      { id: 'gymbro', x0: 1372, x1: 1772, y0: 68 },
    ],
    recolour: [{ what: 'gym bro shoes', x0: 1400, y0: 668, x1: 1745, y1: 782, to: [63, 138, 82] }],
    patches: [
      { what: 'gym bro left shoe mark', cx: 1517, cy: 723, rx: 19, ry: 12, fill: [231, 212, 205] },
      { what: 'gym bro right shoe mark', cx: 1653, cy: 723, rx: 19, ry: 12, fill: [231, 212, 205] },
    ],
    soften: [],
  },
];

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1] ?? 0;
}

/** How far outside the ellipse the paint fades to nothing. */
const FEATHER = 0.45;

async function neutralise(
  sheet: Sheet,
): Promise<{ data: Buffer; width: number; height: number; channels: number }> {
  const { data, info } = await sharp(resolve(ROSTER, sheet.file))
    .flatten({ background: '#ffffff' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const at = (x: number, y: number): number => (y * width + x) * channels;

  for (const area of sheet.soften) {
    const w = area.x1 - area.x0;
    const h = area.y1 - area.y0;
    const blurred = await sharp(data, { raw: { width, height, channels } })
      .extract({ left: area.x0, top: area.y0, width: w, height: h })
      .blur(1.9)
      .raw()
      .toBuffer();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = at(area.x0 + x, area.y0 + y);
        const s = (y * w + x) * channels;
        for (let c = 0; c < 3; c++) data[d + c] = blurred[s + c] ?? 255;
      }
    }
    console.warn(`  softened   ${area.what}`);
  }

  for (const panel of sheet.recolour) {
    let hits = 0;
    for (let y = panel.y0; y <= panel.y1; y++) {
      for (let x = panel.x0; x <= panel.x1; x++) {
        const i = at(x, y);
        const r = data[i] ?? 0;
        const g = data[i + 1] ?? 0;
        const b = data[i + 2] ?? 0;
        // A red shoe panel, not brown fur: a tail is far less saturated.
        if (r < 90 || g > r * 0.55 || b > r * 0.62) continue;
        // Carry the panel's own shading onto the new hue so it still reads 3D.
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const base = (0.299 * panel.to[0] + 0.587 * panel.to[1] + 0.114 * panel.to[2]) / 255;
        const k = Math.min(1.7, Math.max(0.4, lum / base));
        for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round((panel.to[c] ?? 0) * k));
        hits++;
      }
    }
    console.warn(`  recoloured ${panel.what}, ${hits} pixels`);
  }

  for (const patch of sheet.patches) {
    let fill: Rgb;
    if (patch.fill) {
      fill = patch.fill;
    } else {
      const [sx, sy, sw, sh] = patch.from ?? [0, 0, 1, 1];
      const channelsSeen: number[][] = [[], [], []];
      for (let y = sy; y < sy + sh; y++) {
        for (let x = sx; x < sx + sw; x++) {
          const i = at(x, y);
          for (let c = 0; c < 3; c++) channelsSeen[c]?.push(data[i + c] ?? 0);
        }
      }
      fill = [
        median(channelsSeen[0] ?? []),
        median(channelsSeen[1] ?? []),
        median(channelsSeen[2] ?? []),
      ];
    }
    const spanX = patch.rx * (1 + FEATHER);
    const spanY = patch.ry * (1 + FEATHER);
    for (let y = Math.round(patch.cy - spanY); y <= Math.round(patch.cy + spanY); y++) {
      for (let x = Math.round(patch.cx - spanX); x <= Math.round(patch.cx + spanX); x++) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const d = Math.hypot((x - patch.cx) / patch.rx, (y - patch.cy) / patch.ry);
        if (d > 1 + FEATHER) continue;
        const alpha = d <= 1 ? 1 : 1 - (d - 1) / FEATHER;
        const i = at(x, y);
        for (let c = 0; c < 3; c++) {
          data[i + c] = Math.round((data[i + c] ?? 0) * (1 - alpha) + (fill[c] ?? 0) * alpha);
        }
      }
    }
    console.warn(`  painted    ${patch.what} with rgb(${fill.join(',')})`);
  }

  return { data, width, height, channels };
}

async function cropSheet(sheet: Sheet): Promise<void> {
  console.warn(sheet.file);
  const clean = await neutralise(sheet);
  for (const figure of sheet.figures) {
    const figureHeight = GROUND_Y - figure.y0 + 1;
    const figureWidth = figure.x1 - figure.x0 + 1;
    const pad = Math.round(figureHeight * MARGIN);
    const canvasHeight = figureHeight + pad * 2;
    const canvasWidth = Math.max(Math.round(canvasHeight * ASPECT), figureWidth + pad * 2);
    const left = Math.floor((canvasWidth - figureWidth) / 2);

    const inner = await sharp(clean.data, {
      raw: { width: clean.width, height: clean.height, channels: clean.channels as 3 | 4 },
    })
      .extract({ left: figure.x0, top: figure.y0, width: figureWidth, height: figureHeight })
      .png()
      .toBuffer();

    const out = resolve(ROSTER, `crop-${figure.id}.png`);
    await sharp(inner)
      .extend({
        top: pad,
        bottom: canvasHeight - figureHeight - pad,
        left,
        right: canvasWidth - figureWidth - left,
        background: '#ffffff',
      })
      .flatten({ background: '#ffffff' })
      .png({ compressionLevel: 9, effort: 10 })
      .toFile(out);
    console.warn(`  cropped    crop-${figure.id}.png  ${canvasWidth}x${canvasHeight}`);
  }
}

async function main(): Promise<void> {
  for (const sheet of SHEETS) await cropSheet(sheet);
  const made = readdirSync(ROSTER).filter((f) => f.startsWith('crop-')).length;
  console.warn(`\n${made} crops in docs/refs/characters/roster/`);
}

await main();
