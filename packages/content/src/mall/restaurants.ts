/**
 * Every restaurant in Glasswharf is its own place (founder, 16 December:
 * "don't reuse in different restaurants each to have it own unique
 * component"). This table is the rule written down: each restaurant names
 * its own seating, tables, counter, lights, walls, floor, menu and
 * tableware, and no two restaurants share any one of them. A restaurant is
 * never another one re-coloured. `restaurants.test.ts` holds that line.
 *
 * The client builds each component from its id (`world/mall/dining/`), in
 * the colours below, which are the brand's own palette carried into the
 * room's materials. Every name and sign is invented.
 */

/** What a diner sits on. */
export type SeatingKind =
  | 'diner-booth'
  | 'swivel-stool'
  | 'timber-stool'
  | 'bentwood-chair'
  | 'mismatched-chairs'
  | 'velvet-banquette'
  | 'dining-armchair'
  | 'steel-high-stool'
  | 'wire-chair'
  | 'bucket-pod'
  | 'communal-bench'
  | 'cube-stool'
  | 'crate-stool'
  | 'parlour-chair';

export type TableKind =
  | 'diner-laminate'
  | 'noodle-ledge'
  | 'checked-cloth-square'
  | 'mismatched-tables'
  | 'white-cloth-round'
  | 'standing-ledge'
  | 'marble-round'
  | 'pod-table'
  | 'communal-table'
  | 'pedestal-mini'
  | 'fruit-ledge'
  | 'parlour-marble';

export type CounterKind =
  | 'diner-counter'
  | 'steam-counter'
  | 'wood-oven'
  | 'pour-over-bar'
  | 'back-lit-bar'
  | 'espresso-bar'
  | 'bread-racks'
  | 'fry-line'
  | 'open-grill'
  | 'shaker-station'
  | 'juice-press'
  | 'dipping-cabinet';

export type LightKind =
  | 'dome-pendant'
  | 'paper-lantern'
  | 'cage-pendant'
  | 'edison-cluster'
  | 'globe-pendant'
  | 'track-spots'
  | 'enamel-pendant'
  | 'light-tubes'
  | 'industrial-shade'
  | 'cloud-pendant'
  | 'bulb-garland'
  | 'scallop-pendant';

export type DiningWallKind =
  | 'subway-tile'
  | 'timber-slat'
  | 'brick-and-tile'
  | 'gallery-plaster'
  | 'dark-panelling'
  | 'concrete-and-pegboard'
  | 'bread-shelf-wall'
  | 'crumb-dot-panels'
  | 'teal-tile-grid'
  | 'cup-wall'
  | 'crate-wall'
  | 'two-tone-tile';

export type DiningFloorKind =
  | 'checkerboard'
  | 'dark-slate'
  | 'terracotta'
  | 'herringbone'
  | 'dark-carpet'
  | 'polished-concrete'
  | 'hex-tile'
  | 'speckle-vinyl'
  | 'quarry-tile'
  | 'pale-oak'
  | 'pale-boards'
  | 'pastel-check';

export type DiningMenuKind =
  | 'letter-lightbox'
  | 'wooden-tags'
  | 'painted-plaque'
  | 'chalk-board'
  | 'framed-card'
  | 'pegboard-letters'
  | 'kraft-roll'
  | 'screen-row'
  | 'pin-board'
  | 'menu-tiles'
  | 'clipboards'
  | 'scoop-board';

export type TablewareKind =
  | 'condiment-caddy'
  | 'bowls-and-sticks'
  | 'oil-and-chili'
  | 'cup-and-saucer'
  | 'candle-and-wine'
  | 'takeaway-cups'
  | 'pastry-plates'
  | 'trays-and-boxes'
  | 'paper-baskets'
  | 'cups-with-straws'
  | 'fruit-bowls'
  | 'sundae-glasses';

/** A picture on a restaurant's wall, painted into the print atlas by the client. */
export type WallArtKind =
  | 'landscape'
  | 'still-life'
  | 'shapes'
  | 'botanical'
  | 'poster'
  | 'skyline'
  | 'portrait'
  | 'stripes';

/**
 * The writing a room carries besides its menu: one lit line on a wall, in
 * the house's own voice (twelve words or fewer), one small notice by the
 * counter, and the pictures it hangs, in its own taste.
 */
export interface RestaurantPrint {
  /** Lit on the wall: neon, a lightbox or a brass plaque, by the room. */
  readonly neon: string;
  /** A small printed notice by the counter, where people queue and read. */
  readonly notice: string;
  /** What its frames hold, first to last. */
  readonly art: readonly WallArtKind[];
  /** A poster's headline, where the room hangs one. Short, it is read across the room. */
  readonly poster: string;
}

/** The room's colours, linear-free hex: the brand's palette carried into its materials. */
export interface RestaurantColours {
  /** The seats' cloth, vinyl or paint. */
  readonly seat: string;
  /** The second seat colour (booth piping, the odd chair out). */
  readonly seatTrim: string;
  /** Table tops and counter tops. */
  readonly top: string;
  /** Timber, if the room has it; otherwise the frames. */
  readonly wood: string;
  /** The wall's main colour and its trim. */
  readonly wall: string;
  readonly wallTrim: string;
  /** The two floor colours (a single floor repeats one). */
  readonly floor: string;
  readonly floorAlt: string;
  /** What the lamps glow, and their shades. */
  readonly glow: string;
  readonly shade: string;
}

export interface RestaurantLook {
  readonly brandId: string;
  /** One line on what kind of place it is, for the brief and the review. */
  readonly concept: string;
  readonly seating: readonly SeatingKind[];
  readonly table: TableKind;
  readonly counter: CounterKind;
  readonly light: LightKind;
  readonly wall: DiningWallKind;
  readonly floor: DiningFloorKind;
  readonly menu: DiningMenuKind;
  readonly tableware: TablewareKind;
  readonly colours: RestaurantColours;
  readonly print: RestaurantPrint;
}

export const RESTAURANT_LOOKS: readonly RestaurantLook[] = [
  {
    brandId: 'hotplate',
    concept: 'A diner: red vinyl booths, a long counter with chrome stools, pies under domes.',
    seating: ['diner-booth', 'swivel-stool'],
    table: 'diner-laminate',
    counter: 'diner-counter',
    light: 'dome-pendant',
    wall: 'subway-tile',
    floor: 'checkerboard',
    menu: 'letter-lightbox',
    tableware: 'condiment-caddy',
    colours: {
      seat: '#c8322b',
      seatTrim: '#f4ede0',
      top: '#f2c230',
      wood: '#cfd3d6',
      wall: '#f4f1ea',
      wallTrim: '#d6402b',
      floor: '#f1ece2',
      floorAlt: '#222224',
      glow: '#ffe2a8',
      shade: '#c8322b',
    },
    print: {
      neon: "Pie o'clock is any o'clock",
      notice: 'Paws off the pie case, please',
      art: ['poster', 'portrait', 'still-life', 'stripes'],
      poster: 'Bottomless fries. Within reason.',
    },
  },
  {
    brandId: 'long-pull',
    concept: 'A noodle bar: one long steaming counter, timber stools, lanterns overhead.',
    seating: ['timber-stool'],
    table: 'noodle-ledge',
    counter: 'steam-counter',
    light: 'paper-lantern',
    wall: 'timber-slat',
    floor: 'dark-slate',
    menu: 'wooden-tags',
    tableware: 'bowls-and-sticks',
    colours: {
      seat: '#d9b98a',
      seatTrim: '#14213d',
      top: '#e3c9a0',
      wood: '#c79a62',
      wall: '#b48452',
      wallTrim: '#14213d',
      floor: '#33373d',
      floorAlt: '#2a2d33',
      glow: '#ffd59a',
      shade: '#f4f1e8',
    },
    print: {
      neon: 'Slurping is a compliment',
      notice: 'Order at the machine, then sit',
      art: ['botanical', 'shapes', 'landscape'],
      poster: 'Hand-pulled every morning',
    },
  },
  {
    brandId: 'doughwheel',
    concept: 'A pizzeria: a domed wood oven glowing at the back, bentwood chairs, checked cloths.',
    seating: ['bentwood-chair'],
    table: 'checked-cloth-square',
    counter: 'wood-oven',
    light: 'cage-pendant',
    wall: 'brick-and-tile',
    floor: 'terracotta',
    menu: 'painted-plaque',
    tableware: 'oil-and-chili',
    colours: {
      seat: '#5a3522',
      seatTrim: '#5a2a4a',
      top: '#f6efe2',
      wood: '#6e4027',
      wall: '#9c4f36',
      wallTrim: '#f2b84b',
      floor: '#b4603f',
      floorAlt: '#9c4f36',
      glow: '#ffbf6a',
      shade: '#2a2a2c',
    },
    print: {
      neon: 'Fired at four hundred degrees',
      notice: 'No pineapple debates at the table',
      art: ['poster', 'still-life', 'landscape'],
      poster: 'Fresh dough. Daily.',
    },
  },
  {
    brandId: 'slow-pour',
    concept: 'A neighbourhood cafe: no two chairs alike, framed pictures, a slow pour-over bar.',
    seating: ['mismatched-chairs'],
    table: 'mismatched-tables',
    counter: 'pour-over-bar',
    light: 'edison-cluster',
    wall: 'gallery-plaster',
    floor: 'herringbone',
    menu: 'chalk-board',
    tableware: 'cup-and-saucer',
    colours: {
      seat: '#2f4a3a',
      seatTrim: '#c8743c',
      top: '#a77b52',
      wood: '#8a5f3c',
      wall: '#e8dcc4',
      wallTrim: '#2f4a3a',
      floor: '#9b7048',
      floorAlt: '#7f5a38',
      glow: '#ffcf8a',
      shade: '#3a2c22',
    },
    print: {
      neon: 'Good things take four minutes',
      notice: 'Laptops welcome until noon',
      art: ['botanical', 'landscape', 'shapes', 'still-life', 'portrait'],
      poster: 'Slow is a flavour',
    },
  },
  {
    brandId: 'ninth-course',
    concept: 'A smart bistro: velvet banquettes, white cloths, candles, brass globes, a lit bar.',
    seating: ['velvet-banquette', 'dining-armchair'],
    table: 'white-cloth-round',
    counter: 'back-lit-bar',
    light: 'globe-pendant',
    wall: 'dark-panelling',
    floor: 'dark-carpet',
    menu: 'framed-card',
    tableware: 'candle-and-wine',
    colours: {
      seat: '#7a1e2c',
      seatTrim: '#c5a880',
      top: '#f5f1e9',
      wood: '#2a1d18',
      wall: '#1d2228',
      wallTrim: '#c5a880',
      floor: '#2c1e22',
      floorAlt: '#3a262b',
      glow: '#ffd8a0',
      shade: '#c5a880',
    },
    print: {
      neon: 'Elbows off. Napkins on.',
      notice: 'Please wait to be seated',
      art: ['portrait', 'landscape', 'still-life'],
      poster: 'Nine courses. No hurry.',
    },
  },
  {
    brandId: 'grindshift',
    concept:
      'An espresso bar: stand at the ledge or perch on steel stools, the machine is the show.',
    seating: ['steel-high-stool'],
    table: 'standing-ledge',
    counter: 'espresso-bar',
    light: 'track-spots',
    wall: 'concrete-and-pegboard',
    floor: 'polished-concrete',
    menu: 'pegboard-letters',
    tableware: 'takeaway-cups',
    colours: {
      seat: '#c9a27c',
      seatTrim: '#3b2a22',
      top: '#8f8c86',
      wood: '#c9a27c',
      wall: '#a9a6a0',
      wallTrim: '#5ba8a0',
      floor: '#8c8a86',
      floorAlt: '#7d7b77',
      glow: '#fff1d8',
      shade: '#1d1d1f',
    },
    print: {
      neon: 'Awake since the first shot',
      notice: 'Cups back on the counter, thanks',
      art: ['stripes', 'skyline', 'shapes'],
      poster: 'Strong. Short. Now.',
    },
  },
  {
    brandId: 'proof-hour',
    concept: 'A bakery: loaves on racks up the wall, marble tables, wire chairs, flour in the air.',
    seating: ['wire-chair'],
    table: 'marble-round',
    counter: 'bread-racks',
    light: 'enamel-pendant',
    wall: 'bread-shelf-wall',
    floor: 'hex-tile',
    menu: 'kraft-roll',
    tableware: 'pastry-plates',
    colours: {
      seat: '#3e6e8e',
      seatTrim: '#2a2a2c',
      top: '#efebe4',
      wood: '#b5652f',
      wall: '#f0d9b5',
      wallTrim: '#b5652f',
      floor: '#f3efe6',
      floorAlt: '#3e6e8e',
      glow: '#fff0cc',
      shade: '#3e6e8e',
    },
    print: {
      neon: 'Baked before you woke',
      notice: 'Bread is ready at seven',
      art: ['still-life', 'botanical', 'landscape'],
      poster: 'Proofed overnight',
    },
  },
  {
    brandId: 'crumbcoat',
    concept: 'Quick fried chicken: moulded pods, order kiosks, a hot fry line behind the screens.',
    seating: ['bucket-pod'],
    table: 'pod-table',
    counter: 'fry-line',
    light: 'light-tubes',
    wall: 'crumb-dot-panels',
    floor: 'speckle-vinyl',
    menu: 'screen-row',
    tableware: 'trays-and-boxes',
    colours: {
      seat: '#e2a13a',
      seatTrim: '#e4572e',
      top: '#2b1e16',
      wood: '#2b1e16',
      wall: '#2b1e16',
      wallTrim: '#e2a13a',
      floor: '#d8d0c4',
      floorAlt: '#2b1e16',
      glow: '#fff4e2',
      shade: '#2b1e16',
    },
    print: {
      neon: 'Napkins: take three',
      notice: 'Order on the screen, collect here',
      art: ['poster', 'stripes'],
      poster: 'Crunch you can hear',
    },
  },
  {
    brandId: 'bunline',
    concept:
      'A burger grill: one long shared table, an open flame grill, teal tiles, a queue rope.',
    seating: ['communal-bench'],
    table: 'communal-table',
    counter: 'open-grill',
    light: 'industrial-shade',
    wall: 'teal-tile-grid',
    floor: 'quarry-tile',
    menu: 'pin-board',
    tableware: 'paper-baskets',
    colours: {
      seat: '#5b4636',
      seatTrim: '#1f7a7a',
      top: '#7a5a40',
      wood: '#5b4636',
      wall: '#1f7a7a',
      wallTrim: '#f3e3c3',
      floor: '#9a4b36',
      floorAlt: '#7e3c2b',
      glow: '#ffd9a0',
      shade: '#1f7a7a',
    },
    print: {
      neon: 'Smashed flat. Priced flatter.',
      notice: 'Queue here. The grill is fast.',
      art: ['poster', 'skyline', 'stripes'],
      poster: 'Two patties. Zero regrets.',
    },
  },
  {
    brandId: 'pearlwell',
    concept: 'A bubble tea bar: a wall of shaker cups, soft cloud lamps, pastel cube stools.',
    seating: ['cube-stool'],
    table: 'pedestal-mini',
    counter: 'shaker-station',
    light: 'cloud-pendant',
    wall: 'cup-wall',
    floor: 'pale-oak',
    menu: 'menu-tiles',
    tableware: 'cups-with-straws',
    colours: {
      seat: '#7cc6a4',
      seatTrim: '#f2c9b9',
      top: '#fff9f0',
      wood: '#d9c3a2',
      wall: '#c9b59a',
      wallTrim: '#2a1f1a',
      floor: '#d9c3a2',
      floorAlt: '#cdb592',
      glow: '#fff6ea',
      shade: '#fff9f0',
    },
    print: {
      neon: 'Chew your tea',
      notice: 'Straws in the green bin, please',
      art: ['shapes', 'botanical'],
      poster: 'Pearls made hourly',
    },
  },
  {
    brandId: 'pulp-mill',
    concept: 'A juice press: crates of fruit, the press and the blenders in a row, crate stools.',
    seating: ['crate-stool'],
    table: 'fruit-ledge',
    counter: 'juice-press',
    light: 'bulb-garland',
    wall: 'crate-wall',
    floor: 'pale-boards',
    menu: 'clipboards',
    tableware: 'fruit-bowls',
    colours: {
      seat: '#d8b98a',
      seatTrim: '#6ba539',
      top: '#e7cfa6',
      wood: '#d8b98a',
      wall: '#f3a845',
      wallTrim: '#6ba539',
      floor: '#e2c99e',
      floorAlt: '#d4b98a',
      glow: '#fff4c8',
      shade: '#f28c28',
    },
    print: {
      neon: 'Squeezed this morning',
      notice: 'Cups back in the crate',
      art: ['still-life', 'landscape', 'shapes'],
      poster: 'Fruit, pressed',
    },
  },
  {
    brandId: 'drip-theory',
    concept:
      'An ice cream parlour: a dipping cabinet of tubs, mint and pink tiles, parlour chairs.',
    seating: ['parlour-chair'],
    table: 'parlour-marble',
    counter: 'dipping-cabinet',
    light: 'scallop-pendant',
    wall: 'two-tone-tile',
    floor: 'pastel-check',
    menu: 'scoop-board',
    tableware: 'sundae-glasses',
    colours: {
      seat: '#f7a8b8',
      seatTrim: '#5b3a8c',
      top: '#f4f1ec',
      wood: '#5b3a8c',
      wall: '#9ed9cf',
      wallTrim: '#f7a8b8',
      floor: '#f6e7ea',
      floorAlt: '#9ed9cf',
      glow: '#fff3f6',
      shade: '#f7a8b8',
    },
    print: {
      neon: 'Lick fast, it is melting',
      notice: 'One spoon per scoop, please',
      art: ['shapes', 'poster', 'portrait'],
      poster: 'Scoops of the week',
    },
  },
];

/** A restaurant's look by its brand, or undefined for a unit that is not a restaurant. */
export function restaurantLook(brandId: string): RestaurantLook | undefined {
  return RESTAURANT_LOOKS.find((look) => look.brandId === brandId);
}
