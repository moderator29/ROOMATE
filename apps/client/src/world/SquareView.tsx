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
import {
  PALETTE,
  PROPS,
  SQUARE_GROUND,
  SQUARE_PAVING,
  SQUARE_SURFACE_Y,
  squareObjects,
} from '@roomate/content';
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
/**
 * Nearer than this the lamps, tables and chalkboard are their own models.
 * Past it they are the built parts, merged with everything else: from
 * outside Number 14, 74 metres off, the seven models were 13 draw calls and
 * 24,000 triangles for things under 40 pixels tall.
 */
const MODELS_WITHIN = 46;
/**
 * Past this what stands lower than `LOW_M` is not drawn at all: the flower
 * beds are nine thousand triangles, and from Number 14 a dozen pixels tall
 * behind the parked cars.
 */
const LOW_WITHIN = 60;
const LOW_M = 0.75;

/** How much of the square is drawn for a viewer this far from its centre, metres. */
export function squareDetail(metres: number): 'none' | 'far' | 'plain' | 'full' {
  if (metres >= DRAW_WITHIN) return 'none';
  if (metres >= LOW_WITHIN) return 'far';
  return metres < MODELS_WITHIN ? 'full' : 'plain';
}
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
  /*
   * The paving's pattern (15 December, "the plaza paving is flat grey"):
   * granite sett edging both sides of each path, banded across them every
   * few metres, and two rings of setts round the fountain's apron. Dark
   * stone, flush with the slabs, so the square reads as laid paving.
   */
  const sett = PROPS.charcoal;
  const band = SQUARE_PAVING.edge;
  for (const path of SQUARE_GROUND.paths) {
    const alongZ = path.depth > path.width;
    const length = alongZ ? path.depth : path.width;
    const across = alongZ ? path.width : path.depth;
    for (const side of [-1, 1]) {
      const off = side * (across / 2 + band / 2);
      parts.push(
        decal(
          sett,
          [centre.x + path.x + (alongZ ? off : 0), 0.016, centre.z + path.z + (alongZ ? 0 : off)],
          alongZ ? [band, length] : [length, band],
          { surface: 'floor' },
        ),
      );
    }
    for (let at = -length / 2 + SQUARE_PAVING.every; at < length / 2; at += SQUARE_PAVING.every) {
      parts.push(
        decal(
          sett,
          [centre.x + path.x + (alongZ ? 0 : at), 0.016, centre.z + path.z + (alongZ ? at : 0)],
          alongZ ? [across, band * 0.6] : [band * 0.6, across],
          { surface: 'floor' },
        ),
      );
    }
  }
  for (const radius of SQUARE_PAVING.rings) {
    const r = SQUARE_GROUND.apron.radius * radius;
    const steps = Math.ceil((Math.PI * 2 * r) / (band * 0.9));
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      parts.push(
        decal(
          sett,
          [
            centre.x + SQUARE_GROUND.apron.x + Math.cos(a) * r,
            0.017,
            centre.z + SQUARE_GROUND.apron.z + Math.sin(a) * r,
          ],
          [band * 0.8, band * 0.8],
          { surface: 'floor' },
        ),
      );
    }
  }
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
  const tall = useMemo(() => objects.filter((object) => object.height >= LOW_M), [objects]);
  const structure = useMemo<PlacedPart[]>(
    () => (centre === null ? [] : placeParts(groundParts(centre), new Matrix4())),
    [centre],
  );

  const [detail, setDetail] = useState<ReturnType<typeof squareDetail>>('none');
  const since = useRef(0);
  useFrame((_state, delta) => {
    if (centre === null) return;
    since.current += delta;
    if (since.current < POLL_SECONDS) return;
    since.current = 0;
    const here = viewerRef.current;
    const next = squareDetail(Math.hypot(here.x - centre.x, here.z - centre.z));
    if (next !== detail) setDetail(next);
  });

  if (square === null || detail === 'none') return null;
  return (
    <group position={[0, SQUARE_SURFACE_Y, 0]}>
      <Scenery
        objects={detail === 'far' ? tall : objects}
        structure={structure}
        still
        plain={detail !== 'full'}
      />
    </group>
  );
}
