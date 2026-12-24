/**
 * The apartment is data. The client builds meshes from it and the simulation
 * builds its grid from it, so object ids, footprints and interaction points
 * stay the same when art is swapped in.
 *
 * Units are metres, Y up, as in BUILD_SPEC "Apartment world spec".
 */

import type { HomeLight, HomeShell } from '../interior/shell.js';
import type { GoodsKind } from '../props/goods.js';
import type { GoodsBayKind } from '../props/goodsBays.js';

export type RoomId =
  | 'hall'
  | 'living'
  | 'kitchen'
  | 'corridor'
  | 'laundry'
  | 'bedroom-a'
  | 'bedroom-b'
  | 'balcony'
  | 'bathroom'
  | 'study'
  | 'terrace'
  | 'bedroom-c'
  | 'dressing';

export interface Rect {
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

/**
 * How a room's floor is laid. Boards in the living areas, tile in the wet
 * rooms and on the balcony, as the in-game board and references 03 and 05 do.
 */
/**
 * `stone` is a terminal's polished slab floor and `asphalt` an apron or a
 * yard: both drawn with a highlight on them rather than flat colour.
 */
export type FloorKind = 'board' | 'tile' | 'stone' | 'asphalt';

/**
 * How warm a room's light reads. The flat has one sun and one fill, so this
 * is painted rather than lit: a faint wash on the floor and the colour of
 * any light pool in the room. The in-game board's kitchen and bathroom are
 * cooler than its living room, which is what makes them read as different
 * places rather than one lit box.
 */
export type RoomWarmth = 'warm' | 'cool';

/** The interior kit's floor materials: `interior/styles.ts` says how each is laid. */
export type FloorSurface =
  | 'oak'
  | 'oak-wide'
  | 'checks'
  | 'walnut'
  | 'porcelain'
  | 'terrazzo'
  | 'concrete'
  | 'vinyl'
  | 'flagstone'
  | 'hotel-tile'
  | 'polished-dark'
  | 'terracotta';

/** The wall treatments: `interior/treatments.ts` says how each is drawn. */
export type WallTreatmentId = 'plaster' | 'old-brick' | 'forest-paint';

/** The interior kit's styles: `interior/styles.ts`. */
export type InteriorStyleId =
  'modern-home' | 'clinical' | 'grocer' | 'hall' | 'bar' | 'hotel' | 'showroom';

/**
 * One room of any interior, named by a plain string.
 *
 * The flat's nine rooms keep their closed union below; a landing, a lobby or
 * a shop floor is keyed by the place it belongs to instead, so the world can
 * grow a floor without the union growing a member. See `InteriorDef`.
 */
export interface InteriorRoomDef extends Rect {
  readonly id: string;
  readonly name: string;
  readonly floor: FloorKind;
  /** Left out, a room is warm. */
  readonly warmth?: RoomWarmth;
  /**
   * The floor's material on the interior kit, overriding what the style lays
   * for this `floor` kind: porcelain in one bathroom, terrazzo in a hall.
   * Read only when the interior has a `style`.
   */
  readonly surface?: FloorSurface;
  /**
   * What this room's own faces of its walls are finished in. Read only when
   * the interior has a `shell`; left out, the style's plaster.
   */
  readonly walls?: WallTreatmentId;
  /** Floor to ceiling in metres, where this room is not the home's own height (`HomeShell.ceiling`). */
  readonly ceiling?: number;
}

export interface RoomDef extends InteriorRoomDef {
  readonly id: RoomId;
}

/**
 * `exterior` is the shell and `partition` a full-height wall between rooms,
 * both floor to ceiling. `low` is a true half-wall (a counter front, a
 * parapet), never a wall between rooms: `docs/LANES.md`, full-height walls.
 */
export type WallKind = 'exterior' | 'partition' | 'low';

export interface WallDef {
  readonly id: string;
  /** Start and end in metres, on the floor plane. */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** Exterior walls are 2.6 m; low walls are drawn 1.1 m so the camera sees in. */
  readonly kind: WallKind;
  readonly thickness: number;
  /** Painted in the style's feature colour rather than its wall colour. */
  readonly feature?: boolean;
  /** Openings along the wall, as distances from `from`, for doors and arches. */
  readonly openings?: readonly WallOpening[];
  /** What both faces of this wall are finished in, over what the rooms say. */
  readonly treatment?: WallTreatmentId;
}

export interface WallOpening {
  readonly at: number;
  readonly width: number;
  /** Floor to the top of the opening, when it is not the kit's door head. */
  readonly head?: number;
  /** A way through that never had a door in it: no leaf is hung. */
  readonly doorless?: boolean;
}

export type Verb = 'open' | 'close' | 'use';

export interface InteractionPoint {
  /** Where the raccoon stands to use the object. */
  readonly x: number;
  readonly z: number;
  /** Degrees the raccoon faces, 0 is +Z. */
  readonly facing: number;
}

/** The shape a raccoon holds while it is on an object rather than beside it. */
export type RestPose = 'sit' | 'lie';

/**
 * A place to *be* on an object, as opposed to `interactAt`, which is a place
 * to stand beside one.
 *
 * `interactAt` is right for opening a fridge and wrong for sitting down: a
 * sit, a nap and a night's sleep all used it, so the raccoon walked to the
 * floor in front of the sofa and played a sitting pose there. A rest anchor
 * is where the raccoon ends up once it has arrived — on the cushion, on the
 * mattress — with the height off the floor and the way it ends up looking.
 *
 * Several anchors means several raccoons: a 2.2 m sofa carries one per
 * cushion, so two roommates sit together instead of inside each other.
 */
export interface RestAnchor {
  /** Where the raccoon's own origin goes, in metres. */
  readonly x: number;
  readonly z: number;
  /**
   * Metres from the floor to the surface being settled onto: a cushion top,
   * a mattress top. How the raccoon is placed against it is the pose's
   * business, not the data's.
   */
  readonly surfaceY: number;
  /**
   * Degrees the raccoon faces once settled, 0 is +Z. A seat faces out of
   * the furniture; lying down it runs from the head towards the feet.
   */
  readonly facing: number;
  readonly pose: RestPose;
  /** Lying, how high the drawn pillow or cushion stands over `surfaceY`, metres. */
  readonly pillowM?: number;
}

/** Where a floating action tag or speech bubble hangs, in world metres. */
export interface TagAnchor {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type ObjectKind =
  // The shop's goods, one kind for each thing: `props/goods.ts`
  | GoodsKind
  // A bay of shop shelving with a named stock list on it: `props/goodsBays.ts`
  | GoodsBayKind
  // Food and drink, one kind for each food: `props/food.ts`
  | 'food-bread-loaf'
  | 'food-fresh-milk'
  | 'food-eggs-dozen'
  | 'food-apple-bag'
  | 'food-noodle-bowl'
  | 'food-tinned-beans'
  | 'food-jam-jar'
  | 'food-fresh-juice'
  | 'food-noodle-pail'
  | 'food-instant-noodles'
  | 'food-good-coffee'
  | 'food-biscuit-tin'
  | 'food-cheese-slice'
  | 'food-cold-pizza'
  | 'food-ice-cream-tub'
  | 'food-butter-block'
  | 'food-block-cheese'
  | 'food-dried-pasta'
  | 'food-long-rice'
  | 'food-tinned-tomatoes'
  | 'food-tinned-fish'
  | 'food-peanut-butter'
  | 'food-honey-jar'
  | 'food-hot-sauce'
  | 'food-breakfast-cereal'
  | 'food-tea-bags'
  | 'food-chocolate-bar'
  | 'food-yoghurt-pot'
  | 'food-water-bottle'
  | 'food-fizz-can'
  // Kitchen
  | 'fridge'
  | 'cooker'
  | 'sink'
  | 'counter'
  | 'cupboard'
  | 'extractor-hood'
  | 'kettle'
  // Living and dining
  | 'table'
  | 'chair'
  | 'stool'
  | 'sofa'
  | 'tv'
  | 'tv-stand'
  | 'coffee-table'
  | 'rug'
  | 'plant'
  | 'lamp'
  | 'sideboard'
  // Bedrooms
  | 'bed'
  | 'wardrobe'
  | 'desk'
  // Bathroom and laundry
  | 'toilet'
  | 'shower'
  | 'basin'
  | 'mirror'
  | 'washer'
  | 'drying-rack'
  // Walls and openings
  | 'picture'
  | 'clock'
  | 'shelf'
  | 'pinboard'
  | 'bunting'
  | 'sign'
  | 'window'
  | 'door'
  | 'rail'
  // The building's shared parts: the stair, the lift and the pigeonholes
  | 'stair'
  | 'lift'
  | 'postbox'
  // Clutter
  | 'mug'
  | 'dumbbell'
  | 'books'
  | 'bowl'
  | 'bottle'
  | 'laptop'
  | 'slippers'
  | 'basket'
  | 'bin-bag'
  /**
   * The park and the square: `docs/refs/sheets/batch-2D-park-and-square.png`,
   * cell by cell. Outdoor furniture, so none of it belongs to a room in the
   * flat's sense — a square's objects carry the square's own place id as
   * their room, which `InteriorObjectDef` already allows.
   */
  | 'park-bench'
  | 'picnic-table'
  | 'fountain'
  | 'park-tree'
  | 'flowerbed'
  | 'park-bin'
  | 'park-lamp'
  | 'bandstand'
  | 'noticeboard'
  | 'climbing-frame'
  | 'swing-set'
  | 'drinking-fountain'
  | 'bike-rack'
  | 'park-railing'
  | 'park-arch'
  | 'sculpture'
  /**
   * The social venue kit: `docs/refs/sheets/batch-2A-social-venue-kit.png`
   * and `docs/refs/sheets/bonus-venue-entertainment.png`. What a room people
   * drink, sit and listen in is made of.
   */
  | 'bar-counter'
  | 'bar-stool'
  | 'banquette'
  | 'armchair'
  | 'cafe-table'
  | 'barrel-table'
  | 'pendant-lamp'
  | 'stage'
  | 'speaker'
  | 'dj-booth'
  | 'rope-barrier'
  | 'coat-stand'
  | 'menu-board'
  | 'bin-station'
  | 'drinks-machine'
  | 'display-case'
  | 'beanbag'
  | 'fireplace'
  | 'folding-screen'
  /**
   * The games room: `docs/refs/sheets/bonus-games-room-and-living.png`.
   * The dartboard's face is invented rather than reproduced, on the note in
   * `docs/refs/sheets/00-SHEET-REVIEW.md`.
   */
  | 'pool-table'
  | 'foosball'
  | 'dart-cabinet'
  | 'jukebox'
  | 'popcorn-machine'
  /**
   * The rest of the games and living sheet: the back-bar shelf, the vending
   * machine, the hanging egg chair, the soft seats, the side table, the fan,
   * the clothes rail and the bookcase. `wall-shelf` is the sheet's planted
   * shelf with books on it, deeper than the flat's own `shelf`.
   */
  | 'bottle-shelf'
  | 'vending-machine'
  | 'egg-chair'
  | 'ottoman'
  | 'pouf'
  | 'side-table'
  | 'desk-fan'
  | 'clothes-rail'
  | 'bookcase'
  | 'wall-shelf'
  /** The venue sheet's stage kit: the screen, the microphone, the lights. */
  | 'projector-screen'
  | 'mic-stand'
  | 'stage-lights'
  /** Electronics sheet cells 5, 12 and 14, for the venue. */
  | 'arcade-cabinet'
  | 'projector'
  | 'speaker-set'
  /**
   * The café: `batch-2A-social-venue-kit.png` cells 1, 2, 9 and 17. The
   * coffee machine is invented, on the sheet review's note about cell 2.
   */
  | 'cafe-counter'
  | 'coffee-machine'
  | 'table-lamp'
  | 'cup-tray'
  /** The four park cells the square did not have yet. */
  | 'park-chair'
  | 'potted-tree'
  | 'outdoor-gym'
  | 'round-stage'
  /**
   * The Mend, the hospital on the Row: `packages/content/src/city/hospital.ts`.
   * The front desk, the pharmacy, the ward, the heart over the door, and the
   * two members of staff who stand behind the furniture. The heart is ours;
   * nothing here carries a cross, which is a protected emblem.
   */
  | 'reception-desk'
  | 'pharmacy-counter'
  | 'waiting-bench'
  | 'water-cooler'
  | 'hospital-bed'
  | 'ward-curtain'
  | 'drip-stand'
  | 'bed-cabinet'
  | 'mend-emblem'
  | 'staff'
  /**
   * The rest of the founder's clinic kit, `docs/refs/sheets/2026-12-09-clinic-kit.png`,
   * cell by cell: the exam bed and its stool, the monitor cart, the
   * wheelchair, the glass medicine cabinet, the first-aid case, the supply
   * trolley, the pill bottle, the thermometer (no digits), the syringe, the
   * stethoscope, the sanitiser, the scales and the pedal bin (no symbol).
   */
  | 'exam-bed'
  | 'exam-stool'
  | 'monitor-cart'
  | 'wheelchair'
  | 'medicine-cabinet'
  | 'first-aid-case'
  | 'supply-trolley'
  | 'pill-bottle'
  | 'thermometer'
  | 'syringe'
  | 'stethoscope'
  | 'sanitiser'
  | 'weighing-scales'
  | 'pedal-bin'
  /**
   * The small things a ward is never without, from the founder's 14 December
   * list: the sharps bin, the glove box, the clipboard at the foot of the
   * bed, a poster with a picture and no logo, and hand gel on a stand.
   */
  | 'sharps-bin'
  | 'glove-box'
  | 'clipboard'
  | 'health-poster'
  | 'gel-stand'
  /**
   * How a waiting room keeps order and says where things are: the ticket
   * kiosk, a belted queue lane, the now-serving board and a wayfinding post
   * with a picture and an arrow.
   */
  | 'ticket-machine'
  | 'queue-belt'
  | 'queue-display'
  | 'wayfinding-sign'
  /**
   * Hotels, pools and leisure (`docs/design/LEISURE.md`, Lane 27): the
   * water and its edge, the loungers and parasols round it, the towel cart,
   * the stepped deck people sit on, planted beds and a lawn on a roof, the
   * pergola over a bar, a glass rail on a parapet, the changing-room
   * lockers, and the hotel's own small things — the key-card encoder and
   * the reader on every door, the housekeeping trolley (the porter's cart is
   * the airport's `luggage-trolley`), a
   * suitcase, a do-not-disturb hanger, a chandelier, and the hotel's mark.
   */
  | 'pool'
  | 'pool-ladder'
  | 'pool-shower'
  | 'pool-sign'
  | 'lounger'
  | 'parasol'
  | 'towel-stack'
  | 'deck-steps'
  | 'planter-bed'
  | 'lawn'
  | 'pergola'
  | 'locker'
  | 'card-encoder'
  | 'card-reader'
  | 'housekeeping-trolley'
  | 'suitcase'
  | 'door-hanger'
  | 'chandelier'
  | 'hotel-emblem'
  | 'hotel-desk'
  | 'carpet'
  /**
   * Riverside International, `packages/content/src/flight/terminal.ts`, from
   * `docs/design/AIRPORT.md` §8: the hall, check-in, security, the gate, the
   * glass and the apron beyond it. Every carrier mark is our own.
   */
  | 'checkin-desk'
  | 'checkin-backdrop'
  | 'bag-belt'
  | 'departures-board'
  | 'checkin-kiosk'
  | 'info-desk'
  | 'sliding-door'
  | 'pass-gate'
  | 'tray-table'
  | 'xray-tunnel'
  | 'security-arch'
  | 'gate-seats'
  | 'gate-desk'
  | 'gate-totem'
  | 'curtain-wall'
  | 'terminal-column'
  | 'luggage-trolley'
  | 'shop-shelf'
  | 'aircraft'
  | 'boarding-bridge'
  | 'apron-tug'
  | 'baggage-cart'
  | 'belt-loader'
  | 'fuel-truck'
  | 'apron-marking'
  | 'traffic-cone'
  | 'hangar'
  | 'control-tower'
  | 'floor-inlay'
  | 'hanging-sign'
  | 'waste-bin'
  /** The market hall's stalls, each its own build, and the crates stacked between them. */
  | 'produce-stall'
  | 'fish-stall'
  | 'bread-stall'
  | 'flower-stall'
  | 'spice-stall'
  | 'cheese-stall'
  | 'crate-stack'
  /**
   * A brand's own fitting: a food-court counter, a shopfront, a showroom
   * plinth. Collision and data only: the prop registry draws nothing for it,
   * and `world/commerce/` draws the brand's colours, sign and menu from the
   * place's unit slots, so one kind serves every brand in the bible.
   */
  | 'brand-fitting'
  /**
   * The dirty version of the flat: the fifteen mess and damage states of
   * `mess.ts`, each one an ordinary object placed on or beside the prop it
   * spoils. Which state an object is is carried in its id, because fifteen
   * members of this union for one sheet would be fifteen cases every other
   * part of the game has to spell out; `messIdOf` reads it back and the
   * scene's builder map is exhaustive over `MessId` instead.
   */
  | 'mess'
  /**
   * Homes by character (`packages/content/src/homes/`), 14 December. The
   * appliances the founder asked for by name — ceiling and standing fans
   * whose blades turn, a split air conditioner, a television on the wall as
   * well as on a stand, a desktop computer — and what a lived-in home has
   * that a shared flat did not: curtains, a dressing table, a ring light, a
   * soundbar, a pool and its loungers, a car in the garage.
   */
  | 'standing-fan'
  | 'ac-split'
  | 'ac-outdoor'
  | 'tv-wall'
  | 'desktop-computer'
  | 'office-chair'
  | 'dressing-table'
  | 'ring-light'
  | 'soundbar'
  | 'shoe-rack'
  | 'outdoor-shower'
  | 'parked-car'
  | 'garage-door'
  | 'weights-bench'
  | 'easel'
  | 'guitar'
  | 'kitchen-island'
  /**
   * The interior kit (`interior/kit.ts`): a big black-framed window with real
   * glass, a ceiling fan, a wall-hung air conditioner and a flush ceiling
   * light. The fan and the air conditioner cool a room when `powered`.
   */
  | 'glazing'
  | 'ceiling-fan'
  | 'air-con'
  | 'ceiling-light'
  /**
   * The kit's home pieces (`interior/kit.ts`, `KIT_COLOURS`): window curtains
   * on a ceiling track, the small things on a surface, the textiles, and the
   * architecture of a home with a second floor or a pool.
   */
  | 'curtains'
  /**
   * A wall socket at skirting height (16 December): what the TV is plugged
   * into. It is the TV's switch in the device rules (`DEVICE_OF_KIND`), so
   * pulling the plug turns the set off and pushing it home turns it on.
   */
  | 'socket'
  | 'cable'
  | 'charger'
  | 'towel'
  | 'throw'
  | 'floor-lamp'
  | 'floating-stair'
  | 'pool-edge'
  | 'glass-balustrade'
  | 'towel-rail';

/** The interior kit's builds of an existing kind (`ObjectDef.look`). */
export type ObjectLook =
  'modern' | 'corner' | 'island' | 'bath' | 'open' | 'loft' | 'laid' | 'sheer';

export interface ObjectDef {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly room: RoomId;
  /** Centre of the footprint, in metres. */
  readonly x: number;
  readonly z: number;
  /** Footprint size in metres, before rotation. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /**
   * Metres from the floor to the object's underside. Floor-standing objects
   * leave it out; a wall-hung picture or a mug on a worktop gives the height
   * of the wall fixing or the surface it sits on.
   */
  readonly elevation?: number;
  /**
   * Rotation about Y, in degrees. Collision rounds it to a right angle, so a
   * solid object only ever uses 0, 90, 180 or 270.
   */
  readonly rotation: number;
  /** Whether a raccoon is stopped by it. */
  readonly solid: boolean;
  /**
   * Switched on: a TV showing a picture, a ceiling fan turning, the air
   * conditioning running. Left out, off. Only appliances read it.
   */
  readonly powered?: boolean;
  /**
   * The object this one switches: a socket names the TV plugged into it, so
   * the set is on exactly while the socket's device is.
   */
  readonly powers?: string;
  /**
   * Which of a kind's builds to draw: the house build when absent, or the
   * interior kit's modern one (`interior/kit.ts`). The look changes the art
   * only; the kind, its verbs and its anchors stay the same. `corner` is an
   * L-shaped sofa, `island` a kitchen island, `bath` a bath under a shower, `open` a
   * sofa with nothing loose on it, so a raccoon can sit right back; `loft` is the
   * rebuilt home's own piece, cut to a raccoon's sizes.
   */
  readonly look?: ObjectLook;
  /**
   * Stands clear of every wall, like a kitchen island: the house counter
   * then has doors on both long sides and no splashback behind it.
   */
  readonly freestanding?: boolean;
  /**
   * A piece from the shared prop kit (`props/kit.ts`, `kit/<family>/<name>`)
   * drawn in this object's box instead of its kind's own model. The kind
   * still says what it is to the game: a `bowl` with a kit model is a bowl.
   */
  readonly kit?: string;
  readonly verbs?: readonly Verb[];
  readonly interactAt?: InteractionPoint;
  /**
   * Where a raccoon settles *on* this object once it has walked up to it.
   * Left out, the rules derive one from the footprint for anything sittable.
   */
  readonly restAt?: readonly RestAnchor[];
  /**
   * Where the interface hangs this object's action tag. Left out, it is
   * worked out from the footprint by `tagAnchor`.
   */
  readonly tagAt?: TagAnchor;
}

/** An object in any interior: the flat's own rooms, or a landing's. */
export type InteriorObjectDef = Omit<ObjectDef, 'room'> & { readonly room: string };

/**
 * Any walkable interior, keyed by the place id it stands at.
 *
 * `ApartmentDef` is one of these with the flat's own closed room union and
 * its bed count, so `FLAT_3B` is an `InteriorDef` without a line changing.
 * Everything that draws or collides an interior — `Apartment`, the obstacle
 * builder, the portal prompt — takes this, which is why a third-floor
 * landing costs data rather than a second renderer.
 */
/**
 * How an interior's walls are finished. The flat's green panelled wainscot
 * is the default; a building with a trade of its own says what its walls
 * look like instead, so a hospital is not wearing the flat's panelling.
 */
export interface WallFinish {
  /** The lower band, floor to the dado. */
  readonly lower: string;
  /** Above the dado to the cornice. */
  readonly upper: string;
  /** Skirting, dado rail and cornice. */
  readonly trim: string;
  /** Height of the top of the lower band, in metres. */
  readonly dado: number;
  /** Whether the lower band has vertical panel grooves. */
  readonly grooves: boolean;
  /**
   * The interior kit's plain wall: one plaster colour floor to ceiling with a
   * slim skirting, and no dado rail or cornice.
   */
  readonly plain?: boolean;
  /** A bumper rail standing proud of the wall, at this height. */
  /**
   * The real surface the plaster is drawn in (`INTERIOR_TEXTURES`): a
   * plaster with tooth, or vertical oak slats on a feature wall.
   */
  readonly texture?: 'plaster' | 'oak-slats';
  readonly bumper?: { readonly at: number; readonly colour: string };
  /** A thin coloured stripe along the wall: wayfinding, at this height. */
  readonly stripe?: { readonly at: number; readonly height: number; readonly colour: string };
}

export interface InteriorDef {
  readonly id: string;
  readonly name: string;
  /** Left out, the flat's own green panelled wainscot. */
  readonly finish?: WallFinish;
  /**
   * The interior kit's style: walls, trim, frames and floors from
   * `interior/styles.ts`, full-height walls and ceilings. Wins over `finish`.
   */
  readonly style?: InteriorStyleId;
  /** Floor to ceiling in metres, on a style. Left out, the kit's own: a hall stands taller. */
  readonly ceiling?: number;
  /** Its own paint over the style's: what makes two rooms of one style two places. */
  readonly paint?: { readonly wall?: string; readonly ceiling?: string; readonly trim?: string };
  /** Floor plan size in metres. */
  readonly width: number;
  readonly depth: number;
  /** Navigation grid cell size in metres. */
  readonly cellSize: number;
  readonly rooms: readonly InteriorRoomDef[];
  readonly walls: readonly WallDef[];
  readonly objects: readonly InteriorObjectDef[];
  readonly spawnPoints: readonly { readonly x: number; readonly z: number }[];
  /**
   * How the walls and floors are finished. Left out, the flat's own green
   * panelling and warm boards, which is what every interior had before homes
   * were furnished to a style (`homes/styles.ts`).
   */
  readonly surfaces?: InteriorFinish;
  /**
   * The home kit (`interior/shell.ts`): a ceiling height and beams of its
   * own, wall treatments room by room, real lamps by the hour, and rooms
   * drawn only when they are in view.
   */
  readonly shell?: HomeShell;
  /**
   * Real lamps by the hour for a home that is not on the kit: it is lit as
   * one, and built as it always was.
   */
  readonly light?: HomeLight;
  /**
   * Its modelled furniture wears the home's own colours, as its walls do
   * (`HomeLight.things`). Left out, a model has only the sky, and what stands
   * out of every lamp's reach is black by night.
   */
  readonly ownLight?: true;
  /**
   * Its rooms hide one another's furniture: solid walls between them, doors
   * without glass (`sightWays`), so what no straight line reaches from the
   * lens is not drawn. Say so only once every door of it has been walked.
   */
  readonly solidRooms?: true;
}

/**
 * The surfaces of an interior: what makes a luxury duplex and a box room
 * read as two different homes before a single piece of furniture does.
 */
export interface InteriorFinish {
  /** Below the rail on a panelled wall, or the whole wall on a plain one. */
  readonly wallLower: string;
  /** Above the rail. A plain wall ignores it. */
  readonly wallUpper: string;
  /** Panelled: a rail and grooves. Plain: one painted face, skirting and cornice. */
  readonly panelled: boolean;
  /** The colour of the grooves, on a panelled wall. */
  readonly groove: string;
  readonly trim: string;
  readonly board: string;
  readonly boardJoint: string;
  readonly tile: string;
  readonly tileJoint: string;
}

export interface ApartmentDef {
  readonly id: string;
  readonly name: string;
  /** The interior kit's style, as on `InteriorDef`. */
  readonly style?: InteriorStyleId;
  /** Floor plan size in metres. */
  readonly width: number;
  readonly depth: number;
  /** Navigation grid cell size in metres. */
  readonly cellSize: number;
  readonly rooms: readonly RoomDef[];
  readonly walls: readonly WallDef[];
  readonly objects: readonly ObjectDef[];
  /** Real lamps by the hour, as on `InteriorDef`. */
  readonly light?: HomeLight;
  /** Its rooms hide one another's furniture, as on `InteriorDef`. */
  readonly solidRooms?: true;
  /** Where a raccoon appears when it joins. */
  readonly spawnPoints: readonly { readonly x: number; readonly z: number }[];
  /**
   * How many raccoons the flat sleeps: one per bed, and the figure the
   * roommate panel counts against. It belongs to the apartment rather than
   * to a component, because it is the flat that has the beds.
   */
  readonly sleeps: number;
}

/** How far above an object's top its action tag floats, in metres. */
const TAG_CLEARANCE = 0.3;

/**
 * Where the interface should hang an object's floating action tag: over the
 * middle of the footprint, just clear of the top. The scene and the interface
 * both read it from here, so a tag never drifts off the thing it names.
 */
export function tagAnchor(object: InteriorObjectDef): TagAnchor {
  if (object.tagAt) return object.tagAt;
  return {
    x: object.x,
    y: (object.elevation ?? 0) + object.height + TAG_CLEARANCE,
    z: object.z,
  };
}

/** Every object a player can act on, in the order the data lists them. */
export function interactables(apartment: ApartmentDef): readonly ObjectDef[] {
  return apartment.objects.filter((o) => o.verbs !== undefined && o.verbs.length > 0);
}
