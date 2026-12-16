/**
 * The single track along the shore: a ballast shoulder, concrete sleepers
 * every 0.6 m, two rails built as foot, web and head with a bright worn
 * running face on top, and, where the beach road crosses, the yellow deck
 * plates laid flush with the rail heads with check rails inside the gauge.
 */

import { useMemo } from 'react';
import { COAST_LAYOUT } from '@roomate/content';
import { Many, type Piece } from '../rail/parts.tsx';
import { Tiled } from './coastParts.tsx';
import type { CoastMaterials } from './coastMaterials.ts';

const L = COAST_LAYOUT;
const BALLAST_TOP = 0.12;
const SLEEPER_TOP = 0.17;
const HEAD = 0.03;
const WEB_TOP = L.railTop - HEAD;
const FOOT = SLEEPER_TOP + 0.02;
/** Where a player can stand close enough to see a rail clip: the halt to the crossing, and a little either side. */
const CLIPS_FROM = L.platform.fromX - 8;
const CLIPS_TO = L.crossing.centreX + 12;

/** The x ranges the plates cover, where sleepers and ballast are hidden. */
export function crossingSpan(): [number, number] {
  const c = L.crossing;
  return [c.centreX - c.roadWidth / 2 - 0.4, c.centreX + c.roadWidth / 2 + 0.4];
}

interface Rails {
  readonly heads: Piece[];
  readonly faces: Piece[];
  readonly webs: Piece[];
  readonly sleepers: Piece[];
  readonly clips: Piece[];
}

function rails(): Rails {
  const out: Rails = { heads: [], faces: [], webs: [], sleepers: [], clips: [] };
  const length = L.trackTo - L.trackFrom;
  const mid = (L.trackTo + L.trackFrom) / 2;
  const [plateFrom, plateTo] = crossingSpan();
  for (const side of [-1, 1]) {
    const z = L.trackZ + (side * L.gauge) / 2;
    out.heads.push({ at: [mid, WEB_TOP + HEAD / 2, z], size: [length, HEAD, 0.066] });
    /* The running face: a polished band on the head, narrower than it, a hair proud. */
    out.faces.push({ at: [mid, L.railTop + 0.001, z - side * 0.004], size: [length, 0.002, 0.04] });
    out.webs.push({ at: [mid, (FOOT + WEB_TOP) / 2, z], size: [length, WEB_TOP - FOOT, 0.018] });
    out.webs.push({ at: [mid, SLEEPER_TOP + 0.01, z], size: [length, 0.02, 0.13] });
  }
  for (let x = L.trackFrom + 0.3; x < L.trackTo; x += 0.6) {
    if (x > plateFrom && x < plateTo) continue;
    out.sleepers.push({ at: [x, SLEEPER_TOP - 0.08, L.trackZ], size: [0.24, 0.16, 2.0] });
    /* The clips are five centimetres: past the halt and the crossing they
       are under a pixel, and four to a sleeper they were 40k triangles. */
    if (x < CLIPS_FROM || x > CLIPS_TO) continue;
    for (const side of [-1, 1]) {
      for (const off of [-0.09, 0.09]) {
        out.clips.push({
          at: [x, SLEEPER_TOP + 0.03, L.trackZ + (side * L.gauge) / 2 + off],
          size: [0.07, 0.05, 0.05],
        });
      }
    }
  }
  return out;
}

export function Track({
  materials: m,
  clips = true,
}: {
  readonly materials: CoastMaterials;
  /** The rail clips by the halt; a phone's low tier leaves them off. */
  readonly clips?: boolean;
}): React.JSX.Element {
  const parts = useMemo(rails, []);
  const [plateFrom, plateTo] = crossingSpan();
  const width = plateTo - plateFrom;
  const ballastWidth = L.platform.edgeZ - -2.3;
  const ballastZ = (L.platform.edgeZ + -2.3) / 2;
  return (
    <group>
      {/* The ballast bed, either side of the crossing, its shoulder sloping to the verge. */}
      {[
        [L.trackFrom, plateFrom],
        [plateTo, L.trackTo],
      ].map(([a = 0, b = 0]) => (
        <group key={a}>
          <Tiled
            at={[(a + b) / 2, BALLAST_TOP / 2, ballastZ]}
            size={[b - a, BALLAST_TOP, ballastWidth]}
            tile={1.6}
            material={m.ballast}
          />
          <Tiled
            at={[(a + b) / 2, 0.06, L.trackZ]}
            size={[b - a, 0.14, 2.3]}
            tile={1.6}
            material={m.ballast}
          />
        </group>
      ))}
      <Many pieces={parts.sleepers} material={m.sleeper} castShadow={false} />
      {clips ? <Many pieces={parts.clips} material={m.steelDark} castShadow={false} /> : null}
      <Many pieces={parts.webs} material={m.railWeb} />
      <Many pieces={parts.heads} material={m.railHead} />
      <Many pieces={parts.faces} material={m.galvanised} castShadow={false} receiveShadow={false} />
      {/* The crossing deck: plates flush with the rail heads, gaps for the flanges. */}
      {[
        [-2.4, L.trackZ - L.gauge / 2 - 0.05],
        [L.trackZ - L.gauge / 2 + 0.07, L.trackZ + L.gauge / 2 - 0.07],
        [L.trackZ + L.gauge / 2 + 0.05, 2.4],
      ].map(([a = 0, b = 0]) => (
        <Tiled
          key={a}
          at={[(plateFrom + plateTo) / 2, (L.railTop - 0.004) / 2, (a + b) / 2]}
          size={[width, L.railTop - 0.004, b - a]}
          tile={1.0}
          tileV={1.5}
          material={m.plate}
        />
      ))}
      {/* Check rails inside the gauge, holding the flangeway open. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[
            (plateFrom + plateTo) / 2,
            L.railTop - 0.02,
            L.trackZ + side * (L.gauge / 2 - 0.085),
          ]}
          material={m.railWeb}
        >
          <boxGeometry args={[width, 0.04, 0.03]} />
        </mesh>
      ))}
    </group>
  );
}
