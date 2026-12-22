/**
 * What stands around an interior: the building it is in, and the street.
 *
 * The founder, 14 December, of a shop drawn as a box in grey: *"that place
 * is another planet nothing around no feeling … there should never be
 * ending or place like that in game anymore"*. `docs/QUALITY-BAR.md` turns
 * it into a rule: every interior sits inside a building, every window looks
 * out on something, and every view ends in buildings, never in void.
 *
 * So an interior is told three things here: which storey it is on, which
 * building it is in (for the colour of its walls outside), and which side
 * its street is on. The scene builds the rest — the floors below, the
 * pavement, the road, the terrace next door and the block across the lane
 * — from these and from the district's own palette, so the outside of a
 * room and the street a player walks down are the same street.
 */

import { MARKET_ROW } from '../city/market-row.js';
import { HOME_SETTINGS } from '../homes/places.js';
import { LANDLORD_SETTINGS } from '../landlord/places.js';
import type { SettingView } from '../homes/windowViews.js';

export interface InteriorSetting {
  /** 0 is the ground floor. Flat 3B is on the third. */
  readonly storey: number;
  /** The landmark in `MARKET_ROW` whose building this is: its facade colour. */
  readonly landmark: string;
  /**
   * Which side of the plan the street door is on. The camera stands to the
   * south-east, so a street to the south is in front of the room and a
   * street to the north is behind it, seen through the windows.
   */
  readonly street: 'north' | 'south';
  /**
   * The place draws its own grounds and neighbours (the airport's airfield,
   * piers and landside), so no borrowed street or block is built round it.
   */
  readonly ownGrounds?: boolean;
  /**
   * A great hall (the mall, the station): too big to be looked into from
   * over its walls, so the camera follows behind him as it does on a street
   * and is kept inside the walls.
   */
  readonly hall?: boolean;
  /**
   * What the windows look out on (`homes/windowViews.ts`). The Market Row
   * terrace when absent; a home names the view its district has.
   */
  readonly view?: SettingView;
}

/** Every interior the world has, placed. Keyed by `InteriorDef.id`. */
export const INTERIOR_SETTINGS: Readonly<Record<string, InteriorSetting>> = {
  /*
   * Flat 3B looks out on the duplex lane, the founder's first view image,
   * routed to it by the coordinator on 15 December: the one home whose
   * view is not its district's (`homes/views.test.ts` names it).
   */
  'flat-3b': { storey: 3, landmark: 'number-14', street: 'north', view: 'duplex-row' },
  'number-14-ground': { storey: 0, landmark: 'number-14', street: 'north' },
  'number-14-third': { storey: 3, landmark: 'number-14', street: 'north' },
  'number-14-fifth': { storey: 5, landmark: 'number-14', street: 'north' },
  'green-crate': { storey: 0, landmark: 'green-crate', street: 'south' },
  'market-hall': { storey: 0, landmark: 'market-hall', street: 'south' },
  'the-mend': { storey: 0, landmark: 'the-mend', street: 'south' },
  'the-long-night': { storey: 0, landmark: 'the-long-night', street: 'south' },
  /* The Overnight faces south onto the north street, like the Mend. */
  'overnight-lobby': { storey: 0, landmark: 'the-overnight', street: 'south' },
  'overnight-floor-9': { storey: 9, landmark: 'the-overnight', street: 'south' },
  'overnight-room-904': { storey: 9, landmark: 'the-overnight', street: 'south' },
  'overnight-roof': { storey: 12, landmark: 'the-overnight', street: 'south' },
  /*
   * Riverside International: the airport draws its own grounds (the
   * airfield, the piers, the landside road and station, in
   * `apps/client/src/world/airport/`), so it borrows no street.
   */
  'riverside-intl': { storey: 0, landmark: 'market-hall', street: 'south', ownGrounds: true },
  /*
   * Glasswharf (Lane 11): the plaza and the showrooms at street level, the
   * food court on the podium's top floor. The Row has no podium, so the
   * market hall's colours stand in until the district has its own
   * buildings (Lane 2 and Lane 10), as for the airport.
   */
  'glasswharf-plaza': { storey: 0, landmark: 'market-hall', street: 'south' },
  forkyard: { storey: 2, landmark: 'market-hall', street: 'south' },
  /* The mall draws its own world: the atrium, the roof and the street beyond its doors. */
  galleria: {
    storey: 0,
    landmark: 'market-hall',
    street: 'south',
    ownGrounds: true,
    hall: true,
  },
  'galleria-level-1': {
    storey: 0,
    landmark: 'market-hall',
    street: 'south',
    ownGrounds: true,
    hall: true,
  },
  'galleria-level-2': {
    storey: 0,
    landmark: 'market-hall',
    street: 'south',
    ownGrounds: true,
    hall: true,
  },
  'riverside-central': {
    storey: 0,
    landmark: 'market-hall',
    street: 'south',
    ownGrounds: true,
    hall: true,
  },
  'keyturn-showroom': { storey: 0, landmark: 'market-hall', street: 'south' },
  'short-lease-showroom': { storey: 0, landmark: 'market-hall', street: 'south' },
  /*
   * The Deep End, the club in the old baths on Fairlight Square: the hall
   * is a closed room with only high arched windows, and it draws its own
   * walls and vault (`world/nightlife/deepEnd/`), so it borrows no street.
   * Its lot is a generated building (`DEEP_END_LOT`), so the square's own
   * pavilion lends the colours.
   */
  'the-deep-end': { storey: 0, landmark: 'the-long-night', street: 'south', ownGrounds: true },
  /* The showcase homes, Lane 26: `homes/places.ts`. */
  ...HOME_SETTINGS,
  ...LANDLORD_SETTINGS,
};

/** A room nobody has placed yet still stands on a street, never in void. */
const UNPLACED: InteriorSetting = { storey: 0, landmark: 'number-14', street: 'south' };

export function interiorSetting(interiorId: string): InteriorSetting {
  return INTERIOR_SETTINGS[interiorId] ?? UNPLACED;
}

/** Every building on the Row an interior can be in: its lots and the pavilion on the square. */
export function rowBuildings(): readonly {
  readonly id: string;
  readonly facade: string;
  readonly roof: string;
}[] {
  return [...MARKET_ROW.landmarks, MARKET_ROW.square.pavilion];
}

/** The facade and roof of the building an interior is in. */
export function settingColours(setting: InteriorSetting): {
  readonly facade: string;
  readonly roof: string;
} {
  const found = rowBuildings().find((entry) => entry.id === setting.landmark);
  return {
    facade: found?.facade ?? MARKET_ROW.palette.facades[0] ?? '#d9cdbc',
    roof: found?.roof ?? MARKET_ROW.palette.roofs[0] ?? '#6f5a49',
  };
}

/**
 * The sizes of the world outside a room, in metres.
 *
 * Read off the district generator's own street so a room's outside matches
 * the street a player walks down: a pavement either side of a two-lane road,
 * a kerb a hand high, storeys three metres apart.
 */
export const SURROUND = {
  storeyHeight: 3,
  /** The outside wall of the building, beyond the interior's own wall line. */
  shell: 0.3,
  /** A ground-floor shop stands a step up from the pavement. */
  step: 0.14,
  /** From the building's face to the kerb. */
  pavement: 3.4,
  road: 7.2,
  kerb: 0.14,
  /** The far pavement, before the buildings across the road. */
  farPavement: 3.2,
  /** The back lane behind a terrace: the gap the back windows look across. */
  lane: 5.5,
  /** How deep a neighbouring block is, and how wide one frontage runs. */
  blockDepth: 11,
  frontage: [6.5, 8, 9.5, 7, 10.5, 8.5] as const,
  /** Storeys of a neighbouring block, cycled along a row. */
  storeys: [4, 6, 5, 7, 4, 5] as const,
  /** How far along each row runs past the room, either way. */
  rowReach: 46,
  /** The ground plane: wide enough that its edge is always lost in haze. */
  groundSize: 320,
  /** The haze that hides it, ending inside the camera's far plane at 100 m. */
  haze: { near: 30, far: 92 },
  /** One window on a facade: across, up, and how far it stands proud. */
  pane: { width: 1.1, height: 1.4, sill: 0.95, spacing: 2.6, proud: 0.04 },
  /** Dashed centre line on the road. */
  dash: { length: 2.2, gap: 2.4, width: 0.14 },
  /** Street trees along the far pavement: spacing, trunk, crown. */
  tree: { spacing: 9, trunk: 2.2, crown: 1.5 },
} as const;
