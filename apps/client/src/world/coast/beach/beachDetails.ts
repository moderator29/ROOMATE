/**
 * The small things on Gull Point's beach (`docs/SMALL-DETAILS.md` §17):
 * sandcastles by the water with buckets and spades, sunscreen on the
 * towels, a book left on a lounger, the swim-between flags, lifebuoys on
 * the railing, bunting along the promenade, striped deck chairs by the bar,
 * surfboards against its wall, the ice-cream cart with its dropped cone,
 * and where the beach ball bounces. Pure and seeded, so tested and the
 * same everywhere.
 */

import { COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';
import { BAR_DECK_Y } from './BeachBar.tsx';
import { sandY, type BeachLayout, type Placed } from './beachLayout.ts';

const B = COAST_BEACH;
const L = COAST_LAYOUT;

export interface BeachDetails {
  /** `colour` 1 marks the one kicked half over. */
  readonly sandcastles: readonly Placed[];
  readonly buckets: readonly Placed[];
  readonly spades: readonly Placed[];
  readonly sunscreen: readonly Placed[];
  readonly book: Placed | null;
  readonly swimFlags: readonly Placed[];
  readonly lifebuoys: readonly Placed[];
  /** The bunting's strings: from one point to the next, at the posts' height. */
  readonly bunting: readonly (readonly [Placed, Placed])[];
  readonly deckChairs: readonly Placed[];
  readonly surfboards: readonly Placed[];
  readonly iceCream: Placed;
  readonly droppedCone: Placed;
  /** Where the beach ball bounces between two players. */
  readonly ball: { readonly from: Placed; readonly to: Placed };
}

const at = (x: number, z: number, turn: number, colour: number, y = sandY(x, z)): Placed => ({
  x,
  y,
  z,
  turn,
  colour,
});

/** The ice-cream cart: at the foot of the east steps, beside the walkway. */
export const ICE_CREAM = { x: B.stepsX[2] + 3.2, z: L.seawall.edgeZ - 3.4 } as const;

export function beachDetails(layout: BeachLayout): BeachDetails {
  /* Sandcastles a few metres above the swash, each with its bucket and spade. */
  const sandcastles: Placed[] = [];
  const buckets: Placed[] = [];
  const spades: Placed[] = [];
  [-96, -61, -8, 26].forEach((x, i) => {
    const z = B.waterlineZ + 4.4 + hash2(i, 51.2) * 1.2;
    sandcastles.push(at(x, z, hash2(i, 52.3) * 6.28, i === 1 ? 1 : 0));
    buckets.push(at(x + 0.7, z + 0.3, hash2(i, 53.1) * 6.28, i % 3));
    spades.push(at(x - 0.5, z + 0.45, hash2(i, 54.7) * 6.28, (i + 1) % 3));
  });

  /* A bottle of sunscreen on a third of the towels: the sunburn gag needs one. */
  const sunscreen = layout.towels
    .filter((_, i) => hash2(i, 55.5) < 0.34)
    .map((t, i) => at(t.x + 0.3, t.z - 0.6, t.turn + 1.2, i % 2, t.y + 0.04));

  /* A book face down on the first free lounger. */
  const free = layout.loungers.find((l) => !l.taken);
  const book =
    free === undefined ? null : at(free.x, free.z - 0.3, free.turn + 0.3, 0, free.y + 0.44);

  /* Swim between the flags: either side of the lifeguard's patch of water. */
  const swimFlags = [B.lifeguard.x - 14, B.lifeguard.x + 14].map((x, i) =>
    at(x, B.waterlineZ + 1.6, 0, i),
  );

  /* A lifebuoy on the railing every so often, clear of the steps. */
  const lifebuoys: Placed[] = [];
  for (let x = B.busy.fromX + 8; x < B.busy.toX; x += 37) {
    if (B.stepsX.some((s) => Math.abs(x - s) < 3)) continue;
    lifebuoys.push(at(x, L.seawall.edgeZ + 0.18, 0, 0, 0.15 + 0.78));
  }

  /* Bunting from post to post along the promenade's sea edge. */
  const bunting: [Placed, Placed][] = [];
  const posts: Placed[] = [];
  for (let x = B.busy.fromX; x <= B.busy.toX; x += 12) {
    posts.push(at(x, L.seawall.edgeZ + 0.3, 0, 0, 3.4));
  }
  for (let i = 0; i + 1 < posts.length; i += 1) {
    const a = posts[i];
    const b = posts[i + 1];
    if (a !== undefined && b !== undefined) bunting.push([a, b]);
  }

  /* Striped deck chairs on the sand by the bar, in a loose row facing the sea. */
  const deckChairs = [-31.5, -30.2, -28.6, -15.4, -13.9].map((x, i) =>
    at(x, B.bar.z - 3.6 - hash2(i, 56.6) * 0.8, Math.PI + (hash2(i, 57.2) - 0.5) * 0.5, i % 3),
  );

  /* Three surfboards on the deck against the bar's east wall. */
  const surfboards = [0, 1, 2].map((i) =>
    at(B.bar.x + B.bar.width / 2 + 0.16, B.bar.z - 0.6 + i * 0.55, Math.PI / 2, i, BAR_DECK_Y),
  );

  const iceCream = at(ICE_CREAM.x, ICE_CREAM.z, 0, 0);
  const droppedCone = at(ICE_CREAM.x - 1.1, ICE_CREAM.z - 2.3, 2.1, 0);

  const ballZ = B.waterlineZ + 6.5;
  const ball = { from: at(-88, ballZ, 0, 0), to: at(-81.5, ballZ + 1.2, 0, 0) };

  return {
    sandcastles,
    buckets,
    spades,
    sunscreen,
    book,
    swimFlags,
    lifebuoys,
    bunting,
    deckChairs,
    surfboards,
    iceCream,
    droppedCone,
    ball,
  };
}
