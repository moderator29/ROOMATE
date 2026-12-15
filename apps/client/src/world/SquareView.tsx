/**
 * Fairlight Square, drawn.
 *
 * The square is a block the district generator leaves unbuilt, and what
 * stands on it is ordinary interior-object data in district metres. So it
 * is drawn by the flat's own `Scenery`: the same builders, the same merge
 * by material, the same handful of draw calls. Nothing new is rendered
 * here — the one job of this file is to put the square's objects into the
 * street's scene and to stop drawing them when nobody is near.
 *
 * **It stops drawing them when nobody is near.** The Row is 266 metres
 * across and the square is one block of it; a player standing outside
 * Number 14 is 60 metres away and would otherwise pay every one of the
 * square's materials for something a few pixels wide. The district's own
 * streaming works the same way and for the same reason.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4 } from 'three';
import { PALETTE, PROPS, SQUARE_GROUND, SQUARE_SURFACE_Y, squareObjects } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { Scenery } from '../scene/props/Prop.tsx';
import { decal, disc, placeParts, type Part, type PlacedPart } from '../scene/props/shapes.tsx';

/**
 * How near the viewer has to be before the square is drawn, in metres.
 *
 * Measured against the block rather than guessed: the square is 44 by 34,
 * so its far corner is 28 metres from its centre, and this clears the
 * whole of it by another street's width before anything appears.
 */
const DRAW_WITHIN = 78;
/** How often that distance is tested, in seconds. Eight times a second. */
const POLL_SECONDS = 0.125;

export interface SquareViewProps {
  readonly layout: DistrictLayout;
  /** The player, read on the frame loop rather than on every render. */
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

/**
 * The paving pattern: lawn panels, the paths across them and the apron the
 * fountain stands on. Flat patches in colours the game already owns — the
 * block itself is paved by the district's own kit, so this is the pattern
 * on it rather than the surface.
 */
function groundParts(centre: { x: number; z: number }): Part[] {
  const parts: Part[] = [];
  for (const lawn of SQUARE_GROUND.lawns) {
    parts.push(
      decal(
        PROPS.rugStripe,
        [centre.x + lawn.x, 0.006, centre.z + lawn.z],
        [lawn.width, lawn.depth],
        { surface: 'floor' },
      ),
    );
  }
  for (const path of SQUARE_GROUND.paths) {
    parts.push(
      decal(
        PALETTE.floorPale,
        [centre.x + path.x, 0.01, centre.z + path.z],
        [path.width, path.depth],
        { surface: 'floor' },
      ),
    );
  }
  parts.push(
    disc(
      PALETTE.floorPale,
      [centre.x + SQUARE_GROUND.apron.x, 0.012, centre.z + SQUARE_GROUND.apron.z],
      SQUARE_GROUND.apron.radius,
      { surface: 'floor' },
    ),
    disc(
      PROPS.applianceShade,
      [centre.x + SQUARE_GROUND.apron.x, 0.014, centre.z + SQUARE_GROUND.apron.z],
      SQUARE_GROUND.apron.radius * 0.62,
      { surface: 'floor' },
    ),
  );
  return parts;
}

export function SquareView({ layout, viewerRef }: SquareViewProps): React.JSX.Element | null {
  const square = layout.square;
  const centre = useMemo(
    () =>
      square === null ? null : { x: square.x + square.width / 2, z: square.z + square.depth / 2 },
    [square],
  );
  /* The square's trees are the planting library's (Lane 28), drawn with
     the rest of the Row's planting; the furniture stays here. */
  const objects = useMemo(
    () =>
      square === null ? [] : squareObjects(square).filter((object) => object.kind !== 'park-tree'),
    [square],
  );
  const structure = useMemo<PlacedPart[]>(
    () => (centre === null ? [] : placeParts(groundParts(centre), new Matrix4())),
    [centre],
  );

  const [near, setNear] = useState(false);
  const since = useRef(0);
  useFrame((_state, delta) => {
    if (centre === null) return;
    since.current += delta;
    if (since.current < POLL_SECONDS) return;
    since.current = 0;
    const here = viewerRef.current;
    const close = Math.hypot(here.x - centre.x, here.z - centre.z) < DRAW_WITHIN;
    if (close !== near) setNear(close);
  });

  if (square === null || !near) return null;
  return (
    <group position={[0, SQUARE_SURFACE_Y, 0]}>
      <Scenery objects={objects} structure={structure} />
    </group>
  );
}
