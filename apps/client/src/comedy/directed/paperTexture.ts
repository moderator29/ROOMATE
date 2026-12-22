import { CanvasTexture, SRGBColorSpace } from 'three';

const FACE = "'Mona Sans', system-ui, sans-serif";
/** The size other letters are measured against, in dots. */
const TRIAL = 100;

/** Writes `words` as large as `high` allows, and no wider than `wide`. Returns the size used. */
export function letter(
  ink: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  wide: number,
  high: number,
  weight = 850,
): number {
  ink.font = `${String(weight)} ${String(TRIAL)}px ${FACE}`;
  const fits = (TRIAL * wide) / Math.max(1, ink.measureText(words).width);
  const size = Math.round(Math.min(high, fits));
  ink.font = `${String(weight)} ${String(size)}px ${FACE}`;
  ink.fillText(words, x, y);
  return size;
}

/** How wide `words` come out in letters this high, in dots. */
export function wordsWide(words: string, high: number, weight = 850): number {
  const ink = document.createElement('canvas').getContext('2d');
  if (ink === null) return words.length * high * 0.6;
  ink.font = `${String(weight)} ${String(Math.round(high))}px ${FACE}`;
  return ink.measureText(words).width;
}

/** A sheet of paper, `wide` by `high` dots, with whatever `write` puts on it. */
export function paperTexture(
  wide: number,
  high: number,
  write: (ink: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = high;
  const ink = canvas.getContext('2d');
  if (ink !== null) {
    ink.fillStyle = '#fff6d6';
    ink.fillRect(0, 0, wide, high);
    ink.fillStyle = '#171d33';
    ink.textBaseline = 'middle';
    write(ink);
  }
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}
