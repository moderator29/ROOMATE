/**
 * The living room's rug, drawn: a hand-knotted wool rug in madder, indigo,
 * ochre and undyed cream. A field of stepped medallions inside three
 * borders, every knot of colour a little off its neighbour, as dyed wool is.
 * Our own pattern, seeded, so it bakes the same every time.
 */

/** Where the rug and the portrait sit on the shared sheet, in pixels. */
export const RUG_SHEET = {
  width: 1280,
  height: 1536,
  rug: { left: 0, top: 0, width: 1280, height: 1024 },
  portrait: { left: 0, top: 1040, width: 384, height: 480 },
} as const;

const C = {
  madder: '#8f3b2a',
  madderDark: '#6f2b22',
  indigo: '#27384f',
  indigoSoft: '#3d5570',
  ochre: '#c08a3e',
  cream: '#e2d3b4',
  sage: '#6f7a5c',
} as const;

/** One stitch of the design is this many pixels: stepped edges, as knots make. */
const KNOT = 8;

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0;
    return s / 4_294_967_296;
  };
}

/** The colour of one knot, from its place on the loom (both 0 at the middle). */
function knot(x: number, y: number, halfW: number, halfH: number): string {
  const edge = Math.min(halfW - Math.abs(x), halfH - Math.abs(y));
  /* Along the border, for its repeat. */
  const run = halfW - Math.abs(x) < halfH - Math.abs(y) ? y : x;
  if (edge < 1) return C.cream;
  if (edge < 3) return C.indigo;
  if (edge < 4) return C.ochre;
  if (edge < 13) {
    /* The main border: linked hooked diamonds on indigo. */
    const k = Math.abs((((run % 16) + 16) % 16) - 8);
    const d = k + Math.abs(edge - 8.5);
    if (d < 1.6) return C.ochre;
    if (d < 3.6) return C.madder;
    if (d < 4.6) return C.cream;
    if (d > 9.4) return C.sage;
    return C.indigo;
  }
  if (edge < 14) return C.ochre;
  if (edge < 17) return ((run % 6) + 6) % 6 < 3 ? C.cream : C.madderDark;
  if (edge < 18) return C.indigo;
  /* The field: three great stepped medallions, small flowers between. */
  const pitch = (halfW - 18) / 1.5;
  const cx = Math.round(x / pitch) * pitch;
  const m = Math.abs(x - cx) * 1.05 + Math.abs(y) * 0.82;
  const cross = Math.min(Math.abs(x - cx), Math.abs(y));
  if (m < 3) return C.ochre;
  if (m < 7) return cross < 1 ? C.cream : C.indigo;
  if (m < 9) return C.cream;
  if (m < 16) return cross < 1.5 ? C.ochre : C.madderDark;
  if (m < 18) return C.ochre;
  if (m < 24) return (Math.abs(x - cx) + Math.abs(y)) % 6 < 2 ? C.cream : C.indigoSoft;
  if (m < 26) return C.cream;
  if (m < 27) return C.indigo;
  const fx = ((((x + 5) % 10) + 10) % 10) - 5;
  const fy = ((((y + 5) % 10) + 10) % 10) - 5;
  const f = Math.abs(fx) + Math.abs(fy);
  if (f < 1.2) return C.cream;
  if (f < 2.4) return C.ochre;
  return C.madder;
}

/** A colour lightened or darkened: wool takes dye unevenly. */
function shaded(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift: number): number =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * by)));
  return `rgb(${String(part(16))},${String(part(8))},${String(part(0))})`;
}

export function rugSvg(): string {
  const { width, height } = RUG_SHEET.rug;
  const across = width / KNOT;
  const down = height / KNOT;
  const next = random(20_261_222);
  const rows: string[] = [];
  for (let j = 0; j < down; j += 1) {
    /* A band of the loom shares a dye lot (abrash), then each knot wanders. */
    const lot = 0.95 + 0.1 * Math.sin(j * 0.21) * Math.sin(j * 0.057 + 1);
    for (let i = 0; i < across; i += 1) {
      const colour = knot(i - across / 2 + 0.5, j - down / 2 + 0.5, across / 2, down / 2);
      const by = lot * (0.9 + next() * 0.2);
      rows.push(
        `<rect x="${String(i * KNOT)}" y="${String(j * KNOT)}" width="${String(KNOT + 0.5)}" height="${String(KNOT + 0.5)}" fill="${shaded(colour, by)}"/>`,
      );
    }
  }
  /* The weave itself: a fine rib across the whole rug. */
  const rib = `<pattern id="rib" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" opacity="0.13"/><rect width="1.2" height="4" fill="#fff" opacity="0.06"/></pattern>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><defs>${rib}</defs>${rows.join('')}<rect width="100%" height="100%" fill="url(#rib)"/></svg>`;
}
