/**
 * The notch and the rounded corners, in CSS pixels, for code that places
 * things by arithmetic rather than by stylesheet.
 *
 * `env(safe-area-inset-*)` is only readable through a box that uses it, so
 * one hidden probe is padded by it and measured. Held per screen size: a
 * phone turning is the only time it changes, and the speech layer asks for
 * it every frame. In landscape the notch is on a side (`CLAUDE.md` section 3),
 * so left and right are the two that matter.
 */

import { screenSize } from './measured.ts';

export interface SideInsets {
  readonly left: number;
  readonly right: number;
}

let probe: HTMLDivElement | null = null;
let held: { readonly width: number; readonly height: number; readonly sides: SideInsets } | null =
  null;

export function safeSides(): SideInsets {
  const { width, height } = screenSize();
  if (held !== null && held.width === width && held.height === height) return held.sides;
  if (probe === null) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);';
    document.body.appendChild(probe);
  }
  const style = getComputedStyle(probe);
  const sides = {
    left: parseFloat(style.paddingLeft) || 0,
    right: parseFloat(style.paddingRight) || 0,
  };
  held = { width, height, sides };
  return sides;
}
