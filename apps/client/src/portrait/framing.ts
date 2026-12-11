/**
 * How a rendered raccoon portrait is framed.
 *
 * One camera and one light rig for all nineteen, so the set reads as one
 * system and nobody looks lit differently from the character beside them.
 * The only thing that changes between characters is the raccoon.
 *
 * This file is the arithmetic, kept pure and away from three.js so it can be
 * tested without a canvas: given how big the subject is and how tall and wide
 * the frame is, how far back does the camera stand? The portrait page does
 * the loading, posing and rendering; this decides the shot.
 */

/** How big the thing in front of the camera is, in metres. */
export interface PortraitSubject {
  /** Top to bottom of what must be in frame. */
  readonly height: number;
  /** Side to side of what must be in frame. */
  readonly width: number;
}

/** One of the two shots, as pixels on disk and a lens to take it with. */
export interface PortraitVariant {
  readonly pixels: { readonly width: number; readonly height: number };
  /** Vertical field of view, degrees. Long enough that the face is not bent. */
  readonly fov: number;
  /** How much of the frame the subject fills, 0 to 1. The rest is air. */
  readonly fill: number;
}

/**
 * The two shots the interface asks for.
 *
 * `head` is `RaccoonMark variant="head"`: a square, used in the avatar ring,
 * the menu rows, the welcome mates and the picker tiles. Its largest call
 * site is `Avatar size={88}` on the profile screen, which draws its mark at
 * 82 CSS pixels — 164 device pixels on a 2x screen. 192 covers it with a
 * little to spare and nothing is upscaled.
 *
 * `body` is `variant="body"`, which every call site draws at `size` wide by
 * `size * 1.45` tall, so the frame keeps that ratio exactly. Its largest
 * *drawn* call site is the confrontation's `size={96}`, 192x278 device
 * pixels; `RaccoonPreview`'s loading fallback can ask for more than that on a
 * tall desktop column, so the shot is taken at 384 wide, which covers the
 * confrontation outright and the tallest transient fallback to within a
 * whisker. Going to the full 416 the desktop hero could want would add about
 * a fifth again to every file for a picture that is on screen while a model
 * loads and is then faded out from under.
 *
 * A longer lens than the live stage's 32 degrees: a portrait has no room to
 * put the camera, and 26 keeps the muzzle from bulging the way a wide lens
 * bulges a nose.
 */
export const PORTRAIT_VARIANTS = {
  head: { pixels: { width: 192, height: 192 }, fov: 26, fill: 0.8 },
  body: { pixels: { width: 384, height: 557 }, fov: 26, fill: 0.88 },
} as const;

export type PortraitVariantName = keyof typeof PORTRAIT_VARIANTS;

/** Every shot, named, for the renderer to walk. */
export const PORTRAIT_VARIANT_NAMES: readonly PortraitVariantName[] = ['head', 'body'];

/**
 * Rendered at this multiple of the output size and then resized down, which
 * is the cheapest antialiasing there is and the only one that behaves the
 * same on a software renderer as on a card.
 */
export const PORTRAIT_SUPERSAMPLE = 2;

/**
 * How far back the camera stands so the subject fills `fill` of the frame.
 *
 * The field of view is vertical, so a frame narrower than the subject is
 * wide — the body shot is, at 0.69 — would crop an elbow if only the height
 * were solved for. Both are solved and the camera takes the further of the
 * two answers, so the subject fits across as well as up, whatever the frame.
 */
export function portraitDistance(
  subject: PortraitSubject,
  variant: PortraitVariant,
  frameAspect: number,
): number {
  const halfAngle = Math.tan(((variant.fov / 2) * Math.PI) / 180);
  const forHeight = subject.height / variant.fill / (2 * halfAngle);
  const forWidth = subject.width / variant.fill / (2 * halfAngle * frameAspect);
  return Math.max(forHeight, forWidth);
}

/** Width over height of a variant's frame. */
export function frameAspect(variant: PortraitVariant): number {
  return variant.pixels.width / variant.pixels.height;
}

/**
 * The slice of a standing raccoon that is head and shoulders.
 *
 * Measured off the rig rather than guessed as a fraction of his height: the
 * crown is the top of the posed bounding box, which on these models is the
 * ear tips, and the shoulders are the shoulder bones. The crop runs from the
 * crown down past the shoulders by `chest` of the crown-to-shoulder span, so
 * there is a collar in the picture and the head is not a balloon on a line.
 *
 * Returned as a span rather than a camera so the caller keeps the three.js.
 */
export function headAndShoulders(
  crownY: number,
  shoulderY: number,
  chest = 0.55,
): { readonly centreY: number; readonly height: number } {
  const span = Math.max(crownY - shoulderY, crownY * MIN_HEAD_SPAN);
  const bottom = crownY - span * (1 + chest);
  return { centreY: (crownY + bottom) / 2, height: crownY - bottom };
}

/**
 * The smallest crown-to-shoulder span the crop will believe, as a fraction
 * of the raccoon's height.
 *
 * A rig that reports its shoulders level with its ears, or above them, would
 * otherwise give a crop of nothing and a camera inside the model's skull. A
 * raccoon's head is about a fifth of him, so a fifth is the floor: wrong for
 * that one rig, but wrong in a way that still produces a portrait.
 */
const MIN_HEAD_SPAN = 0.18;
