/**
 * The kit's printed surfaces, drawn by us as SVG: wall prints, a clock face,
 * book spines, screens, packaging, menus and signs. Every word on them is
 * invented and neutral (no brand, no country, no currency sign), set in the
 * game's palette, and kept short.
 *
 * Each atlas is a 4 x 4 grid of 256 px cells at 1024 px; a part picks a cell
 * with the material key `label:<atlas>:<cell>`.
 */

import sharp from 'sharp';

export const LABEL_GRID = 4;
const CELL = 256;
const SIZE = CELL * LABEL_GRID;
const FONT = "font-family='Inter, DejaVu Sans, sans-serif'";

const C = {
  cream: '#efe8db',
  paper: '#f6f2ea',
  oat: '#d8ccb8',
  sand: '#c6b297',
  sage: '#9caf94',
  deepSage: '#5f7559',
  terracotta: '#c06f4f',
  clay: '#d59c7e',
  ochre: '#d1a24e',
  ink: '#34425a',
  charcoal: '#2f2e2c',
  steel: '#bcbebf',
  blue: '#a2b6c4',
  tomato: '#b9442f',
  white: '#fbfaf7',
};

const text = (
  x: number,
  y: number,
  size: number,
  fill: string,
  value: string,
  weight = 700,
  anchor = 'middle',
): string =>
  `<text x='${String(x)}' y='${String(y)}' font-size='${String(size)}' font-weight='${String(weight)}' fill='${fill}' text-anchor='${anchor}' ${FONT}>${value}</text>`;

/** Wall art, the clock, book spines and screens: the flat. */
const ART: readonly string[] = [
  // 0 Arches print.
  `<rect width='256' height='256' fill='${C.paper}'/><path d='M48 210 V130 a40 40 0 0 1 80 0 V210 Z' fill='${C.terracotta}'/><path d='M108 210 V110 a50 50 0 0 1 100 0 V210 Z' fill='${C.sage}' opacity='0.9'/><circle cx='186' cy='70' r='22' fill='${C.ochre}'/>`,
  // 1 Line landscape.
  `<rect width='256' height='256' fill='${C.cream}'/><path d='M0 190 Q64 120 128 170 T256 150 V256 H0Z' fill='${C.deepSage}'/><path d='M0 210 Q80 170 160 200 T256 195 V256 H0Z' fill='${C.sage}'/><circle cx='80' cy='80' r='30' fill='${C.clay}'/>`,
  // 2 Botanical leaf.
  `<rect width='256' height='256' fill='${C.oat}'/><path d='M128 230 C60 170 70 70 128 26 C186 70 196 170 128 230Z' fill='${C.deepSage}'/><path d='M128 228 V40' stroke='${C.oat}' stroke-width='4'/><g stroke='${C.oat}' stroke-width='3'><path d='M128 90 L96 66'/><path d='M128 120 L90 96'/><path d='M128 150 L94 130'/><path d='M128 100 L160 76'/><path d='M128 130 L166 106'/><path d='M128 160 L162 140'/></g>`,
  // 3 Abstract blocks.
  `<rect width='256' height='256' fill='${C.white}'/><rect x='40' y='40' width='110' height='150' rx='4' fill='${C.ink}'/><circle cx='170' cy='150' r='56' fill='${C.ochre}' opacity='0.92'/><rect x='60' y='200' width='150' height='14' rx='7' fill='${C.terracotta}'/>`,
  // 4 Clock face.
  `<rect width='256' height='256' fill='${C.white}'/>${Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 92 : 100;
    return `<line x1='${String(128 + Math.sin(a) * r1)}' y1='${String(128 - Math.cos(a) * r1)}' x2='${String(128 + Math.sin(a) * 112)}' y2='${String(128 - Math.cos(a) * 112)}' stroke='${C.charcoal}' stroke-width='${i % 3 === 0 ? 7 : 4}' stroke-linecap='round'/>`;
  }).join(
    '',
  )}<line x1='128' y1='128' x2='128' y2='62' stroke='${C.charcoal}' stroke-width='7' stroke-linecap='round'/><line x1='128' y1='128' x2='176' y2='150' stroke='${C.charcoal}' stroke-width='5' stroke-linecap='round'/><circle cx='128' cy='128' r='7' fill='${C.terracotta}'/>`,
  // 5 Book spines, warm.
  spines([C.terracotta, C.oat, C.ink, C.sage, C.cream, C.clay, C.charcoal, C.ochre]),
  // 6 Book spines, cool.
  spines([C.deepSage, C.cream, C.blue, C.sand, C.ink, C.white, C.clay, C.oat]),
  // 7 Screen: soft dusk wallpaper.
  `<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2b3a52'/><stop offset='0.6' stop-color='#8a6f7a'/><stop offset='1' stop-color='#d99b74'/></linearGradient></defs><rect width='256' height='256' fill='url(#g)'/><path d='M0 200 Q70 170 130 190 T256 180 V256 H0Z' fill='#2a2f3d' opacity='0.85'/>`,
  // 8 Screen: work, a calm document and a sidebar.
  `<rect width='256' height='256' fill='#f2f1ee'/><rect width='60' height='256' fill='#dedbd4'/><g fill='#b9b3a8'>${Array.from({ length: 7 }, (_, i) => `<rect x='10' y='${String(20 + i * 22)}' width='40' height='8' rx='4'/>`).join('')}</g><g fill='#c9c4bb'>${Array.from({ length: 9 }, (_, i) => `<rect x='80' y='${String(30 + i * 22)}' width='${String(150 - (i % 3) * 30)}' height='8' rx='4'/>`).join('')}</g><rect x='80' y='10' width='90' height='12' rx='6' fill='${C.ink}'/>`,
  // 9 Speaker fabric / dark mesh.
  `<rect width='256' height='256' fill='#3a3936'/>${Array.from({ length: 32 }, (_, i) => `<line x1='0' y1='${String(i * 8)}' x2='256' y2='${String(i * 8)}' stroke='#454440' stroke-width='3'/>`).join('')}`,
  // 10 Rug: soft border pattern.
  `<rect width='256' height='256' fill='${C.oat}'/><rect x='14' y='14' width='228' height='228' fill='none' stroke='${C.cream}' stroke-width='10'/><rect x='34' y='34' width='188' height='188' fill='none' stroke='${C.sand}' stroke-width='3'/><g fill='${C.cream}' opacity='0.8'>${Array.from({ length: 5 }, (_, i) => `<circle cx='${String(68 + i * 30)}' cy='128' r='5'/>`).join('')}</g>`,
  // 11 Rug: terracotta stripe.
  `<rect width='256' height='256' fill='${C.cream}'/><rect y='40' width='256' height='22' fill='${C.terracotta}' opacity='0.85'/><rect y='194' width='256' height='22' fill='${C.terracotta}' opacity='0.85'/><rect y='72' width='256' height='6' fill='${C.sand}'/><rect y='178' width='256' height='6' fill='${C.sand}'/>`,
  // 12 Console screen glow (game menu tiles, no words).
  `<rect width='256' height='256' fill='#18202b'/><rect x='24' y='60' width='96' height='130' rx='10' fill='#3c5a7c'/><rect x='132' y='60' width='100' height='60' rx='10' fill='#6c8f73'/><rect x='132' y='130' width='100' height='60' rx='10' fill='#b07b5a'/>`,
  // 13 Bathroom product label, white.
  `<rect width='256' height='256' fill='${C.white}'/><rect x='0' y='96' width='256' height='64' fill='${C.sage}'/>${text(128, 140, 34, C.white, 'gentle wash', 600)}`,
  // 14 Bathroom product label, terracotta.
  `<rect width='256' height='256' fill='${C.clay}'/><circle cx='128' cy='110' r='40' fill='${C.cream}' opacity='0.7'/>${text(128, 200, 30, C.white, 'body balm', 600)}`,
  // 15 Calendar / note card.
  `<rect width='256' height='256' fill='${C.paper}'/><rect width='256' height='56' fill='${C.terracotta}'/>${Array.from({ length: 20 }, (_, i) => `<rect x='${String(22 + (i % 5) * 44)}' y='${String(76 + Math.floor(i / 5) * 42)}' width='32' height='30' rx='4' fill='${i === 7 ? C.ochre : C.oat}'/>`).join('')}`,
];

function spines(colours: readonly string[]): string {
  let x = 0;
  const out: string[] = [];
  colours.forEach((colour, i) => {
    const w = 26 + ((i * 7) % 12);
    out.push(`<rect x='${String(x)}' y='0' width='${String(w)}' height='256' fill='${colour}'/>`);
    out.push(
      `<rect x='${String(x + 4)}' y='40' width='${String(w - 8)}' height='4' fill='#ffffff' opacity='0.45'/>`,
    );
    out.push(
      `<rect x='${String(x + 4)}' y='210' width='${String(w - 8)}' height='3' fill='#000000' opacity='0.2'/>`,
    );
    x += w + 2;
  });
  return `<rect width='256' height='256' fill='#d8d2c6'/>${out.join('')}`;
}

export const ATLASES = { art: ART } as const satisfies Record<string, readonly string[]>;
export type AtlasId = keyof typeof ATLASES;
export const isAtlasId = (value: string): value is AtlasId => Object.hasOwn(ATLASES, value);

const memo = new Map<AtlasId, Buffer>();

/** The atlas as a 1024 px WebP. */
export async function labelAtlas(id: AtlasId): Promise<Buffer> {
  const cached = memo.get(id);
  if (cached) return cached;
  const cells: string[] = ATLASES[id].map((body, i) => {
    const x = (i % LABEL_GRID) * CELL;
    const y = Math.floor(i / LABEL_GRID) * CELL;
    return `<svg x='${String(x)}' y='${String(y)}' width='${String(CELL)}' height='${String(CELL)}' viewBox='0 0 256 256'>${body}</svg>`;
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${String(SIZE)}' height='${String(SIZE)}'><rect width='100%' height='100%' fill='#e8e2d6'/>${cells.join('')}</svg>`;
  const image = await sharp(Buffer.from(svg)).webp({ quality: 90 }).toBuffer();
  memo.set(id, image);
  return image;
}
