/**
 * The counters on the pavement. The keepers behind them are the crowd's own
 * rigged raccoons (`keeper-` people in the crowd snapshot); the two-box
 * stand-in that used to be drawn here as well is gone (16 December: a red
 * post with a grey blob on it at the market's coffee cart).
 *
 * What the art is matching, as CLAUDE.md §5 asks:
 * - **Apartment reference 04** for the material language: flat matte Lambert
 *   colour, chunky low-poly masses, visible slab thickness, no gloss. A
 *   stall built any other way would make the street read as a different game
 *   from the room.
 * - **Global reference 07 for density only**: what it teaches is that a
 *   street comes alive from variety of colour and silhouette along it, so
 *   every counter takes its awning colour from its own shop's facade and no
 *   two read the same from across the road.
 *
 * No mesh of its own: the counter, its awning and its signboard
 * are all shapes the district already draws, so these
 * go into the district's own batches and a new venue costs matrix entries
 * rather than draw calls.
 */

import { type DistrictLayout, type KitInstance } from '@roomate/world';
import { MARKET_STALL_BUILT } from '@roomate/content';
import { streetCounters } from './stands.ts';

/**
 * Heights in metres, measured against the raccoon's own 1.1 m.
 *
 * An awning well clear of its ears and a signboard above that on the
 * shopfront; the counter at the market's own worktop.
 */
const COUNTER_TOP = MARKET_STALL_BUILT.height;
const AWNING_AT = 2.34;
const SIGN_AT = 2.74;
/** The canopy hangs off the wall over the cart: its middle this far in from the entrance point, and its depth. */
const CANOPY_IN = 0.68;
const CANOPY_DEPTH = 0.84;

/**
 * Every pavement counter in the district, as kit instances.
 *
 * A pure function of the layout, so the street folds these into the
 * district's own batches rather than opening instanced meshes of its own: a
 * counter is a `stall`, an awning an `awning`, a keeper a `post` and a
 * `crown`, and all four are shapes the district is already drawing.
 */
export function venueCounterInstances(
  layout: DistrictLayout,
  /** Places whose counter is drawn elsewhere (the district kit's rebuilt shops). */
  drawnElsewhere?: ReadonlySet<string>,
): readonly KitInstance[] {
  const counters: KitInstance[] = [];
  const awnings: KitInstance[] = [];
  const signs: KitInstance[] = [];

  streetCounters(layout).forEach((counter, index) => {
    const { venue, x, z, facing, entrance, out, width, depth } = counter;
    if (drawnElsewhere?.has(venue.place) === true) return;
    const { outfit, trim } = venue.keeper.look;
    /*
     * The canopy takes the district's own awning palette rather than the
     * keeper's coat: a run of shopfronts has to read from across the road,
     * and painting every canopy in a dark outfit colour sent the whole row
     * to mud. The coat goes on the signboard instead, where it is small
     * and tells two shops apart up close.
     */
    const canopies = layout.def.palette.awnings;
    const canopy = canopies[index % canopies.length] ?? trim;

    /** A point this far out from the shop door, towards the road. */
    const at = (metres: number): { x: number; z: number } => ({
      x: entrance.x + out.x * metres,
      z: entrance.z + out.z * metres,
    });

    /*
     * The market already has furniture. The market lane draws real stall
     * tables across the front of the hall, and putting a second counter,
     * canopy and board on top of them stacked two shops in one place and
     * buried the keeper behind a tabletop. So at the market nothing is
     * added: the stall is theirs. Everywhere else the shopfront is drawn here.
     */
    const furnished = venue.kind !== 'market';

    if (furnished) {
      counters.push({
        part: 'stall',
        x,
        y: COUNTER_TOP / 2,
        z,
        rotationY: facing,
        tiltX: 0,
        sx: width,
        sy: COUNTER_TOP,
        sz: depth,
        colour: trim,
      });

      /* A shallow canopy off the wall, over the cart and whoever is served. */
      const canopyAt = at(-CANOPY_IN);
      awnings.push({
        part: 'awning',
        x: canopyAt.x,
        y: AWNING_AT,
        z: canopyAt.z,
        rotationY: facing,
        tiltX: -0.16,
        sx: width + 1.4,
        sy: 0.14,
        sz: CANOPY_DEPTH,
        colour: canopy,
      });

      /* The name board, flat on the shopfront above the canopy. */
      const boardAt = at(-1.05);
      signs.push({
        part: 'sign',
        x: boardAt.x,
        y: SIGN_AT,
        z: boardAt.z,
        rotationY: facing,
        tiltX: 0,
        sx: 2.6,
        sy: 0.46,
        sz: 0.14,
        colour: outfit,
      });
    }
  });

  return [...counters, ...awnings, ...signs];
}
