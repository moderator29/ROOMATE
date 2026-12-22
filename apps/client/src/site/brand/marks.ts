/**
 * The founder's official ROOMATE mark, copied number for number from
 * `public/brand/wordmark.svg` and `wordmark-mono.svg` so it can be drawn in
 * the page. `marks.test.ts` fails if a path here and a path there differ.
 */

export interface Letter {
  readonly x: number;
  readonly d: string;
}

export const LETTERS: readonly Letter[] = [
  { x: 0, d: 'M13,87V13M13,13H40A17,17 0 0 1 40,47H13M36,47L59,87' },
  { x: 78, d: 'M13,50A25,37 0 1 0 63,50A25,37 0 1 0 13,50' },
  { x: 160, d: 'M13,50A25,37 0 1 0 63,50A25,37 0 1 0 13,50' },
  { x: 242, d: 'M13,87V13L42,57L71,13V87' },
  { x: 332, d: 'M13,87L38,13L63,87M22,63H54' },
  { x: 414, d: 'M13,13H57M35,13V87' },
  { x: 490, d: 'M53,13H13V87H53M13,50H46' },
];

export const CROWN_PEAKS =
  'M9,62L3,16C3,11 8,9 12,13L30,34L44,8C47,2 53,2 56,8L70,34L88,13C92,9 97,11 97,16L91,62Z';
export const CROWN_BAND = 'M8,62H92A7,7 0 0 1 92,80H8A7,7 0 0 1 8,62Z';
export const CROWN_PEARLS = [
  { cx: 14, cy: 26, r: 6 },
  { cx: 50, cy: 22, r: 8 },
  { cx: 86, cy: 26, r: 6 },
] as const;

/** Where the crown sits on the wordmark. */
export const CROWN_ON_WORDMARK = 'translate(68 -69.56) scale(0.96) rotate(-8 50 86)';
export const WORDMARK_VIEWBOX = '-14 -83.56 584 213.06';
export const WORDMARK_ASPECT = 584 / 213.06;
export const CROWN_VIEWBOX = '-6 -6 112 98';

/** The mark's own colours: the outline, the face, its shade and the pearls. */
export const MARK_INK = 'var(--c-mark-ink)';
export const MARK_GOLD = 'var(--c-identity-gold)';
export const MARK_SHADE = 'var(--c-mark-shade)';
export const MARK_PEARL = 'var(--c-mark-pearl)';
