/**
 * The city around a room, drawn: see `surround.ts` for what and why.
 *
 * Built once per interior and merged by the same painter as the room's own
 * furniture, so the street outside a window costs a few draw calls and no
 * more, however many windows the block across the lane has.
 */

import { useMemo } from 'react';
import { Matrix4 } from 'three';
import {
  VIEW_LIFE,
  interiorSetting,
  viewPhase,
  viewSky,
  windowViewFor,
  type InteriorDef,
  type InteriorObjectDef,
  type InteriorSetting,
} from '@roomate/content';
import { Scenery } from './props/Prop.tsx';
import { placeParts } from './props/shapes.tsx';
import { surroundParts, type PlanBounds } from './surround.ts';
import { ViewHorizon } from './outside/ViewHorizon.tsx';

/** The town's lit windows, as `surround.ts` paints them. */
const TOWN_GLOW = '#ffd29a';

/** One empty list for good: a new one each time rebuilt everything outside the window. */
const NOTHING_OF_ITS_OWN: readonly InteriorObjectDef[] = [];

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
  override,
}: {
  readonly interior: InteriorDef;
  /** The hour the view is lit for: its windows and lamps burn once it is dark. */
  readonly hour: number;
  /** Dev stills: another view or storey than the interior's own. */
  readonly override?: Partial<Pick<InteriorSetting, 'view' | 'storey'>> | undefined;
}): React.JSX.Element | null {
  const own = interiorSetting(interior.id);
  const setting = useMemo<InteriorSetting>(() => ({ ...own, ...override }), [own, override]);
  const phase = viewPhase(hour);
  const structure = useMemo(
    () =>
      setting.ownGrounds === true
        ? []
        : placeParts(surroundParts(planBounds(interior), setting, phase), new Matrix4()),
    [interior, setting, phase],
  );
  if (setting.ownGrounds === true) return null;
  return (
    <>
      <Scenery objects={NOTHING_OF_ITS_OWN} structure={structure} />
      <ViewHorizon
        sky={viewSky(setting.view, phase)}
        glow={windowViewFor(setting.view)?.glow ?? TOWN_GLOW}
        high={setting.storey >= VIEW_LIFE.highStorey}
        bounds={planBounds(interior)}
      />
    </>
  );
}
