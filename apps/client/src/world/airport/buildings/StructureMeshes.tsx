/** A built structure on screen: one mesh per material slot, or per stretch of it, disposed with it. It stands still. */

import { useEffect, useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { stillCaster } from '../../../render/stillCasters.ts';
import { inStretches } from './stretches.ts';
import type { StructureSlot } from './structure.ts';
import { structureMaterials } from './structureMaterials.ts';

const WHOLE: readonly number[] = [];

export function StructureMeshes({
  parts,
  name,
  shadows = 'throws',
  cuts = WHOLE,
}: {
  readonly parts: ReadonlyMap<StructureSlot, BufferGeometry>;
  readonly name: string;
  /**
   * The hall's sun shades the hall. What stands outside only takes a shadow,
   * and what is far off or lit from above has nothing to do with any.
   */
  readonly shadows?: 'throws' | 'takes' | 'none';
  /** Where along x it is cut, for one so long that he never sees all of it. */
  readonly cuts?: readonly number[];
}): React.JSX.Element {
  const pieces = useMemo(
    () =>
      [...parts].flatMap(([slot, geometry]) =>
        (cuts.length === 0 ? [geometry] : inStretches(geometry, cuts)).map((piece) => ({
          slot,
          piece,
        })),
      ),
    [parts, cuts],
  );
  useEffect(
    () => () => {
      for (const { piece } of pieces) piece.dispose();
    },
    [pieces],
  );
  const materials = structureMaterials();
  return (
    <group name={name}>
      {pieces.map(({ slot, piece }) => {
        const material = materials.get(slot);
        return material === undefined ? null : (
          <mesh
            key={piece.id}
            ref={stillCaster}
            geometry={piece}
            material={material}
            castShadow={shadows === 'throws' && slot !== 'glass' && slot !== 'lit'}
            receiveShadow={shadows !== 'none'}
          />
        );
      })}
    </group>
  );
}
