/**
 * A built structure on screen: one draw per material slot, in tiles, so the
 * car parks behind you and the trees past the runway are left out of it. It
 * never moves, so its shadows are kept between frames (`TileBatch.tsx`).
 */

import { useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { tileGeometry } from '../../../perf/tileGeometry.ts';
import { TileBatch } from '../../../render/TileBatch.tsx';
import { useReleased } from '../../landscape/useReleased.ts';
import type { StructureSlot } from './structure.ts';
import { structureMaterials } from './structureMaterials.ts';

/** A tile across, in metres: about a wing of the terminal. */
const TILE_M = 80;

export function StructureMeshes({
  parts,
  name,
  shadows = true,
}: {
  readonly parts: ReadonlyMap<StructureSlot, BufferGeometry>;
  readonly name: string;
  readonly shadows?: boolean;
}): React.JSX.Element {
  const slots = useMemo(
    () => [...parts].map(([slot, geometry]) => ({ slot, tiles: tileGeometry(geometry, TILE_M) })),
    [parts],
  );
  useReleased(slots, (gone) => {
    for (const { tiles } of gone) for (const tile of tiles) tile.dispose();
  });
  const materials = structureMaterials();
  return (
    <group name={name}>
      {slots.map(({ slot, tiles }) => {
        const material = materials.get(slot);
        return material === undefined ? null : (
          <TileBatch
            key={slot}
            tiles={tiles}
            material={material}
            castShadow={shadows && slot !== 'glass' && slot !== 'lit'}
            receiveShadow={shadows}
          />
        );
      })}
    </group>
  );
}
