/**
 * Furniture that is all behind walls and shut doors, kept from the lens.
 *
 * A home's modelled pieces are a draw each, and from the corridor of flat 3B
 * two hundred of them were drawn, most in rooms with their doors shut. What
 * the lens cannot see is moved to a layer it does not draw. The sun still
 * does (`StillShadows.ts`): were a piece hidden outright, the kept shadow map
 * would be made again each time a door opened.
 */

import type { Mesh } from 'three';

/** Nothing else in the game uses it; 27 to 29 are the shadows' own. */
export const BEHIND_WALLS_LAYER = 26;

interface Kept {
  readonly room: string;
  /** Drawn once already: its pictures are on the card, so nothing waits when the door opens. */
  drawn: boolean;
}

const pieces = new Map<Mesh, Kept>();
/** The rooms the lens may see into, or null where every room is drawn. */
let open: ReadonlySet<string> | null = null;

function settle(mesh: Mesh, { room, drawn }: Kept): void {
  const hide = drawn && open !== null && !open.has(room);
  mesh.layers.set(hide ? BEHIND_WALLS_LAYER : 0);
}

/** Gives a room's still piece over, once it stands there. Returns the taking back of it. */
export function standsInRoom(mesh: Mesh, room: string): () => void {
  const kept: Kept = { room, drawn: false };
  const before = mesh.onAfterRender.bind(mesh);
  mesh.onAfterRender = (...frame) => {
    before(...frame);
    mesh.onAfterRender = before;
    kept.drawn = true;
  };
  pieces.set(mesh, kept);
  return () => {
    pieces.delete(mesh);
    mesh.onAfterRender = before;
    mesh.layers.set(0);
  };
}

/** Says which rooms can be seen into. */
export function drawRooms(rooms: ReadonlySet<string> | null): void {
  open = rooms;
  for (const [mesh, kept] of pieces) settle(mesh, kept);
}
