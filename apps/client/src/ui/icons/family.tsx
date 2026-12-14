/**
 * The ROOMATE icon family: one grid, one stroke, one size scale.
 *
 * `docs/design/IDENTITY.md` §2 is the rule this file enforces. Every icon in
 * the client is a Lucide outline drawn on the 24-unit grid (or one of our own
 * glyphs drawn on the same grid, see `ChipIcon`), and every one of them goes
 * through `familyIcon` below. The wrapper does three things a call site used
 * to decide for itself, in eleven sizes and six stroke weights:
 *
 *   1. It snaps the size to the family scale, so an 18 next to a 20 next to a
 *      16 reads as one row rather than three.
 *   2. It sets the stroke for that size from one optical table, so a hero
 *      glyph at 64 px is not a cartoon outline and a 14 px glyph in a line of
 *      text does not go faint. A call site's own `strokeWidth` is ignored:
 *      the weight is the family's, not the screen's.
 *   3. It marks the svg with `data-icon="family"`, so a test can tell a
 *      family glyph from a stray one in the running game.
 *
 * The public props are Lucide's, so an import swap is the whole migration.
 */

import { forwardRef } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';

/** The family's size scale, in CSS pixels. 18 is the interface default. */
export const ICON_STEPS = [14, 18, 22, 28, 40, 64, 96] as const;
export type IconStep = (typeof ICON_STEPS)[number];

/** The interface icon. BUILD-FLOW ruling 4: icons are 18 px. */
export const ICON_DEFAULT: IconStep = 18;

/**
 * The rendered stroke, in CSS pixels, at each step. Thin enough to read as
 * the clean charcoal-glass HUD in the benchmark, heavy enough to survive a
 * bright 3D frame behind it. It grows with the glyph, but far slower than
 * the glyph does, which is what keeps a 96 px empty-state mark delicate.
 */
const OPTICAL_STROKE: Readonly<Record<IconStep, number>> = {
  14: 1.4,
  18: 1.6,
  22: 1.75,
  28: 2,
  40: 2.25,
  64: 2.75,
  96: 3.25,
};

/** The nearest step on the scale. Ties go to the smaller step. */
export function snapIconSize(size: number): IconStep {
  let best: IconStep = ICON_DEFAULT;
  let gap = Number.POSITIVE_INFINITY;
  for (const step of ICON_STEPS) {
    const d = Math.abs(step - size);
    if (d < gap) {
      gap = d;
      best = step;
    }
  }
  return best;
}

/** The `strokeWidth` (in 24-grid units) that renders the family weight. */
export function familyStroke(step: IconStep): number {
  return Math.round(((OPTICAL_STROKE[step] * 24) / step) * 100) / 100;
}

/** A Lucide outline, brought into the family. */
export function familyIcon(Base: LucideIcon): LucideIcon {
  const Icon = forwardRef<SVGSVGElement, Omit<LucideProps, 'ref'>>(function FamilyIcon(
    { size, ...rest },
    ref,
  ) {
    const step = typeof size === 'number' ? snapIconSize(size) : ICON_DEFAULT;
    return (
      <Base
        aria-hidden
        {...rest}
        ref={ref}
        size={step}
        strokeWidth={familyStroke(step)}
        nonScalingStroke={false}
        data-icon="family"
      />
    );
  });
  Icon.displayName = Base.displayName ?? 'FamilyIcon';
  return Icon;
}
