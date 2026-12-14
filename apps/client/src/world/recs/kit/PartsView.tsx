/** Draws a list of parts as a few merged meshes, and turns their lights up as night falls. */

import { useEffect, useMemo } from 'react';
import { mergeParts } from './merge.ts';
import { makeMaterial } from './surfaces.ts';
import type { Part } from './parts.ts';

interface PartsViewProps {
  readonly parts: readonly Part[];
  /** 0 by day, 1 after dark: lit rooms, lamp heads and light cards follow it. */
  readonly night: number;
}

export function PartsView({ parts, night }: PartsViewProps): React.JSX.Element {
  const batches = useMemo(
    () => mergeParts(parts).map((batch) => ({ ...batch, made: makeMaterial(batch.surface) })),
    [parts],
  );
  const materials = useMemo(() => batches.map((batch) => batch.made), [batches]);

  useEffect(() => {
    for (const one of materials) one.setNight(night);
  }, [materials, night]);

  useEffect(
    () => () => {
      for (const batch of batches) batch.geometry.dispose();
      for (const one of materials) one.material.dispose();
    },
    [batches, materials],
  );

  return (
    <group>
      {batches.map((batch) => (
        <mesh
          key={batch.key}
          geometry={batch.geometry}
          material={batch.made.material}
          /* Glass and light cards after the solid world, so they sit on it. */
          renderOrder={batch.key.startsWith('glass') ? 2 : batch.key === 'card' ? 3 : 0}
        />
      ))}
    </group>
  );
}
