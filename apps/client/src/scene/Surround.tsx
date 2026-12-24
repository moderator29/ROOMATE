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
import { DRAWN } from './drawOrder.ts';
import { Scenery } from './props/Prop.tsx';
import { placeParts } from './props/shapes.tsx';
import { surroundParts, type Outlook, type PlanBounds } from './surround.ts';
import { doorsOut, landingParts } from './outside/doorLanding.ts';
import { ViewHorizon } from './outside/ViewHorizon.tsx';

/** The town's lit windows, as `surround.ts` paints them. */
const TOWN_GLOW = '#ffd29a';

/**
 * Views that have a baked still for each light of the day
 * (`public/assets/backdrops/view-<view>-<phase>.webp`): our own lane,
 * photographed from the home's storey.
 */
const BAKED_VIEWS: ReadonlySet<string> = new Set(['duplex-row']);

/** From this storey up a window looks among the towers, and below it across a crossing to them. */
const HIGH_STOREY = 5;

/**
 * The picture on the horizon of this room, before its light: the home's own
 * lane, or our own city by how high the room is. A room not yet on the
 * interior kit has no ceiling, and its sky is still painted.
 */
export function horizonOf(interior: InteriorDef, setting: InteriorSetting): string | null {
  if (setting.ownGrounds === true) return null;
  if (setting.view !== undefined && BAKED_VIEWS.has(setting.view)) return setting.view;
  /* Above the roofs there is no wall of a neighbour to hide it, kit or not: the hotel's terrace. */
  if (setting.storey > HIGH_STOREY) return 'city-high';
  if (interior.style === undefined) return null;
  return setting.storey === HIGH_STOREY ? 'city-high' : 'city-low';
}

/** How close to a side wall an opening counts as a window in that wall, in metres. */
const WINDOW_AT_WALL = 0.4;

/** What this interior looks out on: a baked still if its view has one, and which sides have windows. */
function outlookOf(interior: InteriorDef, setting: InteriorSetting): Outlook {
  const bounds = planBounds(interior);
  const panes = interior.objects.filter((o) => o.kind === 'glazing' || o.kind === 'window');
  return {
    baked: setting.view !== undefined && BAKED_VIEWS.has(setting.view),
    windows: {
      west: panes.some((o) => o.x - bounds.minX < WINDOW_AT_WALL),
      east: panes.some((o) => bounds.maxX - o.x < WINDOW_AT_WALL),
    },
  };
}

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
        : placeParts(
            [
              ...surroundParts(planBounds(interior), setting, phase, outlookOf(interior, setting)),
              ...doorsOut(interior, planBounds(interior)).flatMap(landingParts),
            ],
            new Matrix4(),
          ),
    [interior, setting, phase],
  );
  if (setting.ownGrounds === true) return null;
  const horizon = horizonOf(interior, setting);
  return (
    <>
      <Scenery
        objects={NOTHING_OF_ITS_OWN}
        structure={structure}
        lightless={interior.shell !== undefined}
        drawn={DRAWN.outside}
      />
      <ViewHorizon
        sky={viewSky(setting.view, phase)}
        glow={windowViewFor(setting.view)?.glow ?? TOWN_GLOW}
        high={setting.storey >= VIEW_LIFE.highStorey}
        bounds={planBounds(interior)}
        baked={horizon === null ? undefined : `/assets/backdrops/view-${horizon}-${phase}.webp`}
      />
    </>
  );
}

/** Only the landings behind the front doors, for a home whose windows look out on something else. */
export function Landings({
  interior,
}: {
  readonly interior: InteriorDef;
}): React.JSX.Element | null {
  const structure = useMemo(
    () => placeParts(doorsOut(interior, planBounds(interior)).flatMap(landingParts), new Matrix4()),
    [interior],
  );
  if (structure.length === 0) return null;
  return (
    <Scenery
      objects={NOTHING_OF_ITS_OWN}
      structure={structure}
      lightless={interior.shell !== undefined}
      drawn={DRAWN.outside}
    />
  );
}
