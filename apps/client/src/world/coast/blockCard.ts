/**
 * A seafront block as a far card: its body as one box, and its sea face as
 * one flat quad painted with the balcony bay it is built from, repeated bay
 * by bay and storey by storey. Past `COAST_CARD_FROM_M` the town is drawn
 * this way (`Apartments.tsx`): a block is a dozen triangles instead of a
 * few thousand, and at that distance a balcony is a few pixels either way.
 *
 * The painting is the near block's own parts, flattened: the slab and its
 * white edge at the foot, the fins either side, the sliding door in its
 * frame, and the bar railing across the front. The wall is drawn white so
 * the block's own render colour, on the card's vertices, tints it.
 */

import {
  CanvasTexture,
  type Color,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { COAST_TOWN_BLOCKS } from '@roomate/content';
import type { Batch } from '../districts/batch.ts';

const B = COAST_TOWN_BLOCKS;
const SEA_FACE = Math.PI;
const PX = 128;

export interface CardBatches {
  readonly body: Batch;
  readonly face: Batch;
}

function canvas(): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = PX;
  c.height = PX;
  const g = c.getContext('2d');
  return g === null ? null : { c, g };
}

function texture(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}

/** One balcony bay, a storey high, by day; and its lit door, for the night. */
export function balconyBayTextures(): { readonly map: Texture; readonly glow: Texture } | null {
  const day = canvas();
  const night = canvas();
  if (day === null || night === null) return null;
  const { g } = day;
  const p = (v: number): number => Math.round(v * PX);
  /* Wall (white: tinted by the block's render), the fins at the edges a shade darker. */
  g.fillStyle = '#f4f1ea';
  g.fillRect(0, 0, PX, PX);
  g.fillStyle = '#dcd7cc';
  g.fillRect(0, 0, p(0.05), PX);
  g.fillRect(p(0.95), 0, p(0.05), PX);
  /* The sliding door in its frame, the room dim behind the glass. */
  g.fillStyle = '#e8e6e0';
  g.fillRect(p(0.17), p(0.16), p(0.56), p(0.72));
  g.fillStyle = '#3f525a';
  g.fillRect(p(0.19), p(0.18), p(0.52), p(0.68));
  g.fillStyle = '#5d717a';
  g.fillRect(p(0.19), p(0.18), p(0.52), p(0.14));
  g.fillStyle = '#e8e6e0';
  g.fillRect(p(0.44), p(0.18), p(0.02), p(0.68));
  /* The railing: bars, and the white top rail. */
  g.fillStyle = 'rgba(70, 74, 76, 0.75)';
  for (let x = 0.08; x < 0.92; x += 0.035) g.fillRect(p(x), p(0.58), Math.max(1, p(0.01)), p(0.32));
  g.fillStyle = '#eeece6';
  g.fillRect(p(0.06), p(0.56), p(0.88), p(0.03));
  /* The slab, its white edge, and the shadow it throws on the storey below. */
  g.fillStyle = '#d8d4cc';
  g.fillRect(0, p(0.9), PX, p(0.06));
  g.fillStyle = '#f2f0ea';
  g.fillRect(0, p(0.96), PX, p(0.04));
  g.fillStyle = 'rgba(0, 0, 0, 0.18)';
  g.fillRect(0, 0, PX, p(0.05));

  const n = night.g;
  n.fillStyle = '#000000';
  n.fillRect(0, 0, PX, PX);
  n.fillStyle = '#ffd29a';
  n.fillRect(p(0.19), p(0.18), p(0.52), p(0.68));
  return { map: texture(day.c), glow: texture(night.c) };
}

/** A block's far card: its body (parapet included) and its painted sea face. */
export function addCard(
  card: CardBatches,
  x0: number,
  x1: number,
  front: number,
  storeys: number,
  render: Color,
): void {
  const width = x1 - x0;
  const cx = (x0 + x1) / 2;
  const height = B.ground + storeys * B.storey;
  const bays = Math.max(3, Math.round(width / 3.7));
  card.body.box(
    [cx, (height + 0.9) / 2, front + B.depth / 2],
    [width, height + 0.9, B.depth],
    render,
  );
  /* Over the upper storeys, where the balconies are: the ground floor is the body's own wall. */
  const faceBottom = B.ground + B.storey;
  const faceHeight = height - faceBottom;
  card.face.quad(
    [cx, faceBottom + faceHeight / 2, front - 0.03],
    width,
    faceHeight,
    SEA_FACE,
    [0, 0, bays, storeys - 1],
    render,
  );
}
