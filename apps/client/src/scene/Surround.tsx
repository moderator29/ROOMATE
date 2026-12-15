/**
 * The city around a room, drawn: see `surround.ts` for what and why.
 *
 * Built once per interior and merged by the same painter as the room's own
 * furniture, so the street outside a window costs a few draw calls and no
 * more, however many windows the block across the lane has.
 */

import { useMemo } from 'react';
import { Matrix4 } from 'three';
import { interiorSetting, viewPhase, windowViewFor, type InteriorDef } from '@roomate/content';
import { Scenery } from './props/Prop.tsx';
import { placeParts } from './props/shapes.tsx';
import { surroundParts, type PlanBounds } from './surround.ts';
import { ViewHorizon } from './outside/ViewHorizon.tsx';

/** The plan an interior covers: every room, whichever are being drawn. */
export function planBounds(interior: InteriorDef): PlanBounds {
  return {
    minX: Math.min(...interior.rooms.map((r) => r.x[0])),
    maxX: Math.max(...interior.rooms.map((r) => r.x[1])),
    minZ: Math.min(...interior.rooms.map((r) => r.z[0])),
    maxZ: Math.max(...interior.rooms.map((r) => r.z[1])),
  };
}

export function Surround({
  interior,
  hour,
}: {
  readonly interior: InteriorDef;
  /** The hour the view is lit for: its windows and lamps burn once it is dark. */
  readonly hour: number;
}): React.JSX.Element | null {
  const setting = interiorSetting(interior.id);
  const def = windowViewFor(interior.id);
  const phase = viewPhase(hour);
  const structure = useMemo(
    () =>
      setting.ownGrounds === true
        ? []
        : placeParts(
            surroundParts(planBounds(interior), setting, def === null ? null : { def, phase }),
            new Matrix4(),
          ),
    [interior, setting, def, phase],
  );
  if (setting.ownGrounds === true) return null;
  return (
    <>
      <Scenery objects={[]} structure={structure} />
      {def === null ? null : <ViewHorizon view={def} phase={phase} bounds={planBounds(interior)} />}
    </>
  );
}
