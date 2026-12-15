/**
 * The route strip over a carriage's windows: the line's band in its own
 * colour, a dot per stop with its name under it, drawn from the network's
 * own data so the strip is the line the train runs.
 */

import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { tailwayLine, tailwayStop } from '@roomate/content';

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

/** The strip for one line, or null away from a browser or for an unknown line. */
export function routeStripTexture(lineId: string): Texture | null {
  const line = tailwayLine(lineId);
  if (line === undefined || typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 128;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#f4f2ec';
  g.fillRect(0, 0, c.width, c.height);
  const stops = line.stops.map((id) => tailwayStop(id)?.name ?? '');
  const left = 70;
  const step = (c.width - left * 2) / Math.max(1, stops.length - 1);
  const bandY = 44;
  g.fillStyle = line.colour;
  g.fillRect(left, bandY - 7, c.width - left * 2, 14);
  g.font = `600 22px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  stops.forEach((name, i) => {
    const x = left + i * step;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x, bandY, 13, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = line.colour;
    g.stroke();
    g.fillStyle = '#2a2d31';
    g.fillText(name, x, bandY + 24, step - 8);
  });
  const made = new CanvasTexture(c);
  made.colorSpace = SRGBColorSpace;
  made.minFilter = LinearFilter;
  made.wrapS = RepeatWrapping;
  made.anisotropy = 8;
  return made;
}
