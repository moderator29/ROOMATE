/** A built structure on screen: one mesh for all that is a plain colour and one for each laid surface, or as many as it has stretches. It stands still. */

import { useEffect, useMemo } from 'react';
import type { BufferGeometry, Material } from 'three';
import { stillCaster } from '../../../render/stillCasters.ts';
import { inOneFinish, isPlain, type PlainSlot } from './oneFinish.ts';
import { inStretches } from './stretches.ts';
import type { StructureSlot } from './structure.ts';
import { plainMaterial, structureMaterials } from './structureMaterials.ts';

interface Built {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  readonly throws: boolean;
}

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
  /**
   * Where along x it is cut, for one so long that he never sees all of it.
   * What is laid with a surface is broad and light, and stays whole.
   */
  readonly cuts?: readonly number[];
}): React.JSX.Element {
  const pieces = useMemo(() => {
    /* A lamp and a pane throw no shade, so in the hall they are apart from what does. */
    const throwing: [PlainSlot, BufferGeometry][] = [];
    const clear: [PlainSlot, BufferGeometry][] = [];
    const whole: Built[] = [];
    for (const [slot, geometry] of parts) {
      const throws = shadows === 'throws' && slot !== 'glass' && slot !== 'lit';
      if (isPlain(slot)) (throws ? throwing : clear).push([slot, geometry]);
      else {
        const material = structureMaterials().get(slot);
        if (material !== undefined) whole.push({ geometry, material, throws });
      }
    }
    for (const [list, throws] of [
      [throwing, true],
      [clear, false],
    ] as const) {
      const geometry = inOneFinish(list);
      if (geometry !== null) whole.push({ geometry, material: plainMaterial(), throws });
    }
    return whole.flatMap((one) =>
      cuts.length === 0 || one.material !== plainMaterial()
        ? [one]
        : inStretches(one.geometry, cuts).map((geometry) => ({ ...one, geometry })),
    );
  }, [parts, cuts, shadows]);
  useEffect(
    () => () => {
      for (const { geometry } of pieces) geometry.dispose();
    },
    [pieces],
  );
  return (
    <group name={name}>
      {pieces.map(({ geometry, material, throws }) => (
        <mesh
          key={geometry.id}
          ref={stillCaster}
          geometry={geometry}
          material={material}
          castShadow={throws}
          receiveShadow={shadows !== 'none'}
        />
      ))}
    </group>
  );
}
