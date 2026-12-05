/**
 * Every ROOMATE brand mark, composed from the letterforms in glyphs.ts.
 *
 * Nothing here is downloaded, traced or copied. The wordmark, the crown, the
 * banner, the coin and the loader are all built from strokes, arcs and
 * gradients, in the palette defined once in apps/client/src/styles/tokens.css.
 *
 * What we are matching (docs/refs/brand/10-roomate-app-board.png):
 *   - heavy extruded rounded caps, gold face over a deeper gold bevel, a
 *     near-black outline around the whole silhouette, a crown on the first O;
 *   - `Life in the Trenches` carved into a warm wood plaque beneath.
 */

import {
  BEVEL_DROP,
  CROWN_BASE,
  CROWN_BODY,
  CROWN_BOX,
  CROWN_JEWELS,
  OUTLINE_EXTRA,
  STROKE,
  boxWidth,
  layout,
  round,
} from './glyphs.ts';

/** The palette, copied from apps/client/src/styles/tokens.css. */
export const C = {
  nightDeep: '#171233',
  night: '#221a4a',
  nightLift: '#2e2459',
  nightEdge: '#4b3d86',
  gold: '#f5b427',
  goldDeep: '#c8830d',
  cream: '#fff6e4',
  creamSoft: '#cfc3e8',
  ink: '#120e26',
  woodWarm: '#8a5a3b',
  woodPale: '#c49a6e',
} as const;

const OUTLINE_W = STROKE + OUTLINE_EXTRA;

function svg(viewBox: string, body: string, extra = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${extra} role="img">\n${body}\n</svg>\n`;
}

/** The crown, as fillable geometry, in its own 100 x 86 box. */
function crownBody(face: string, outline: string, outlineW: number, jewel: string): string {
  const jewels = CROWN_JEWELS.map(
    (j) => `<circle cx="${j.cx}" cy="${j.cy}" r="${j.r}" fill="${jewel}"/>`,
  ).join('');
  return [
    `<g stroke="${outline}" stroke-width="${outlineW}" stroke-linejoin="round" stroke-linecap="round">`,
    `<path d="${CROWN_BODY}" fill="${face}"/>`,
    `<path d="${CROWN_BASE}" fill="${face}"/>`,
    `</g>`,
    jewels,
  ].join('\n');
}

/** A crown sized and placed so it perches on a letter. */
function crownOn(cx: number, baseY: number, width: number, tilt: number): string {
  const s = width / CROWN_BOX.w;
  const x = cx - width / 2;
  const y = baseY - CROWN_BOX.h * s;
  const pivotX = CROWN_BOX.w / 2;
  const pivotY = CROWN_BOX.h;
  return [
    `<g transform="translate(${round(x)} ${round(y)}) scale(${round(s)}) rotate(${tilt} ${pivotX} ${pivotY})">`,
    crownBody('url(#goldFace)', C.ink, 9, C.cream),
    `</g>`,
  ].join('\n');
}

const GOLD_FACE_GRADIENT = `<linearGradient id="goldFace" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${C.gold}"/>
  <stop offset="0.62" stop-color="${C.gold}"/>
  <stop offset="1" stop-color="${C.goldDeep}"/>
</linearGradient>`;

const NIGHT_GRADIENT = `<radialGradient id="night" cx="0.5" cy="0.38" r="0.78">
  <stop offset="0" stop-color="${C.night}"/>
  <stop offset="0.62" stop-color="${C.nightDeep}"/>
  <stop offset="1" stop-color="${C.nightDeep}"/>
</radialGradient>`;

const WOOD_GRADIENT = `<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${C.woodPale}"/>
  <stop offset="0.45" stop-color="${C.woodWarm}"/>
  <stop offset="1" stop-color="${C.woodWarm}"/>
</linearGradient>`;

interface WordmarkParts {
  readonly defs: string;
  readonly body: string;
  readonly width: number;
  readonly minY: number;
  readonly maxY: number;
}

/**
 * The extruded wordmark, as a reusable fragment.
 *
 * Layer order matters: ink under the bevel, ink under the face, then the
 * bevel, then the face. Painting the bevel after the face's outline is what
 * makes the gold run unbroken from face into extrusion, with a single ink
 * silhouette around the pair.
 */
function wordmarkParts(text: string, crown: boolean): WordmarkParts {
  const line = layout(text);
  const paths = line.paths.join('\n  ');
  const defs = [
    GOLD_FACE_GRADIENT,
    `<g id="wmText" fill="none" stroke-linecap="round" stroke-linejoin="round">\n  ${paths}\n</g>`,
  ].join('\n');

  const layers = [
    `<use href="#wmText" stroke="${C.ink}" stroke-width="${OUTLINE_W}" transform="translate(0 ${BEVEL_DROP})"/>`,
    `<use href="#wmText" stroke="${C.ink}" stroke-width="${OUTLINE_W}"/>`,
    `<use href="#wmText" stroke="${C.goldDeep}" stroke-width="${STROKE}" transform="translate(0 ${BEVEL_DROP})"/>`,
    `<use href="#wmText" stroke="url(#goldFace)" stroke-width="${STROKE}"/>`,
  ];

  let minY = -OUTLINE_EXTRA / 2;
  if (crown) {
    const oIndex = text.toUpperCase().indexOf('O');
    if (oIndex < 0) throw new Error('A crowned wordmark needs an O to sit on.');
    const left = line.offsets[oIndex] ?? 0;
    const cx = left + boxWidth('O') / 2;
    const crownW = 96;
    const baseY = 13;
    layers.push(crownOn(cx, baseY, crownW, -8));
    minY = baseY - CROWN_BOX.h * (crownW / CROWN_BOX.w) - 14;
  }

  return {
    defs,
    body: layers.join('\n'),
    width: line.width,
    minY,
    maxY: 100 + BEVEL_DROP + OUTLINE_EXTRA / 2,
  };
}

export function wordmarkSvg(): string {
  const p = wordmarkParts('ROOMATE', true);
  const pad = 14;
  const minX = -pad;
  const minY = round(p.minY);
  const w = round(p.width + pad * 2);
  const h = round(p.maxY - p.minY + pad);
  return svg(
    `${minX} ${minY} ${w} ${h}`,
    `<title>ROOMATE</title>\n<defs>\n${p.defs}\n</defs>\n${p.body}`,
  );
}

/** One-colour wordmark for small sizes and single-ink contexts. */
export function wordmarkMonoSvg(): string {
  const line = layout('ROOMATE');
  const oLeft = line.offsets[1] ?? 0;
  const cx = oLeft + boxWidth('O') / 2;
  const crownW = 96;
  const s = crownW / CROWN_BOX.w;
  const baseY = 13;
  const crown = [
    `<g transform="translate(${round(cx - crownW / 2)} ${round(baseY - CROWN_BOX.h * s)}) scale(${round(s)}) rotate(-8 50 86)">`,
    `<path d="${CROWN_BODY}" fill="currentColor"/>`,
    `<path d="${CROWN_BASE}" fill="currentColor"/>`,
    `</g>`,
  ].join('\n');
  const pad = 14;
  const minY = round(baseY - CROWN_BOX.h * s - 14);
  return svg(
    `${-pad} ${minY} ${round(line.width + pad * 2)} ${round(100 + OUTLINE_EXTRA / 2 - minY + pad)}`,
    [
      '<title>ROOMATE</title>',
      `<g fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">`,
      line.paths.join('\n'),
      '</g>',
      crown,
    ].join('\n'),
    ' fill="currentColor" color="#f5b427"',
  );
}

export function crownSvg(): string {
  return svg(
    `-6 -6 ${CROWN_BOX.w + 12} ${CROWN_BOX.h + 12}`,
    [
      '<title>ROOMATE crown</title>',
      `<defs>${GOLD_FACE_GRADIENT}</defs>`,
      crownBody('url(#goldFace)', C.ink, 8, C.cream),
    ].join('\n'),
  );
}

/** `Life in the Trenches` carved into a warm wood plaque. */
export function bannerSvg(): string {
  const text = 'LIFE IN THE TRENCHES';
  const line = layout(text);
  const targetW = 720;
  const s = targetW / line.width;
  const capH = 100 * s;
  const tx = round((900 - targetW) / 2);
  const ty = round(100 - capH / 2);

  const plank = 'M24,40C300,14 600,14 876,40L862,160C600,186 300,186 38,160Z';
  const carve = 'M46,58C300,36 600,36 854,58L844,142C600,164 300,164 56,142Z';

  const letters = `<g transform="translate(${tx} ${ty}) scale(${round(s)})" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <use href="#bannerText" stroke="${C.ink}" stroke-width="${STROKE + 14}"/>
  <use href="#bannerText" stroke="${C.cream}" stroke-width="${STROKE}"/>
</g>`;

  return svg(
    '0 0 900 200',
    [
      '<title>Life in the Trenches</title>',
      '<defs>',
      WOOD_GRADIENT,
      `<g id="bannerText">\n${line.paths.join('\n')}\n</g>`,
      '</defs>',
      `<path d="${plank}" fill="url(#wood)" stroke="${C.ink}" stroke-width="11" stroke-linejoin="round"/>`,
      `<path d="${carve}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-opacity="0.35"/>`,
      `<circle cx="62" cy="100" r="9" fill="${C.woodPale}" stroke="${C.ink}" stroke-width="5"/>`,
      `<circle cx="838" cy="100" r="9" fill="${C.woodPale}" stroke="${C.ink}" stroke-width="5"/>`,
      letters,
    ].join('\n'),
  );
}

/**
 * The app mark: the crowned O on a night ground. A perfect circle rather than
 * the wordmark's ellipse, so it still reads at 32 px.
 *
 * `padding` is the share of the square left empty around the mark. The
 * maskable icon uses a wide one so nothing important is cropped by a mask.
 */
export function iconSvg(padding: number): string {
  const S = 512;
  const inner = S * (1 - padding * 2);
  // Mark geometry in its own space: a ring 100 wide, a crown above it.
  const ringR = 37;
  const markW = 100;
  const crownW = 92;
  const crownBase = 16;
  const crownTop = crownBase - CROWN_BOX.h * (crownW / CROWN_BOX.w);
  const markTop = crownTop - 6;
  const markH = 100 + OUTLINE_EXTRA / 2 - markTop;
  const s = Math.min(inner / Math.max(markW, crownW), inner / markH);
  const tx = round(S / 2 - (markW * s) / 2);
  const ty = round(S / 2 - (markH * s) / 2 - markTop * s);

  return svg(
    `0 0 ${S} ${S}`,
    [
      '<title>ROOMATE</title>',
      `<defs>\n${NIGHT_GRADIENT}\n${GOLD_FACE_GRADIENT}\n</defs>`,
      `<rect width="${S}" height="${S}" fill="url(#night)"/>`,
      `<g transform="translate(${tx} ${ty}) scale(${round(s)})">`,
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`,
      `<circle cx="50" cy="50" r="${ringR}" stroke="${C.ink}" stroke-width="${OUTLINE_W}" transform="translate(0 ${BEVEL_DROP})"/>`,
      `<circle cx="50" cy="50" r="${ringR}" stroke="${C.ink}" stroke-width="${OUTLINE_W}"/>`,
      `<circle cx="50" cy="50" r="${ringR}" stroke="${C.goldDeep}" stroke-width="${STROKE}" transform="translate(0 ${BEVEL_DROP})"/>`,
      `<circle cx="50" cy="50" r="${ringR}" stroke="url(#goldFace)" stroke-width="${STROKE}"/>`,
      `</g>`,
      crownOn(50, crownBase, crownW, -8),
      `</g>`,
    ].join('\n'),
  );
}

/** A simplified crown for the coin face: no jewels, fatter valleys. */
const COIN_CROWN =
  'M10,60L4,18C4,12 10,10 14,15L31,34L44,9C47,3 53,3 56,9L69,34L86,15C90,10 96,12 96,18L90,60Z';

function coinDisc(cx: number, cy: number, r: number, face: boolean): string {
  const k = r / 50;
  const crownW = 56 * k;
  const cs = crownW / CROWN_BOX.w;
  const crownH = 80 * cs;
  const crown = face
    ? `<g transform="translate(${round(cx - crownW / 2)} ${round(cy - crownH / 2)}) scale(${round(cs)})">
  <path d="${COIN_CROWN}" fill="${C.ink}"/>
  <path d="${CROWN_BASE}" fill="${C.ink}"/>
</g>`
    : '';
  return [
    `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r)}" fill="${C.goldDeep}" stroke="${C.ink}" stroke-width="${round(7 * k)}"/>`,
    `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r - 9 * k)}" fill="url(#goldFace)" stroke="${C.ink}" stroke-width="${round(4 * k)}"/>`,
    crown,
  ].join('\n');
}

export function coinSvg(): string {
  return svg(
    '0 0 100 100',
    ['<title>Coin</title>', `<defs>${GOLD_FACE_GRADIENT}</defs>`, coinDisc(50, 50, 46, true)].join(
      '\n',
    ),
  );
}

export function coinStackSvg(): string {
  return svg(
    '0 0 100 118',
    [
      '<title>Coins</title>',
      `<defs>${GOLD_FACE_GRADIENT}</defs>`,
      coinDisc(50, 72, 46, false),
      coinDisc(50, 61, 46, false),
      coinDisc(50, 48, 46, true),
    ].join('\n'),
  );
}

export function coinPlusSvg(): string {
  return svg(
    '0 0 172 100',
    [
      '<title>Add coins</title>',
      `<defs>${GOLD_FACE_GRADIENT}</defs>`,
      coinDisc(48, 50, 46, true),
      `<circle cx="134" cy="50" r="32" fill="url(#goldFace)" stroke="${C.ink}" stroke-width="7"/>`,
      `<path d="M134,34V66M118,50H150" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/>`,
    ].join('\n'),
  );
}

/** Boot-screen mark: a gold arc that spins around the brand crown. */
export function loaderSvg(): string {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const arc = round(circ * 0.3);
  const gap = round(circ - circ * 0.3);
  const crownW = 50;
  const s = crownW / CROWN_BOX.w;
  return svg(
    '0 0 100 100',
    [
      '<title>Loading</title>',
      `<defs>${GOLD_FACE_GRADIENT}</defs>`,
      `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${C.nightLift}" stroke-width="9"/>`,
      `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${C.gold}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${arc} ${gap}">`,
      `<animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="1.1s" repeatCount="indefinite"/>`,
      `</circle>`,
      `<g transform="translate(${round(50 - crownW / 2)} ${round(50 - 43 * s)}) scale(${round(s)})">`,
      `<path d="${CROWN_BODY}" fill="url(#goldFace)" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>`,
      `<path d="${CROWN_BASE}" fill="url(#goldFace)" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>`,
      `</g>`,
    ].join('\n'),
  );
}

/** One run of outlined caps at cap height 100, for the tagline. */
function textRun(text: string, fill: string): { svg: string; width: number } {
  const line = layout(text);
  const paths = line.paths.join('\n');
  return {
    width: line.width,
    svg: [
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`,
      `<g stroke="${C.ink}" stroke-width="${STROKE + 16}">${paths}</g>`,
      `<g stroke="${fill}" stroke-width="${STROKE}">${paths}</g>`,
      `</g>`,
    ].join('\n'),
  };
}

/** The link-preview card: wordmark, banner and a night skyline. */
export function ogSvg(): string {
  const W = 1200;
  const H = 630;
  const p = wordmarkParts('ROOMATE', true);
  const wmScale = 760 / p.width;
  const wmX = round((W - p.width * wmScale) / 2);
  const wmY = 130;

  // Tagline: white caps, the middle word in gold, on a gold swash.
  const runs = [
    textRun('SURVIVE.', C.cream),
    textRun('DECIDE.', C.gold),
    textRun('REPEAT.', C.cream),
  ];
  const wordGap = 44;
  const tagWidth = runs.reduce((n, r) => n + r.width, 0) + wordGap * (runs.length - 1);
  const tagScale = 540 / tagWidth;
  let tagX = 0;
  const tagParts: string[] = [];
  let decideStart = 0;
  runs.forEach((run, i) => {
    if (i === 1) decideStart = tagX;
    tagParts.push(`<g transform="translate(${round(tagX)} 0)">${run.svg}</g>`);
    tagX += run.width + wordGap;
  });
  const decideRun = runs[1];
  const swash =
    decideRun === undefined
      ? ''
      : `<path d="M${round(decideStart - 10)},128 Q${round(decideStart + decideRun.width / 2)},152 ${round(decideStart + decideRun.width + 10)},128" fill="none" stroke="${C.gold}" stroke-width="16" stroke-linecap="round"/>`;
  const tagline = `<g transform="translate(${round((W - 540) / 2)} 462) scale(${round(tagScale)})">
${tagParts.join('\n')}
${swash}
</g>`;

  const banner = bannerSvg()
    .replace(/^[\s\S]*?role="img">\n/, '')
    .replace(/\n<\/svg>\n?$/, '');

  // A skyline of lit blocks: our own rectangles, nothing traced.
  const blocks: ReadonlyArray<readonly [number, number, number]> = [
    [0, 470, 150],
    [140, 430, 120],
    [250, 498, 170],
    [410, 452, 110],
    [512, 512, 150],
    [650, 442, 130],
    [770, 496, 160],
    [920, 460, 120],
    [1030, 508, 180],
  ];
  const city = blocks
    .map(([x, y, w]) => {
      const windows: string[] = [];
      for (let wy = y + 16; wy < H - 20; wy += 30) {
        for (let wx = x + 14; wx < x + w - 16; wx += 28) {
          const lit = (wx * 7 + wy * 13) % 5 < 2;
          windows.push(
            `<rect x="${wx}" y="${wy}" width="12" height="16" rx="2" fill="${lit ? C.gold : C.nightEdge}" fill-opacity="${lit ? 0.85 : 0.35}"/>`,
          );
        }
      }
      return `<g><rect x="${x}" y="${y}" width="${w}" height="${H - y}" fill="${C.nightDeep}" stroke="${C.ink}" stroke-width="4"/>${windows.join('')}</g>`;
    })
    .join('\n');

  return svg(
    `0 0 ${W} ${H}`,
    [
      '<title>ROOMATE: Life in the Trenches</title>',
      `<defs>\n${NIGHT_GRADIENT}\n${p.defs}\n<linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.nightDeep}" stop-opacity="0"/><stop offset="0.45" stop-color="${C.nightDeep}" stop-opacity="0.88"/><stop offset="1" stop-color="${C.nightDeep}" stop-opacity="0.96"/></linearGradient>\n</defs>`,
      `<rect width="${W}" height="${H}" fill="url(#night)"/>`,
      `<circle cx="1050" cy="110" r="46" fill="${C.creamSoft}" fill-opacity="0.9"/>`,
      `<circle cx="1032" cy="98" r="10" fill="${C.nightEdge}" fill-opacity="0.35"/>`,
      `<circle cx="1064" cy="126" r="7" fill="${C.nightEdge}" fill-opacity="0.3"/>`,
      city,
      `<g transform="translate(${wmX} ${wmY}) scale(${round(wmScale)})">\n${p.body}\n</g>`,
      `<g transform="translate(300 332) scale(0.67)">\n${banner}\n</g>`,
      `<rect y="430" width="${W}" height="200" fill="url(#scrim)"/>`,
      tagline,
    ].join('\n'),
  );
}
