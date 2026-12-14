/** Which kit lobby a ground-floor ear stands in. */

import type { LobbySoundZone } from '@roomate/content';
import type { LobbyZone } from '@roomate/world';

/** The lobby zone the viewer stands in on the ground floor, if any. */
export function lobbyAt(
  lobbies: readonly LobbyZone[],
  x: number,
  z: number,
): LobbySoundZone | null {
  for (const lobby of lobbies) {
    const { minX, maxX, minZ, maxZ } = lobby.bounds;
    if (lobby.y0 <= 0.5 && x >= minX && x <= maxX && z >= minZ && z <= maxZ) return lobby.zone;
  }
  return null;
}
