/**
 * The seed world: the places that exist, and where they are.
 *
 * `world → country → city → district → block → building → floor → unit →
 * room`, as `docs/world/SCHEMA.md` sets out. Ids are plain strings here and
 * are validated on the way into the world graph: `packages/content` cannot
 * import `@roomate/world` without making a cycle, so the shapes are declared
 * locally and checked structurally where they meet.
 *
 * Everything is invented and country-neutral. No real country, city,
 * currency, landmark or brand appears here or ever may: countries arrive
 * later as packs, and the engine never learns which one it is holding.
 */

import { FLAT_3B } from '../apartment/flat-3b.js';
import {
  RIVERSIDE_BOUNDS,
  RIVERSIDE_DISTRICTS,
  districtPlot,
  type DistrictPlot,
} from './riverside-layout.js';
import { GREEN_PLAN } from '../districts/kit/theGreen.js';
import { HOME_FLAG, LOFT_3B } from '../homes/loft-3b.js';
import { MERIDIAN_SQUARE, QUAY_PLAN, QUAY_WALK } from '../districts/kit/towerQuay.js';
import { HOME_PLACES } from '../homes/places.js';
import { LANDLORD_PLACES } from '../landlord/places.js';

export interface SeedArrival {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z: the same angle `MoverState.facing` carries. */
  readonly facing: number;
}

export interface SeedPlace {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. Never "coming soon". */
  readonly line: string;
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
  readonly size: { readonly width: number; readonly depth: number };
  /**
   * Where a raccoon arriving here stands, in this place's **own** metres:
   * relative to `position`, never in its parent's. Travel adds the
   * position on. Eight blocks once wrote it in district metres, so every
   * journey to them landed at twice the lot's distance from the centre —
   * inside a building, or out past the edge of the Row.
   */
  readonly arrival: SeedArrival;
  readonly status: 'open' | 'closed' | 'listed';
  readonly venue?: { readonly kind: string; readonly ref: string };
  readonly districtRef?: string;
}

/** Facing the four ways, in the angle the simulation uses. */
const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
const SOUTH = 0;

/** Where the player's building and the market hall stand, in district metres. */
export const MARKET_ROW_ANCHORS = {
  home: { x: -40, z: 20 },
  market: { x: 36, z: -16 },
} as const;

export const SEED_COUNTRY = 'mainland';
export const SEED_CITY = `${SEED_COUNTRY}/riverside`;
export const SEED_DISTRICT = `${SEED_CITY}/market-row`;
export const HOME_BLOCK = `${SEED_DISTRICT}/block-a`;
export const HOME_BUILDING = `${HOME_BLOCK}/number-14`;
export const GROUND_FLOOR = `${HOME_BUILDING}/f0`;
export const HOME_FLOOR = `${HOME_BUILDING}/f3`;
export const TOP_FLOOR = `${HOME_BUILDING}/f5`;
export const HOME_UNIT = `${HOME_FLOOR}/flat-3b`;
/** The rebuilt home's address: the same landing. Its last part is the id every link uses. */
export const LOFT_UNIT = `${HOME_FLOOR}/${LOFT_3B.id}`;
/** The neighbours. Drawn, addressed, and shut — each with a reason given. */
export const NEIGHBOUR_3A = `${HOME_FLOOR}/flat-3a`;
export const NEIGHBOUR_3C = `${HOME_FLOOR}/flat-3c`;
export const NEIGHBOUR_5C = `${TOP_FLOOR}/flat-5c`;
export const MARKET_BLOCK = `${SEED_DISTRICT}/block-b`;
export const MARKET_BUILDING = `${MARKET_BLOCK}/market-hall`;

/**
 * The rest of the retail street.
 *
 * Five more places that sell things, each on its own block, because a
 * district where only one building trades is a district with one reason to
 * leave the flat. They are `building`s rather than `unit`s inside a floor:
 * every one is single-storey trading space, so the building *is* the shop,
 * and inventing an intermediate floor for a kiosk would be a level of
 * address nobody would ever name. Recorded in `docs/DECISIONS.md`.
 *
 * Only the grocer has an interior built. The rest are traded at from the
 * pavement, at a counter facing the street, which is what a stall is.
 */
export const CORNER_SHOP_BLOCK = `${SEED_DISTRICT}/block-c`;
export const CORNER_SHOP = `${CORNER_SHOP_BLOCK}/late-shelf`;
export const GROCER_BLOCK = `${SEED_DISTRICT}/block-d`;
export const GROCER = `${GROCER_BLOCK}/green-crate`;
export const CLOTHING_BLOCK = `${SEED_DISTRICT}/block-e`;
export const CLOTHING_STALL = `${CLOTHING_BLOCK}/second-thread`;
export const HARDWARE_BLOCK = `${SEED_DISTRICT}/block-f`;
export const HARDWARE_STALL = `${HARDWARE_BLOCK}/nail-and-bucket`;
export const SHOWROOM_BLOCK = `${SEED_DISTRICT}/block-g`;
export const SHOWROOM = `${SHOWROOM_BLOCK}/long-room`;
/**
 * The forecourt.
 *
 * One dealer for the whole catalogue, bicycles and lorries together, agreed
 * in `docs/VEHICLE-CONTRACT.md` §8: a second door would open onto a district
 * with one built block, and a door that opens onto nothing is the thing the
 * founder has forbidden twice.
 */
export const DEALER_BLOCK = `${SEED_DISTRICT}/block-h`;
export const DEALER = `${DEALER_BLOCK}/short-lease`;

/**
 * The Mend: the hospital on the Row.
 *
 * Its own block in the address scheme, the way every shop on the Row has
 * one, and a building on it with a door and an inside.
 *
 * It stands on the street behind Number 14, on the north block, facing
 * south. Two reasons, both measured rather than guessed. Every lot on the
 * Row's own kerb is a shopfront under thirteen metres, and a hospital that
 * claimed one either came out the width of a kiosk or swallowed a shop; the
 * north block's front row has a lot that widens to sixteen without touching
 * a landmark. And it faces south, which is the side the fixed south-east
 * camera sees, so its front — the heart, the canopy, the doors — is the
 * face a player looks at on the walk there. The illness chapter's
 * `THE_MEND_PLACE` hook names this place.
 */
/**
 * Riverside International, at the edge of the home city.
 *
 * Its own district, because an airport is a place you are driven to rather
 * than a door on a street: the cab ride is the way in (`docs/design/AIRPORT.md`
 * §7, steps 12 to 14). One block, one building, and the building is the
 * terminal, with an inside drawn from `packages/content/src/flight/terminal.ts`.
 */
export const AIRPORT_DISTRICT = `${SEED_CITY}/airport-edge`;
export const AIRPORT_BLOCK = `${AIRPORT_DISTRICT}/terminal-block`;
export const AIRPORT = `${AIRPORT_BLOCK}/riverside-international`;

export const HOSPITAL_BLOCK = `${SEED_DISTRICT}/block-i`;
export const HOSPITAL = `${HOSPITAL_BLOCK}/the-mend`;
/** Where the Mend wants to stand, in district metres: the generator takes the nearest lot. */
export const HOSPITAL_ANCHOR = { x: -36, z: -40 } as const;
/**
 * The lot it actually stands on, measured from the generated layout the way
 * `SHOP_LOTS` is, so the map draws the block where the building is.
 */
export const HOSPITAL_LOT = { x: -36.2, z: -40.5, width: 16, depth: 10.3 } as const;

/**
 * The Overnight: the city hotel, on the same north street as the Mend.
 *
 * `docs/design/LEISURE.md` §3 and `docs/design/HOTELS.md` §4. HOTELS.md puts
 * it in Tower Quay, which nobody can walk yet, so it stands on the Row's
 * north street until that district is built and then moves with its data.
 * It faces south for the reason the Mend does: the fixed south-east camera
 * sees that face, so the canopy, the doors and the doorman are what a
 * player walks towards. A tower, twelve storeys, on a lot widened to
 * eighteen metres so it reads as a hotel and not a shophouse.
 *
 * Inside, three floors are built: the lobby on the ground, the guest floor
 * on the ninth with room 904 off it, and the roof with its pool. The lift
 * plate in `leisure/overnight.ts` names every other floor and says why it is
 * shut.
 */
export const OVERNIGHT_BLOCK = `${SEED_DISTRICT}/block-j`;
export const OVERNIGHT = `${OVERNIGHT_BLOCK}/the-overnight`;
export const OVERNIGHT_LOBBY = `${OVERNIGHT}/f0`;
export const OVERNIGHT_FLOOR_9 = `${OVERNIGHT}/f9`;
export const OVERNIGHT_ROOM_904 = `${OVERNIGHT_FLOOR_9}/room-904`;
export const OVERNIGHT_ROOF = `${OVERNIGHT}/roof`;
/** Where the Overnight wants to stand: the generator takes the nearest lot. */
export const OVERNIGHT_ANCHOR = { x: 18.5, z: -40 } as const;
/** The lot it stands on once widened, measured from the generated layout. */
export const OVERNIGHT_LOT = { x: 18.7, z: -40.5, width: 18, depth: 10.3 } as const;

/**
 * Fairlight Square, and the venue standing on it.
 *
 * The square is a `block` in the address scheme and the venue a `building`
 * on it, which is exactly what they are: the district engine gives the
 * square a whole block of the grid and leaves it unbuilt, and one pavilion
 * stands in it. Directive 2 §12 asks for parks and for indoor
 * entertainment; `DistrictKind` has carried `recreation` and
 * `entertainment` with no instance in the world since the engine was
 * written, and this is both of them in one place a player can walk to.
 */
export const SQUARE_BLOCK = `${SEED_DISTRICT}/fairlight-square`;
export const SOCIAL_VENUE = `${SQUARE_BLOCK}/the-long-night`;
/**
 * The Deep End, the club in the old baths, facing the square from its north
 * side (`docs/DECISIONS.md`, 15 December: reachable in normal play through a
 * Fairlight Square door). Its room is `DEEP_END_INTERIOR`.
 */
export const DEEP_END_PLACE = `${SQUARE_BLOCK}/the-deep-end`;
/**
 * The generated building the Deep End is in: the one-storey hall on the lot
 * across the square's north street, its door facing the square.
 *
 * A lot, not a landmark, because the district's data is held under four
 * kilobytes (`packages/world`'s district test) and a twelfth landmark
 * costs a quarter of a kilobyte the budget does not have. The generator
 * already puts a hall here; the club claims it by its building id, and
 * `apps/client/src/world/marketRow.test.ts` fails if the seed ever moves it.
 */
export const DEEP_END_LOT = 'b-block-0-0-s0-l2';

/**
 * Which block the square claims, in district metres: the generator takes
 * the one nearest this point.
 *
 * West of the home block, along the Row's own axis. The camera's bearing is
 * fixed at 45 degrees, which means it sits to the south-east and looks
 * north-west: what is on screen is what lies at lower x and lower z than
 * the player. A square to the *south* of Number 14 would therefore sit
 * behind the camera the whole way there and never be seen. Walking west
 * along the parade, it is ahead and in frame from the moment the player
 * leaves the shops.
 */
export const SQUARE_ANCHOR = { x: -93, z: 0 } as const;

/** Where each shop stands on the street, in district metres. */
/**
 * Where each shop stands on the street, in district metres.
 *
 * Laid along one stretch on purpose. Scattered across the district, the
 * shops were each a separate expedition and the street outside the front
 * door read as housing; in a parade — the clothes stall, the corner shop,
 * Number 14, the hardware stall and the market hall along one kerb, the
 * grocer and the showroom across the road — the Row reads as a shopping
 * street the moment the player steps outside, which is what reference 07
 * teaches about density: variety of silhouette along one run.
 */
export const SHOP_ANCHORS = {
  clothingStall: { x: -44, z: 14 },
  cornerShop: { x: -26, z: 14 },
  hardwareStall: { x: -2, z: 14 },
  grocer: { x: -4, z: 18 },
  showroom: { x: 24, z: 32 },
  dealer: { x: 24, z: 14 },
} as const;

/**
 * The lot each shop actually stands on, in district metres.
 *
 * `SHOP_ANCHORS` above is a wish: it tells the street generator roughly where
 * along the Row a shop belongs, and the generator then lays the parade out
 * and snaps each shopfront to a real lot. Those two are not the same number,
 * and declaring a block as a 44 by 34 slab at its anchor — which is what the
 * home block is — made five of them overlap each other on the map, with the
 * plan drawing shops through each other.
 *
 * So a shop block is its own shopfront's footprint and nothing more: these
 * five rectangles are measured from the generated layout, and
 * `packages/world/src/shopLots.test.ts` fails if the generator ever moves a
 * shopfront out of the lot declared for it, or if two lots touch.
 */
export const SHOP_LOTS = {
  cornerShop: { x: -32.1, z: 11.5, width: 8.1, depth: 10.3 },
  grocer: { x: -14.5, z: 0, width: 11.3, depth: 10.3 },
  clothingStall: { x: -41.2, z: 11.5, width: 8.8, depth: 10.3 },
  hardwareStall: { x: 14.5, z: 0, width: 11.3, depth: 10.3 },
  showroom: { x: 43, z: -11.5, width: 19.3, depth: 10.3 },
  dealer: { x: 47.5, z: 0, width: 11.3, depth: 10.3 },
} as const;

/**
 * The lots Number 14 and the market hall actually stand on, in district
 * metres, measured from the generated layout the way `SHOP_LOTS` is.
 *
 * `MARKET_ROW_ANCHORS` is where the generator is asked to put them; the
 * generator snaps each to the nearest lot wide enough. Their blocks used to
 * be declared as 44 by 34 slabs at the anchors, which put the market hall on
 * the map 35 m from its door, across the street. The destination registry's
 * test (`packages/world/src/navigation.test.ts`) fails if a door and its
 * place drift apart again.
 */
export const HOME_LOT = { x: -18.3, z: 11.5, width: 17.9, depth: 10.3 } as const;

/**
 * Where a raccoon first stands on Market Row, however he came: on the
 * pavement outside Number 14, a few steps along from its door so the
 * crossing's posts are behind the lens and not in it, looking west along the shops to Fairlight
 * Square. It looked north until 22 December, straight at the wall, and half
 * the first picture of the district was bare road.
 */
export const ROW_ARRIVAL = { x: HOME_LOT.x - 3, z: HOME_LOT.z + 6.5, facing: WEST } as const;
export const MARKET_LOT = { x: 41, z: 11.5, width: 23.3, depth: 10.3 } as const;

/**
 * The rest of the city, and the next city.
 *
 * These are `listed`: drawn on the map, named, with a line that says what
 * they are and when they open, and never offered as somewhere to go. That is
 * the mechanism `docs/world/WORLD-DIRECTIVE.md` §1 names for a world bigger
 * than the part that is built — and the one thing that is not allowed is a
 * grey tile with nothing behind it, or the words the style guide bans.
 */
/**
 * Glasswharf: the plaza complex, its food court and the motor row.
 *
 * `docs/design/PLAZA-COMPLEX.md`. A district of its own until Lane 10's
 * Tower Quay streets are drawn around it; the plaza, Forkyard and the two
 * showrooms are places with insides, reached by a journey from the map the
 * way the airport is, and the plaza's lift runs up to Forkyard.
 */
export const GLASSWHARF_DISTRICT = `${SEED_CITY}/glasswharf`;
export const GLASSWHARF_BLOCK = `${GLASSWHARF_DISTRICT}/plaza-block`;
export const GLASSWHARF = `${GLASSWHARF_BLOCK}/glasswharf-plaza`;
export const FORKYARD_PLACE = `${GLASSWHARF_BLOCK}/forkyard`;
export const MOTOR_ROW_BLOCK = `${GLASSWHARF_DISTRICT}/motor-row`;
export const KEYTURN_PLACE = `${MOTOR_ROW_BLOCK}/keyturn-motors`;
export const SHORT_LEASE_SHOWROOM_PLACE = `${MOTOR_ROW_BLOCK}/short-lease-glasswharf`;

export const LAMPSIDE = `${SEED_CITY}/lampside`;
export const THE_GREEN = `${SEED_CITY}/the-green`;
export const SECOND_CITY = `${SEED_COUNTRY}/saltmere`;

/**
 * Every district of Riverside that is laid out and not yet built, straight
 * from the layout (`city/riverside-layout.ts`), so the map and the city
 * cannot disagree about where a district is or how big.
 */
function listedDistrict(plot: DistrictPlot): SeedPlace {
  return {
    id: `${SEED_CITY}/${plot.id}`,
    name: plot.name,
    line: plot.line,
    position: { x: plot.centre.x, y: 0, z: plot.centre.z },
    size: { width: plot.size.width, depth: plot.size.depth },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'listed',
  };
}

const LISTED_DISTRICTS: readonly SeedPlace[] = RIVERSIDE_DISTRICTS.filter(
  (plot) => plot.status === 'listed',
).map(listedDistrict);

/**
 * Tower Quay, built from the district kit (`districts/kit/towerQuay.ts`). While
 * its plot is `listed` it is one listed district like the others above; the
 * plot turning `open` opens the district, its square and its quay walk. A
 * journey there puts a raccoon down on Quay Street, looking at the towers.
 */
const TOWER_QUAY_PLOT = districtPlot('tower-quay');
const SQUARE = QUAY_PLAN.plaza;
const BUILT_DISTRICTS: readonly SeedPlace[] =
  TOWER_QUAY_PLOT?.status !== 'open'
    ? []
    : [
        { ...listedDistrict(TOWER_QUAY_PLOT), arrival: QUAY_PLAN.arrival, status: 'open' },
        {
          id: MERIDIAN_SQUARE,
          name: 'Meridian Square',
          line: 'Granite, a clock that is never wrong, and coffee.',
          position: {
            x: (SQUARE.minX + SQUARE.maxX) / 2,
            y: 0,
            z: (SQUARE.minZ + SQUARE.maxZ) / 2,
          },
          size: { width: SQUARE.maxX - SQUARE.minX, depth: SQUARE.maxZ - SQUARE.minZ },
          /* By the tables, looking at the clock. */
          arrival: { x: 10, z: 14, facing: -Math.PI * 0.75 },
          status: 'open',
        },
        {
          id: QUAY_WALK,
          name: 'The Quay Walk',
          line: 'Benches, a railing, the river and the far bank.',
          position: { x: 8, y: 0, z: (QUAY_PLAN.quay.fromZ + QUAY_PLAN.quay.edgeZ) / 2 },
          size: { width: 300, depth: QUAY_PLAN.quay.fromZ - QUAY_PLAN.quay.edgeZ },
          /* At the viewer, looking over the water. */
          arrival: { x: 0, z: -3, facing: Math.PI },
          status: 'open',
        },
      ];

/** The Green: open, the park and the lake (`districts/kit/theGreen.ts`). */
const GREEN_PLOT = districtPlot('the-green');
const OPEN_GREEN: readonly SeedPlace[] =
  GREEN_PLOT === undefined
    ? []
    : [{ ...listedDistrict(GREEN_PLOT), arrival: GREEN_PLAN.arrival, status: 'open' }];

/** Market Row's own plot: its size on the map is the layout's. */
const MARKET_ROW_PLOT = districtPlot('market-row');
/** Airport Edge's plot, for Lane 1's terminal district. */
const AIRPORT_PLOT = districtPlot('airport-edge');

const FLOOR_HEIGHT = 3.1;

/** The flat's own rooms, straight off the apartment the game already walks in. */
const FLAT_ROOMS: readonly SeedPlace[] = FLAT_3B.rooms.map((room) => ({
  id: `${HOME_UNIT}/${room.id}`,
  name: room.name,
  line: 'Part of the flat.',
  position: {
    x: (room.x[0] + room.x[1]) / 2,
    y: 0,
    z: (room.z[0] + room.z[1]) / 2,
  },
  size: { width: room.x[1] - room.x[0], depth: room.z[1] - room.z[0] },
  arrival: { x: 0, z: 0, facing: SOUTH },
  status: 'open' as const,
}));

/**
 * The rebuilt home's row in the world, ready for the day `HOME_FLAG` is
 * turned: the map and any link look it up by `LOFT_UNIT`.
 */
export const LOFT_PLACE: SeedPlace = {
  id: LOFT_UNIT,
  name: LOFT_3B.name,
  line: 'Home. Five raccoons, one fire, too many books.',
  position: { x: -LOFT_3B.width / 2, y: 0, z: -LOFT_3B.depth / 2 },
  size: { width: LOFT_3B.width, depth: LOFT_3B.depth },
  /* Just inside the front door, looking into the hall. */
  arrival: { x: 1, z: 10.4, facing: EAST },
  status: 'open',
  venue: { kind: 'home', ref: LOFT_3B.id },
};

/**
 * Every place a player can address today. The flat slots in as a unit on the
 * third floor of a building on a block of a district, without a line of the
 * apartment data changing.
 */
export const SEED_PLACES: readonly SeedPlace[] = [
  {
    id: SEED_COUNTRY,
    name: 'The Mainland',
    line: 'One coast, many cities, and rent everywhere.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 0, depth: 0 },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'open',
  },
  {
    id: SEED_CITY,
    name: 'Riverside',
    line: 'Where the raccoons live, work and argue.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: RIVERSIDE_BOUNDS.width, depth: RIVERSIDE_BOUNDS.depth },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'open',
  },
  {
    id: SEED_DISTRICT,
    name: 'Market Row',
    line: 'Shops below, flats above, stalls at the end.',
    position: { x: MARKET_ROW_PLOT?.centre.x ?? 0, y: 0, z: MARKET_ROW_PLOT?.centre.z ?? 0 },
    size: { width: MARKET_ROW_PLOT?.size.width ?? 236, depth: MARKET_ROW_PLOT?.size.depth ?? 150 },
    /* Outside Number 14's street door: the district is arrived at home. */
    arrival: ROW_ARRIVAL,
    status: 'open',
    districtRef: 'market-row',
  },
  {
    id: HOME_BLOCK,
    name: 'The north block',
    line: 'Four streets round a courtyard nobody sweeps.',
    position: { x: HOME_LOT.x, y: 0, z: HOME_LOT.z },
    size: { width: HOME_LOT.width, depth: HOME_LOT.depth },
    arrival: {
      x: ROW_ARRIVAL.x - HOME_LOT.x,
      z: ROW_ARRIVAL.z - HOME_LOT.z,
      facing: ROW_ARRIVAL.facing,
    },
    status: 'open',
  },
  {
    id: HOME_BUILDING,
    name: 'Number 14',
    /*
     * The lift used to be broken in this line, back when there was no lift.
     * It runs now — between the three landings that are built — so the line
     * says what is true instead. Recorded in docs/DECISIONS.md.
     */
    line: 'Six floors, one slow lift, one loud stair.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 16, depth: 12 },
    arrival: { x: 0, z: 8, facing: NORTH },
    status: 'open',
  },
  /*
   * The floors. Three of the six are built, and only those three are
   * declared: a floor on the map with nothing on it would be the empty
   * destination marker the world directive §14 forbids. The lift and the
   * stair offer the floors that exist, the way a real lift skips a floor it
   * does not serve.
   *
   * `arrival` here is in the landing's own metres — the middle of the
   * landing, clear of the flight and the lift — and it is only the
   * fallback. A raccoon crossing a portal comes out at the mouth of the
   * portal it used, which `arriveThrough` works out from the data.
   */
  {
    id: GROUND_FLOOR,
    name: 'Ground floor',
    line: 'The street door, the post, and a draught.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 16, depth: 6 },
    arrival: { x: 9, z: 3, facing: SOUTH },
    status: 'open',
  },
  {
    id: HOME_FLOOR,
    name: 'Third floor',
    line: 'Two doors, a landing, somebody else’s post.',
    position: { x: 0, y: FLOOR_HEIGHT * 3, z: 0 },
    size: { width: 16, depth: 6 },
    arrival: { x: 9, z: 3, facing: SOUTH },
    status: 'open',
  },
  {
    id: TOP_FLOOR,
    name: 'Fifth floor',
    line: 'The washing hangs here. So does the light.',
    position: { x: 0, y: FLOOR_HEIGHT * 5, z: 0 },
    size: { width: 16, depth: 6 },
    arrival: { x: 9, z: 3, facing: SOUTH },
    status: 'open',
  },
  {
    id: HOME_UNIT,
    name: FLAT_3B.name,
    line: 'Home. Four raccoons, one kitchen, rent every week.',
    position: { x: -FLAT_3B.width / 2, y: 0, z: -FLAT_3B.depth / 2 },
    size: { width: FLAT_3B.width, depth: FLAT_3B.depth },
    /* Just inside the front door, looking into the hall. */
    arrival: { x: 1, z: 2.7, facing: EAST },
    status: 'open',
    venue: { kind: 'home', ref: FLAT_3B.id },
  },
  ...FLAT_ROOMS,
  /* Behind the flag: no map, search or taxi can offer the loft until it is whole. */
  ...(HOME_FLAG.live !== 'flat' ? [LOFT_PLACE] : []),
  /*
   * The neighbours. Their doors are real, drawn on the landing, and shut.
   * `closed` is the status that lets them exist honestly: the map draws them
   * as part of the building and never offers them as somewhere to go, and
   * standing at one tells the player why it will not open.
   */
  {
    id: NEIGHBOUR_3A,
    name: 'Flat 3A',
    line: 'Somebody lives here. You have never seen them.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 11, depth: 9 },
    arrival: { x: 1, z: 2, facing: EAST },
    status: 'closed',
  },
  {
    id: NEIGHBOUR_3C,
    name: 'Flat 3C',
    line: 'Works nights. Knows exactly who came in late.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 9, depth: 9 },
    arrival: { x: 1, z: 2, facing: EAST },
    status: 'closed',
  },
  {
    id: NEIGHBOUR_5C,
    name: 'Flat 5C',
    line: 'The one with the dog that answers the bell.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 11, depth: 9 },
    arrival: { x: 1, z: 2, facing: EAST },
    status: 'closed',
  },
  {
    id: MARKET_BLOCK,
    name: 'The market block',
    line: 'Stalls, crates and the smell of yesterday.',
    position: { x: MARKET_LOT.x, y: 0, z: MARKET_LOT.z },
    size: { width: MARKET_LOT.width, depth: MARKET_LOT.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: MARKET_BUILDING,
    name: 'Market hall',
    line: 'Cheapest food in the city. Bring your own bag.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 24, depth: 14 },
    /* Just inside the street door, looking up the hall (`marketHall.ts`). */
    arrival: { x: 12, z: 12.2, facing: NORTH },
    status: 'open',
    venue: { kind: 'market', ref: 'market-row-market' },
  },
  /*
   * The two districts of Riverside that are surveyed and not yet built, and
   * the next city along the coast. Every one of them says what it is and
   * when it opens, in its own line, because that is the only honest way a
   * world larger than the built part can appear on a map at all. They are
   * `listed`, so the map draws them dimmed and travel never offers them.
   */
  ...LISTED_DISTRICTS,
  ...BUILT_DISTRICTS,
  ...OPEN_GREEN,
  {
    id: GLASSWHARF_DISTRICT,
    name: 'Glasswharf',
    line: 'Glass fronts, a food court and a row of showrooms.',
    position: { x: 460, y: 0, z: 380 },
    size: { width: 260, depth: 180 },
    arrival: { x: 0, z: 0, facing: NORTH },
    status: 'open',
  },
  {
    id: GLASSWHARF_BLOCK,
    name: 'The plaza',
    line: 'Slabs, planters and a wall of lit shopfronts.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 60, depth: 40 },
    arrival: { x: 24, z: 30.4, facing: NORTH },
    status: 'open',
  },
  {
    id: GLASSWHARF,
    name: 'Glasswharf Plaza',
    line: 'Every front lit in its own colours after dark.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 48, depth: 32 },
    arrival: { x: 24, z: 30.4, facing: NORTH },
    status: 'open',
  },
  {
    id: FORKYARD_PLACE,
    name: 'Forkyard',
    line: 'Eight counters, one hall, a queue at each.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 40, depth: 28 },
    arrival: { x: 20, z: 25.8, facing: NORTH },
    status: 'open',
  },
  {
    id: MOTOR_ROW_BLOCK,
    name: 'Motor Row',
    line: 'Two showrooms, glass to the floor.',
    position: { x: 80, y: 0, z: 0 },
    size: { width: 60, depth: 20 },
    arrival: { x: 13, z: 14.8, facing: NORTH },
    status: 'open',
  },
  {
    id: KEYTURN_PLACE,
    name: 'Keyturn Motors',
    line: 'Cars on turntables. Sign here, smell the seats.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 26, depth: 16 },
    arrival: { x: 13, z: 14.8, facing: NORTH },
    status: 'open',
  },
  {
    id: SHORT_LEASE_SHOWROOM_PLACE,
    name: 'The Short Lease, Glasswharf',
    line: 'Bikes in a row, two small cars on the floor.',
    position: { x: 30, y: 0, z: 0 },
    size: { width: 26, depth: 16 },
    arrival: { x: 13, z: 14.8, facing: NORTH },
    status: 'open',
  },
  {
    id: SECOND_CITY,
    name: 'Saltmere',
    line: 'Docks, ferries, cheaper rent. Opens once Riverside is whole.',
    position: { x: 5200, y: 0, z: -1800 },
    size: { width: 2000, depth: 2000 },
    arrival: { x: 0, z: 0, facing: SOUTH },
    status: 'listed',
  },
  /*
   * The retail street: five more places that sell things.
   *
   * Each is a block with one building on it, the way the market hall sits on
   * its own. They are `open`, which in this table means walked to and traded
   * at — whether the trading happens at a counter on the pavement or inside,
   * which is the venue's business and not the address's.
   */
  {
    id: CORNER_SHOP_BLOCK,
    name: 'The near corner',
    line: 'One shop, one lamp, one argument about parking.',
    position: { x: SHOP_LOTS.cornerShop.x, y: 0, z: SHOP_LOTS.cornerShop.z },
    size: { width: SHOP_LOTS.cornerShop.width, depth: SHOP_LOTS.cornerShop.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: CORNER_SHOP,
    name: 'The Late Shelf',
    line: 'Dearer than the market. Nearer than the market.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 8, depth: 8 },
    arrival: { x: 4.0, z: 6.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'shop', ref: 'corner-shop' },
  },
  {
    id: GROCER_BLOCK,
    name: 'The middle block',
    line: 'Crates on the pavement from eight every morning.',
    position: { x: SHOP_LOTS.grocer.x, y: 0, z: SHOP_LOTS.grocer.z },
    size: { width: SHOP_LOTS.grocer.width, depth: SHOP_LOTS.grocer.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: GROCER,
    name: 'The Green Crate',
    line: 'Crates, shelves, and a grocer who never haggles.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 12, depth: 10 },
    arrival: { x: 6.0, z: 8.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'grocer', ref: 'grocer' },
  },
  {
    id: CLOTHING_BLOCK,
    name: 'The east corner',
    line: 'Rails outside, mirror inside, nothing matching.',
    position: { x: SHOP_LOTS.clothingStall.x, y: 0, z: SHOP_LOTS.clothingStall.z },
    size: { width: SHOP_LOTS.clothingStall.width, depth: SHOP_LOTS.clothingStall.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: CLOTHING_STALL,
    name: 'Second Thread',
    line: 'Worn once by somebody. Priced for somebody else.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 9, depth: 7 },
    arrival: { x: 4.5, z: 5.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'stall', ref: 'clothing-stall' },
  },
  {
    id: HARDWARE_BLOCK,
    name: 'The works corner',
    line: 'Buckets stacked to the awning, every single day.',
    position: { x: SHOP_LOTS.hardwareStall.x, y: 0, z: SHOP_LOTS.hardwareStall.z },
    size: { width: SHOP_LOTS.hardwareStall.width, depth: SHOP_LOTS.hardwareStall.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: HARDWARE_STALL,
    name: 'Nail and Bucket',
    line: 'Whatever broke this morning, it is on this stall.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 9, depth: 7 },
    arrival: { x: 4.5, z: 5.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'stall', ref: 'hardware-stall' },
  },
  {
    id: SHOWROOM_BLOCK,
    name: 'The quiet block',
    line: 'Wide windows, warm lamps, prices in the window.',
    position: { x: SHOP_LOTS.showroom.x, y: 0, z: SHOP_LOTS.showroom.z },
    size: { width: SHOP_LOTS.showroom.width, depth: SHOP_LOTS.showroom.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: SHOWROOM,
    name: 'The Long Room',
    line: 'Sofas, lamps and pans, none of them cheap.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 20, depth: 12 },
    arrival: { x: 10.0, z: 10.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'showroom', ref: 'homeware-showroom' },
  },
  /*
   * The square and its venue. `open` like the shops, and for the same
   * reason: both are walked to, and one of them has a door.
   */
  {
    id: SQUARE_BLOCK,
    name: 'Fairlight Square',
    line: 'Water, benches, and somebody always on the bandstand.',
    position: { x: SQUARE_ANCHOR.x, y: 0, z: SQUARE_ANCHOR.z },
    size: { width: 44, depth: 34 },
    arrival: { x: 16, z: 0, facing: WEST },
    status: 'open',
  },
  {
    id: SOCIAL_VENUE,
    name: 'The Long Night',
    line: 'Bar at one end, pool at the other, nobody leaves.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 16, depth: 12 },
    arrival: { x: 4.2, z: 10.4, facing: NORTH },
    status: 'open',
  },
  {
    id: DEEP_END_PLACE,
    name: 'The Deep End',
    line: 'A club in the old baths. Dance in the drained pool.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 26, depth: 17 },
    /* Its own walls do not fade: far enough in for the lens to stand inside them (`arrival.test.ts`). */
    arrival: { x: 4, z: 9, facing: EAST },
    status: 'open',
  },
  /*
   * The Mend. `open` like the shops: walked to, and walked into.
   */
  {
    id: HOSPITAL_BLOCK,
    name: 'The Mend corner',
    line: 'A heart over the door and a queue inside.',
    position: { x: HOSPITAL_LOT.x, y: 0, z: HOSPITAL_LOT.z },
    size: { width: HOSPITAL_LOT.width, depth: HOSPITAL_LOT.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: HOSPITAL,
    name: 'The Mend',
    line: 'Beds, a kettle, and a queue that does move.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 16, depth: 12 },
    arrival: { x: 4.6, z: 10.4, facing: NORTH },
    status: 'open',
  },
  {
    id: AIRPORT_DISTRICT,
    name: 'Airport Edge',
    line: 'Runways, hangars and the long glass terminal.',
    /* Where the layout puts it: the end of the Glide. */
    position: { x: AIRPORT_PLOT?.centre.x ?? 1400, y: 0, z: AIRPORT_PLOT?.centre.z ?? 150 },
    size: { width: 320, depth: 220 },
    arrival: { x: 0, z: 0, facing: NORTH },
    status: 'open',
  },
  {
    id: AIRPORT_BLOCK,
    name: 'The terminal',
    line: 'Drop-off under the canopy, then the doors.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 60, depth: 40 },
    arrival: { x: 7, z: 36, facing: NORTH },
    status: 'open',
  },
  {
    id: AIRPORT,
    name: 'Riverside International',
    line: 'Check in, drop the bag, sit at the gate.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 44, depth: 34 },
    /* Its own walls do not fade: far enough in for the lens to stand inside them (`arrival.test.ts`). */
    arrival: { x: 7, z: 27.6, facing: NORTH },
    status: 'open',
  },
  {
    id: DEALER_BLOCK,
    name: 'The end of the Row',
    line: 'Wheels along the kerb, and a kettle going inside.',
    position: { x: SHOP_LOTS.dealer.x, y: 0, z: SHOP_LOTS.dealer.z },
    size: { width: SHOP_LOTS.dealer.width, depth: SHOP_LOTS.dealer.depth },
    arrival: { x: 0, z: 7, facing: NORTH },
    status: 'open',
  },
  {
    id: DEALER,
    name: 'The Short Lease',
    line: 'Wheels, from a bicycle up. Nothing here bites.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 12, depth: 10 },
    arrival: { x: 6.0, z: 8.4, facing: NORTH },
    status: 'open',
    venue: { kind: 'dealer', ref: 'market-row-dealer' },
  },
  /*
   * The Overnight, the city hotel (`docs/design/LEISURE.md`). The block and
   * the building are walked to; the lobby, the ninth floor, room 904 and
   * the roof are walked into. Room 904 is `open` like any place with an
   * interior: whether its door opens is the key card's business, decided in
   * `packages/sim/src/stay`, not the map's.
   */
  {
    id: OVERNIGHT_BLOCK,
    name: 'The Overnight corner',
    line: 'A gold canopy, a doorman, and a pool on the roof.',
    position: { x: OVERNIGHT_LOT.x, y: 0, z: OVERNIGHT_LOT.z },
    size: { width: OVERNIGHT_LOT.width, depth: OVERNIGHT_LOT.depth },
    arrival: { x: OVERNIGHT_LOT.x, z: OVERNIGHT_LOT.z + 7, facing: NORTH },
    status: 'open',
  },
  {
    id: OVERNIGHT,
    /* The brand's house on the Row; the brand's own name is the bible's. */
    name: 'The Overnight, Market Row',
    line: 'Twelve floors of hotel and a pool on top.',
    position: { x: OVERNIGHT_LOT.x, y: 0, z: OVERNIGHT_LOT.z },
    size: { width: OVERNIGHT_LOT.width, depth: OVERNIGHT_LOT.depth },
    arrival: { x: OVERNIGHT_LOT.x, z: OVERNIGHT_LOT.z + 7, facing: NORTH },
    status: 'open',
  },
  {
    id: OVERNIGHT_LOBBY,
    name: 'The Overnight lobby',
    line: 'Marble, a long desk, and somebody always checking in.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 18, depth: 13 },
    arrival: { x: 6, z: 11.6, facing: NORTH },
    status: 'open',
  },
  {
    id: OVERNIGHT_FLOOR_9,
    name: 'Ninth floor',
    line: 'A long carpet, quiet doors, a tray outside one.',
    position: { x: 0, y: 9 * FLOOR_HEIGHT, z: 0 },
    size: { width: 18, depth: 5 },
    arrival: { x: 3, z: 2.6, facing: EAST },
    status: 'open',
  },
  {
    id: OVERNIGHT_ROOM_904,
    name: 'Room 904',
    line: 'A big bed, a city view, a minibar with opinions.',
    position: { x: 0, y: 9 * FLOOR_HEIGHT, z: 0 },
    size: { width: 9, depth: 7 },
    arrival: { x: 7, z: 6, facing: NORTH },
    status: 'open',
  },
  {
    id: OVERNIGHT_ROOF,
    name: 'The Overnight roof',
    line: 'Pool, loungers, a bar, and the whole Row below.',
    position: { x: 0, y: 12 * FLOOR_HEIGHT, z: 0 },
    size: { width: 24, depth: 18 },
    arrival: { x: 2, z: 5.6, facing: SOUTH },
    status: 'open',
  },
  /* The showcase homes, Lane 26: `homes/places.ts`. */
  ...HOME_PLACES,
  ...LANDLORD_PLACES,
];
