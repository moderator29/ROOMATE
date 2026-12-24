/**
 * One builder per object kind in the apartment data.
 *
 * A builder returns the parts a prop is made of, in the object's own space:
 * X and Z from the middle of its footprint, Y up from its underside. The
 * scene applies the object's position, rotation and elevation, so moving a
 * thing in `packages/content` moves the art and the collision together.
 */

import type { BuiltKind, InteriorObjectDef } from '@roomate/content';
import type { Part } from './shapes.tsx';
import * as kitchen from './kinds/kitchen.ts';
import * as living from './kinds/living.ts';
import * as rooms from './kinds/rooms.ts';
import { slidingDoor } from './kinds/slidingDoors.ts';
import * as walls from './kinds/walls.ts';
import * as clutter from './kinds/clutter.ts';
import * as fine from './kinds/fine.ts';
import { coats } from './kinds/coatPegs.ts';
import * as building from './kinds/building.ts';
import * as mess from './kinds/mess.ts';
import * as park from './kinds/park.ts';
import { beanbag } from './kinds/beanbag.ts';
import * as venue from './kinds/venue.ts';
import * as games from './kinds/games.ts';
import * as lounge from './kinds/lounge.ts';
import * as cafe from './kinds/cafe.ts';
import * as recreation from './kinds/recreation.ts';
import * as hospital from './kinds/hospital.ts';
import * as home from './kinds/home.ts';
import * as leisure from './kinds/leisure.ts';
import * as airport from './kinds/airport.ts';
import * as kit from './kinds/kit.ts';
import * as modern from './kinds/modern.ts';
import * as plumbing from './kinds/plumbing.ts';
import * as wares from './kinds/wares.ts';
import * as market from './kinds/market.ts';
import { loftPiece } from './kinds/loft.ts';
import { stoneTop, placeLaid } from './kinds/placeLaid.ts';
import { sheers } from './kinds/sheers.ts';
import { sofaCorner } from './kinds/sofaCorner.ts';
import { FOOD_BUILDERS } from './food/index.ts';

export type PropBuilder = (object: InteriorObjectDef) => Part[];

/** The house build, or the kit's modern one when the object asks for a `look`. */
const withLook =
  (house: PropBuilder, kit: PropBuilder): PropBuilder =>
  (object) =>
    object.look === undefined ? house(object) : kit(object);

/**
 * Every kind but the shop's goods: three hundred makers nobody needs before
 * they walk into a shop, so `ShopGoods.tsx` draws those and is fetched with
 * the place (`tools/guards/goodsLoadLate.test.ts` keeps it so).
 */
const HOUSE_BUILDERS: Record<BuiltKind, PropBuilder> = {
  ...FOOD_BUILDERS,

  fridge: withLook(kitchen.fridge, modern.fridge),
  cooker: withLook(kitchen.cooker, modern.cooker),
  sink: withLook(plumbing.sink, modern.sink),
  counter: withLook(kitchen.counter, modern.counter),
  cupboard: kitchen.cupboard,
  /* Both are drawn from the kit; these only stand in for a model that never came. */
  'extractor-hood': walls.shelf,
  dumbbell: clutter.books,
  kettle: kitchen.kettle,
  washer: kitchen.washer,
  'drying-rack': kitchen.dryingRack,
  'bin-bag': kitchen.binBag,

  table: living.table,
  chair: living.chair,
  stool: fine.stool,
  sofa: withLook(living.sofa, modern.sofa),
  tv: living.tv,
  'tv-stand': living.tvStand,
  'coffee-table': living.coffeeTable,
  rug: living.rug,
  plant: living.plant,
  lamp: living.lamp,
  sideboard: living.sideboard,

  bed: withLook(rooms.bed, modern.bed),
  wardrobe: rooms.wardrobe,
  desk: fine.desk,
  toilet: withLook(plumbing.toilet, modern.toilet),
  shower: withLook(rooms.shower, modern.shower),
  basin: withLook(plumbing.basin, modern.basin),
  mirror: rooms.mirror,

  picture: walls.picture,
  clock: walls.clock,
  shelf: walls.shelf,
  pinboard: walls.pinboard,
  bunting: walls.bunting,
  sign: walls.sign,
  window: walls.window,
  door: walls.door,
  rail: walls.rail,

  stair: building.stair,
  lift: building.lift,
  postbox: building.postbox,

  mug: wares.mug,
  books: clutter.books,
  bowl: clutter.bowl,
  bottle: fine.bottle,
  laptop: clutter.laptop,
  slippers: wares.slippers,
  basket: wares.basket,

  /* The park and the square: sheet `batch-2D-park-and-square.png`. */
  'park-bench': park.parkBench,
  'picnic-table': park.picnicTable,
  fountain: park.fountain,
  'park-tree': park.parkTree,
  flowerbed: park.flowerbed,
  'park-bin': park.parkBin,
  'park-lamp': park.parkLamp,
  bandstand: park.bandstand,
  noticeboard: park.noticeboard,
  'climbing-frame': park.climbingFrame,
  'swing-set': park.swingSet,
  'drinking-fountain': park.drinkingFountain,
  'bike-rack': park.bikeRack,
  'park-railing': park.parkRailing,
  'park-arch': park.parkArch,
  sculpture: park.sculpture,

  /* The social venue: sheets `batch-2A-social-venue-kit.png` and
     `bonus-venue-entertainment.png`. */
  'bar-counter': venue.barCounter,
  'bar-stool': fine.barStool,
  banquette: venue.banquette,
  armchair: venue.armchair,
  'cafe-table': venue.cafeTable,
  'barrel-table': venue.barrelTable,
  'pendant-lamp': venue.pendantLamp,
  stage: venue.stage,
  speaker: venue.speaker,
  'dj-booth': venue.djBooth,
  'rope-barrier': venue.ropeBarrier,
  'coat-stand': coats,
  'menu-board': venue.menuBoard,
  'bin-station': venue.binStation,
  'drinks-machine': venue.drinksMachine,
  'display-case': venue.displayCase,
  beanbag,
  fireplace: venue.fireplace,
  'folding-screen': venue.foldingScreen,

  /* The games room: sheet `bonus-games-room-and-living.png`. */
  'pool-table': games.poolTable,
  foosball: games.foosball,
  'dart-cabinet': games.dartCabinet,
  jukebox: games.jukebox,
  'popcorn-machine': games.popcornMachine,

  /* The rest of the games and living sheet, and the venue's stage kit:
     `bonus-games-room-and-living.png`, `bonus-venue-entertainment.png`. */
  'bottle-shelf': lounge.bottleShelf,
  'vending-machine': lounge.vendingMachine,
  'egg-chair': lounge.eggChair,
  ottoman: lounge.ottoman,
  pouf: fine.pouf,
  'side-table': lounge.sideTable,
  'desk-fan': lounge.deskFan,
  'clothes-rail': lounge.clothesRail,
  bookcase: lounge.bookcase,
  'wall-shelf': (o) => (o.look === 'laid' ? stoneTop(o) : lounge.wallShelf(o)),
  'projector-screen': lounge.projectorScreen,
  'mic-stand': lounge.micStand,
  'stage-lights': lounge.stageLights,
  'arcade-cabinet': lounge.arcadeCabinet,
  projector: lounge.projector,
  'speaker-set': lounge.speakerSet,

  /* The café: `batch-2A-social-venue-kit.png` cells 1, 2, 9 and 17. */
  'cafe-counter': cafe.cafeCounter,
  'coffee-machine': cafe.coffeeMachine,
  'table-lamp': cafe.tableLamp,
  'cup-tray': (o) => (o.look === 'laid' ? placeLaid(o) : cafe.cupTray(o)),

  /* The park cells the square lacked: `batch-2D-park-and-square.png`. */
  'park-chair': recreation.parkChair,
  'potted-tree': recreation.pottedTree,
  'outdoor-gym': recreation.outdoorGym,
  'round-stage': recreation.roundStage,

  /* The Mend, the hospital: `docs/refs/sheets/2026-12-09-clinic-kit.png`. */
  'reception-desk': hospital.receptionDesk,
  'pharmacy-counter': hospital.pharmacyCounter,
  'waiting-bench': hospital.waitingBench,
  'water-cooler': hospital.waterCooler,
  'hospital-bed': hospital.hospitalBed,
  'ward-curtain': hospital.wardCurtain,
  'drip-stand': hospital.dripStand,
  'bed-cabinet': hospital.bedCabinet,
  'mend-emblem': hospital.mendEmblem,
  staff: hospital.staff,
  'exam-bed': hospital.examBed,
  'exam-stool': hospital.examStool,
  'monitor-cart': hospital.monitorCart,
  wheelchair: hospital.wheelchair,
  'medicine-cabinet': hospital.medicineCabinet,
  'first-aid-case': hospital.firstAidCase,
  'supply-trolley': hospital.supplyTrolley,
  'pill-bottle': hospital.pillBottle,
  thermometer: hospital.thermometer,
  syringe: hospital.syringe,
  stethoscope: hospital.stethoscope,
  sanitiser: hospital.sanitiser,
  'weighing-scales': hospital.weighingScales,
  'pedal-bin': hospital.pedalBin,
  'sharps-bin': hospital.sharpsBin,
  'glove-box': hospital.gloveBox,
  clipboard: hospital.clipboard,
  'health-poster': hospital.healthPoster,
  'gel-stand': hospital.gelStand,
  'ticket-machine': hospital.ticketMachine,
  'queue-belt': hospital.queueBelt,
  'queue-display': hospital.queueDisplay,
  'wayfinding-sign': hospital.wayfindingSign,

  /* Hotels and pools: `docs/design/LEISURE.md`. One line each, to swap for Lane 31's kits. */
  pool: leisure.pool,
  'pool-ladder': leisure.poolLadder,
  'pool-shower': leisure.poolShower,
  'pool-sign': leisure.poolSign,
  lounger: leisure.lounger,
  parasol: leisure.parasol,
  'towel-stack': leisure.towelStack,
  'deck-steps': leisure.deckSteps,
  'planter-bed': leisure.planterBed,
  lawn: leisure.lawn,
  pergola: leisure.pergola,
  locker: leisure.locker,
  'card-encoder': leisure.cardEncoder,
  'card-reader': leisure.cardReader,
  'housekeeping-trolley': leisure.housekeepingTrolley,
  suitcase: leisure.suitcase,
  'door-hanger': leisure.doorHanger,
  chandelier: leisure.chandelier,
  'hotel-emblem': leisure.hotelEmblem,
  carpet: leisure.carpet,
  'hotel-desk': leisure.hotelDesk,
  /** Riverside International: the terminal, the gate and the apron. */
  'checkin-desk': airport.checkinDesk,
  'checkin-backdrop': airport.checkinBackdrop,
  'bag-belt': airport.bagBelt,
  'departures-board': airport.departuresBoard,
  'checkin-kiosk': airport.checkinKiosk,
  'info-desk': airport.infoDesk,
  'sliding-door': slidingDoor,
  'pass-gate': airport.passGate,
  'tray-table': airport.trayTable,
  'xray-tunnel': airport.xrayTunnel,
  'security-arch': airport.securityArch,
  'gate-seats': airport.gateSeats,
  'gate-desk': airport.gateDesk,
  'gate-totem': airport.gateTotem,
  'curtain-wall': airport.curtainWall,
  'terminal-column': airport.terminalColumn,
  'luggage-trolley': airport.luggageTrolley,
  'shop-shelf': airport.shopShelf,
  aircraft: airport.aircraft,
  'boarding-bridge': airport.boardingBridge,
  'apron-tug': airport.apronTug,
  'baggage-cart': airport.baggageCart,
  'belt-loader': airport.beltLoader,
  'fuel-truck': airport.fuelTruck,
  'apron-marking': airport.apronMarking,
  'traffic-cone': airport.trafficCone,
  hangar: airport.hangar,
  'control-tower': airport.controlTower,
  'floor-inlay': airport.floorInlay,
  'hanging-sign': airport.hangingSign,
  'waste-bin': airport.wasteBin,

  /** Drawn by `world/commerce/` in the brand's own colours, never here. */
  'brand-fitting': () => [],

  /** The fifteen mess and damage states; which one is in the object's id. */
  mess: mess.mess,
  'standing-fan': home.standingFan,
  'ac-split': home.acSplit,
  'ac-outdoor': home.acOutdoor,
  'tv-wall': home.tvWall,
  'desktop-computer': home.desktopComputer,
  'office-chair': home.officeChair,
  'dressing-table': home.dressingTable,
  'ring-light': home.ringLight,
  soundbar: home.soundbar,
  'shoe-rack': home.shoeRack,
  'outdoor-shower': home.outdoorShower,
  'parked-car': home.parkedCar,
  'garage-door': home.garageDoor,
  'weights-bench': home.weightsBench,
  easel: home.easel,
  guitar: home.guitar,
  'kitchen-island': home.kitchenIsland,

  /** The interior kit: `packages/content/src/interior/kit.ts`. */
  glazing: kit.glazing,
  'ceiling-fan': kit.ceilingFan,
  'air-con': kit.airCon,
  'ceiling-light': kit.ceilingLight,
  curtains: (o) => (o.look === 'sheer' ? sheers(o) : home.curtains(o)),
  socket: home.socket,
  cable: home.cable,
  charger: home.charger,
  towel: home.towel,
  throw: (o) => (o.look === 'corner' ? sofaCorner(o) : home.throwBlanket(o)),
  'floor-lamp': home.floorLamp,
  'floating-stair': home.floatingStair,
  'pool-edge': home.poolEdge,
  'glass-balustrade': home.glassBalustrade,
  'towel-rail': modern.towelRail,
  'produce-stall': market.produceStall,
  'fish-stall': market.fishStall,
  'bread-stall': market.breadStall,
  'flower-stall': market.flowerStall,
  'spice-stall': market.spiceStall,
  'cheese-stall': market.cheeseStall,
  'crate-stack': market.crateStack,
};

/** What draws each kind: the loft's own piece where the object asks for one, or the house build. */
export const BUILDERS = Object.fromEntries(
  Object.entries(HOUSE_BUILDERS).map(([kind, house]): [string, PropBuilder] => [
    kind,
    (object) => (object.look === 'loft' ? loftPiece(object) : house(object)),
  ]),
) as Record<BuiltKind, PropBuilder>;
