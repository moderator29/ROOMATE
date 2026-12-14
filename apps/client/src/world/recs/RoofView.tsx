/** A roof park drawn whole (W-11): its built parts and its pool. */

import { useMemo } from 'react';
import type { RoofDeckDef } from '@roomate/content';
import { roofParts } from './make/roof.ts';
import { PartsView } from './kit/PartsView.tsx';
import { PoolView } from './PoolView.tsx';

interface RoofViewProps {
  readonly roof: RoofDeckDef;
  /** 0 by day, 1 after dark. */
  readonly night: number;
}

export function RoofView({ roof, night }: RoofViewProps): React.JSX.Element {
  const built = useMemo(() => roofParts(roof), [roof]);
  return (
    <group>
      <PartsView parts={built.parts} night={night} />
      {roof.pool === null ? null : <PoolView pool={roof.pool} night={night} />}
    </group>
  );
}
