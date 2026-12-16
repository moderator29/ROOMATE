/**
 * The big ships' liveries: each line's mark (a ring with its initials) and
 * its name, painted on a canvas once, for the funnel and, at hull scale,
 * along the topsides; and the owner's name under it. Our own fictional
 * companies only (`SHIPPING_LINES`), spelled from content, never typed here.
 */

import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace, type Texture } from 'three';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';

export interface Line {
  readonly company: string;
  readonly owner: string;
  readonly colour: string;
  readonly ink: string;
}

const initials = (company: string): string =>
  company
    .split(' ')
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('');

function finish(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 16;
  return t;
}

/** The funnel mark: the line's ring and initials on its colour, square. */
export function funnelMark(line: Line): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = line.colour;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = line.ink;
  g.lineWidth = 26;
  g.beginPath();
  g.arc(256, 256, 190, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = line.ink;
  g.font = `800 190px ${TYPE}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(initials(line.company), 256, 270);
  return finish(c);
}

/** The hull's lettering: the line's name, big, and the owner's under it, on clear. */
export function hullLettering(line: Line, ink: string = line.ink): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 384;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 210px ${TYPE}`;
  const width = g.measureText(line.company.toUpperCase()).width;
  const squeeze = Math.min(1, 1900 / Math.max(1, width));
  g.save();
  g.translate(1024, 150);
  g.scale(squeeze, 1);
  g.fillText(line.company.toUpperCase(), 0, 0);
  g.restore();
  g.font = `700 92px ${TYPE}`;
  g.fillText(line.owner, 1024, 318);
  return finish(c);
}
