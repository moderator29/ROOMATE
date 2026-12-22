/**
 * How solid each piece of merged furniture is drawn.
 *
 * The furniture built from code parts is merged into one mesh a surface, so
 * a phone can afford it, and a merged piece has no object of its own to
 * hide. Each piece has a slot here instead: the merge writes the slot into
 * the piece's vertices (`paintParts`) and the shared prop materials read how
 * solid it is from this one small texture (`props/materials.ts`). Clearing a
 * piece is one byte written. It costs no draw call, and no material of its
 * own, and the tube that used to cut a hole through the kitchen is off.
 */

import { DataTexture, NearestFilter, RedFormat, UnsignedByteType } from 'three';

/** The vertex attribute the slot travels in. A mesh without it reads slot 0, which is always whole. */
export const PIECE_ATTRIBUTE = 'aPiece';

/** Slots kept: far more pieces than any one home holds. Slot 0 is never given out. */
const SLOTS = 2048;

const solid = new Uint8Array(SLOTS).fill(255);
const slots = new Map<string, number>();

function makeTexture(): DataTexture {
  const texture = new DataTexture(solid, SLOTS, 1, RedFormat, UnsignedByteType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/** What the shaders read: one texel a slot. */
export const pieceUniforms = { uPieces: { value: makeTexture() } };

/** The slot of a piece, the same one every time it is asked for. 0, never cleared, once they run out. */
export function pieceSlot(id: string): number {
  const known = slots.get(id);
  if (known !== undefined) return known;
  if (slots.size + 1 >= SLOTS) return 0;
  const slot = slots.size + 1;
  slots.set(id, slot);
  return slot;
}

/** Draw a piece this solid, 1 whole to 0 gone. */
export function setPieceSolid(slot: number, opacity: number): void {
  if (slot <= 0 || slot >= SLOTS) return;
  const byte = Math.round(Math.min(1, Math.max(0, opacity)) * 255);
  if (solid[slot] === byte) return;
  solid[slot] = byte;
  pieceUniforms.uPieces.value.needsUpdate = true;
}

/** How solid a piece is drawn, for the debug read-out and the tests. */
export function pieceSolid(slot: number): number {
  return (solid[slot] ?? 255) / 255;
}
