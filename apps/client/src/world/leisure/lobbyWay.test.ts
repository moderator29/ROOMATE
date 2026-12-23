/**
 * The way across the hotel's lobby to its lifts stays clear of tall leaves.
 *
 * The lens follows a pace or two behind him and cuts the corner he turns, so
 * a tree beside the way ends up around the lens: the whole picture went
 * green for half a second on the way to the lift.
 */

import { describe, expect, it } from 'vitest';
import { OVERNIGHT_IDS, OVERNIGHT_LOBBY, interiorAt } from '@roomate/content';
import { findPath, navGridFor } from '@roomate/sim';

/** Leaves this near the way reach the lens on the corner, metres. */
const LEAF_ROOM = 1.6;
const TALL = 1.3;

const lobby = interiorAt(OVERNIGHT_LOBBY);
if (lobby === null) throw new Error('the hotel has a lobby');
const spawn = lobby.spawnPoints[0];
if (spawn === undefined) throw new Error('the lobby has an arrival');
const trees = lobby.objects.filter((o) => o.kind === 'potted-tree' && o.height > TALL);

describe('the way to the hotel lifts', () => {
  it.each([OVERNIGHT_IDS.liftLobbyA, OVERNIGHT_IDS.liftLobbyB])('passes no tree on %s', (id) => {
    const lift = lobby.objects.find((o) => o.id === id)?.interactAt;
    if (lift === undefined) throw new Error('a lift is stood at');
    const way = [spawn, ...findPath(navGridFor(lobby), spawn, lift), lift];
    expect(trees.length).toBeGreaterThan(0);
    const near = trees.filter((tree) =>
      way.slice(1).some((to, i) => {
        const from = way[i] ?? to;
        const [dx, dz] = [to.x - from.x, to.z - from.z];
        const along = dx * dx + dz * dz;
        const t =
          along === 0
            ? 0
            : Math.min(1, Math.max(0, ((tree.x - from.x) * dx + (tree.z - from.z) * dz) / along));
        return Math.hypot(tree.x - from.x - dx * t, tree.z - from.z - dz * t) < LEAF_ROOM;
      }),
    );
    expect(near.map((tree) => tree.id)).toEqual([]);
  });
});
