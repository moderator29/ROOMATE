/**
 * Rivals, and the categories the late-night brief added.
 *
 * The founder's next-gen brief (14 December late night) asks for "multiple
 * competing businesses in major categories", so a raccoon chooses where to
 * eat and shop, not only whether to. Fried chicken, convenience, hardware,
 * home and car dealing already had two names each. This file gives coffee,
 * burgers and fashion their second, and adds what the brief listed that the
 * bible lacked: a shoe shop, a street kiosk and a hotel.
 *
 * Four of them open on Linden Walk, the pedestrian retail street, so that
 * street has its own tenants from the first day rather than borrowed ones.
 * Every rival competes on something a player can feel: Hotplate is cheaper
 * than Bunline, Slow Pour is slower and dearer than Grindshift, Off The Rail
 * sells the cheap end Mirror Test refuses to stock.
 */

import { at, dish, service } from './build.js';
import type { Brand } from './types.js';
import { BAG_STAPLES } from './untilClothes.js';

const SLOWPOUR = 'slow-pour';
const HOTPLATE = 'hotplate';
const OFFRAIL = 'off-the-rail';
const TOEROOM = 'toe-room';
const POCKET = 'pocket-stop';
const OVERNIGHT = 'the-overnight';

export const RIVAL_BRANDS: readonly Brand[] = [
  {
    id: SLOWPOUR,
    name: 'Slow Pour',
    sector: 'food',
    category: 'coffee',
    tagline: 'Worth the wait. Mostly.',
    packaging: 'Cream cups with a green cone, copper sleeves, paper bags.',
    interior: 'Long timber bar, drippers in a row, window stools, plants.',
    mark: {
      idea: 'A pour-over cone dripping one copper drop into a cup.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 50, r: 46, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [26, 24],
            [74, 24],
            [56, 56],
            [44, 56],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 22, y: 20, w: 56, h: 6, rx: 3, fill: 'secondary' },
        { shape: 'circle', cx: 50, cy: 64, r: 4, fill: 'accent' },
        { shape: 'rect', x: 32, y: 72, w: 36, h: 14, rx: 5, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#2f4a3a',
      secondary: '#e8dcc4',
      accent: '#c8743c',
      ink: '#1b2a21',
      paper: '#faf6ee',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'paper',
      light: 'halo',
      finish: 'timber',
      front: 'Deep green front, brass blade, two tables under a parasol.',
    },
    format: 'counter-and-tables',
    district: 'linden-walk',
    hours: { opens: at(8), closes: at(20) },
    staff: [
      {
        id: 'brewer',
        title: 'Brewer',
        count: 2,
        duty: 'Weighs the beans, pours in circles, will not be hurried.',
      },
      {
        id: 'host',
        title: 'Host',
        count: 1,
        duty: 'Seats you, carries it out, clears the cups.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'apron', 'name-badge'],
      main: 'primary',
      trim: 'accent',
      note: 'Green shirt, copper canvas apron.',
    },
    menu: [
      dish(SLOWPOUR, 'pour-over', 'Pour-over', 'drink', 13, 'Four minutes of patience in a cup.'),
      dish(
        SLOWPOUR,
        'flat-white',
        'Flat white',
        'drink',
        13,
        'Small, strong, silky. No foam moustache here.',
      ),
      dish(
        SLOWPOUR,
        'cold-brew',
        'Cold brew',
        'drink',
        15,
        'Steeped all night so you did not have to.',
      ),
      dish(
        SLOWPOUR,
        'oat-latte',
        'Oat latte',
        'drink',
        15,
        'Milky, nutty, and the queue approves.',
      ),
      dish(
        SLOWPOUR,
        'almond-bun',
        'Almond bun',
        'dessert',
        11,
        'Flaky, sticky, gone in four bites.',
      ),
      dish(
        SLOWPOUR,
        'eggs',
        'Eggs on sourdough',
        'main',
        28,
        'Breakfast at a table, like a grown-up.',
      ),
      dish(
        SLOWPOUR,
        'slow-morning',
        'Slow morning',
        'combo',
        21,
        'Pour-over and an almond bun. Sit down.',
        ['pour-over', 'almond-bun'],
      ),
    ],
  },

  {
    id: HOTPLATE,
    name: 'Hotplate',
    sector: 'food',
    category: 'burgers',
    tagline: 'Smashed flat. Priced flatter.',
    packaging: 'Yellow foil wraps, brown paper bags, a red heat stamp.',
    interior: 'Yellow tiles, a steel counter, the hotplate right behind the till.',
    mark: {
      idea: 'A patty on a hotplate with three heat lines rising.',
      shapes: [
        { shape: 'rect', x: 6, y: 6, w: 88, h: 88, rx: 18, fill: 'primary' },
        { shape: 'rect', x: 34, y: 22, w: 5, h: 16, rx: 2.5, fill: 'accent' },
        { shape: 'rect', x: 48, y: 18, w: 5, h: 20, rx: 2.5, fill: 'accent' },
        { shape: 'rect', x: 62, y: 22, w: 5, h: 16, rx: 2.5, fill: 'accent' },
        { shape: 'rect', x: 24, y: 46, w: 52, h: 14, rx: 7, fill: 'secondary' },
        { shape: 'rect', x: 14, y: 64, w: 72, h: 8, rx: 3, fill: 'secondary' },
        { shape: 'rect', x: 20, y: 72, w: 6, h: 12, fill: 'secondary' },
        { shape: 'rect', x: 74, y: 72, w: 6, h: 12, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#f2c230',
      secondary: '#3a2418',
      accent: '#d6402b',
      ink: '#231610',
      paper: '#fff8e6',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'slab',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'face-lit',
      finish: 'tile',
      front: 'Yellow lightbox, the menu painted on the window, a red door.',
    },
    format: 'counter',
    district: 'larkhill',
    hours: { opens: at(11), closes: at(22) },
    staff: [
      {
        id: 'grill',
        title: 'Hotplate cook',
        count: 2,
        duty: 'Smashes the patty, scrapes the plate, calls it.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Takes the order and wraps it fast.' },
      {
        id: 'floor',
        title: 'Floor crew',
        count: 1,
        duty: 'Clears the ledge, mops, restocks the sauce.',
      },
    ],
    uniform: {
      pieces: ['tee', 'apron', 'cap'],
      main: 'secondary',
      trim: 'primary',
      note: 'Brown tee, yellow cap, red-striped apron.',
    },
    menu: [
      dish(HOTPLATE, 'smash', 'Smash burger', 'main', 32, 'Thin, crisp edges, cheese, done.'),
      dish(
        HOTPLATE,
        'double',
        'Double cheese',
        'main',
        42,
        'Two patties pressed flat under one slice.',
      ),
      dish(
        HOTPLATE,
        'chicken',
        'Crispy chicken bun',
        'main',
        36,
        'For the one who came for chicken.',
      ),
      dish(HOTPLATE, 'fries', 'Hot fries', 'side', 12, 'Salted hard. Eaten in the bag.'),
      dish(HOTPLATE, 'fizz', 'Fizz', 'drink', 9, 'Cold, sweet, and the cup is large.'),
      dish(HOTPLATE, 'malt', 'Malt shake', 'drink', 17, 'Thick enough to stand a straw up.'),
      dish(
        HOTPLATE,
        'smash-meal',
        'Smash meal',
        'combo',
        46,
        'Smash burger, hot fries, a fizz. Cheaper together.',
        ['smash', 'fries', 'fizz'],
      ),
    ],
  },

  {
    id: OFFRAIL,
    name: 'Off The Rail',
    sector: 'shop',
    category: 'fashion',
    tagline: 'New look every week. Same wallet.',
    packaging: 'Pink paper bags with a tilted hanger, navy tissue.',
    interior: 'Long rails, a white floor, mirrors everywhere, music slightly loud.',
    mark: {
      idea: 'A hanger slipping off its rail, a tag falling after it.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 50, r: 46, fill: 'primary' },
        { shape: 'rect', x: 14, y: 26, w: 72, h: 5, rx: 2.5, fill: 'paper' },
        { shape: 'rect', x: 47, y: 30, w: 5, h: 14, rx: 2.5, rotate: 20, fill: 'paper' },
        {
          shape: 'polygon',
          points: [
            [24, 66],
            [50, 42],
            [76, 72],
          ],
          fill: 'paper',
        },
        {
          shape: 'polygon',
          points: [
            [34, 63],
            [50, 49],
            [65, 67],
          ],
          fill: 'primary',
        },
        { shape: 'circle', cx: 74, cy: 82, r: 5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#d63f6a',
      secondary: '#1d1d3b',
      accent: '#ffd23f',
      ink: '#151530',
      paper: '#fff7fa',
    },
    signage: {
      kind: 'lightbox',
      secondary: 'blade',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'paper',
      light: 'backlit',
      finish: 'glass',
      front: 'Pink lightbox, full-height windows, a sale rail on the step.',
    },
    format: 'browse-and-till',
    district: 'linden-walk',
    hours: { opens: at(10), closes: at(20) },
    staff: [
      {
        id: 'floor',
        title: 'Floor team',
        count: 2,
        duty: 'Folds it, hangs it, folds it again after you.',
      },
      {
        id: 'fitting',
        title: 'Fitting rooms',
        count: 1,
        duty: 'Counts the hangers in, counts them out.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Scans, bags, asks about the loyalty card.' },
    ],
    uniform: {
      pieces: ['tee', 'lanyard'],
      main: 'secondary',
      trim: 'primary',
      note: 'Navy tee, pink lanyard, whatever is new on top.',
    },
    shelves: {
      rules: [
        { category: 'clothing', depth: 24, end: 'cheap' },
        { category: 'headwear', depth: 8, end: 'cheap' },
        { category: 'accessory', depth: 8, end: 'cheap' },
        { category: 'footwear', depth: 4, end: 'cheap' },
      ],
      staples: BAG_STAPLES,
      priceMultiplier: 0.85,
    },
  },

  {
    id: TOEROOM,
    name: 'Toe Room',
    sector: 'shop',
    category: 'shoes',
    tagline: 'Room for every toe. Even yours.',
    shut: 'Gone to find the other shoe.',
    packaging: 'Blue shoeboxes, orange tissue, the mark on every lid.',
    interior: 'A wall of shoes, low benches, a foot gauge, angled mirrors.',
    mark: {
      idea: 'A shoe side-on on an orange sole, laces crossed.',
      shapes: [
        { shape: 'rect', x: 6, y: 6, w: 88, h: 88, rx: 22, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [16, 70],
            [16, 34],
            [34, 34],
            [44, 50],
            [70, 54],
            [84, 62],
            [84, 70],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 14, y: 70, w: 72, h: 8, rx: 4, fill: 'accent' },
        { shape: 'rect', x: 34, y: 44, w: 12, h: 3, rx: 1.5, rotate: 35, fill: 'primary' },
        { shape: 'rect', x: 42, y: 50, w: 12, h: 3, rx: 1.5, rotate: 35, fill: 'primary' },
      ],
    },
    palette: {
      primary: '#2a6f97',
      secondary: '#f4efe6',
      accent: '#f28f3b',
      ink: '#13293d',
      paper: '#fbfaf7',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'wide-geometric',
      letterCase: 'title',
      letters: 'paper',
      light: 'halo',
      finish: 'white-stone',
      front: 'Blue fascia, one shoe per window plinth, lit from below.',
    },
    format: 'browse-and-till',
    district: 'linden-walk',
    hours: { opens: at(10), closes: at(20) },
    staff: [
      {
        id: 'fitter',
        title: 'Fitter',
        count: 2,
        duty: 'Measures paws, fetches three sizes, keeps a straight face.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Boxes them, offers the spray, rings it up.' },
    ],
    uniform: {
      pieces: ['polo', 'name-badge'],
      main: 'primary',
      trim: 'accent',
      note: 'Blue polo, orange badge, a tape measure round the neck.',
    },
    shelves: {
      rules: [
        { category: 'footwear', depth: 24, end: 'spread' },
        { category: 'accessory', depth: 6, end: 'spread' },
      ],
      staples: ['canvas-shoes', 'running-trainers'],
      priceMultiplier: 1,
    },
  },

  {
    id: POCKET,
    name: 'Pocket Stop',
    sector: 'shop',
    category: 'kiosk',
    tagline: 'Small hatch. Everything you forgot.',
    packaging: 'Teal paper bags, a yellow receipt, sweets in twists.',
    interior: 'One hatch, one fridge, magazines clipped up, a stool.',
    mark: {
      idea: 'A tiny kiosk with a striped awning and its hatch open.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 50, r: 46, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [22, 32],
            [78, 32],
            [86, 46],
            [14, 46],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 24, y: 46, w: 52, h: 32, rx: 2, fill: 'paper' },
        { shape: 'rect', x: 32, y: 52, w: 36, h: 14, rx: 2, fill: 'primary' },
        { shape: 'circle', cx: 50, cy: 39, r: 3, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#157a6e',
      secondary: '#ffe066',
      accent: '#ed217c',
      ink: '#12302b',
      paper: '#fffef6',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'paper',
      light: 'backlit',
      finish: 'painted',
      front: 'Teal kiosk, yellow awning, papers clipped round the hatch.',
    },
    format: 'hatch',
    district: 'linden-walk',
    hours: { opens: at(7), closes: at(22) },
    staff: [
      {
        id: 'kiosk',
        title: 'Kiosk keeper',
        count: 1,
        duty: 'Hands it through the hatch before you finish asking.',
      },
    ],
    uniform: {
      pieces: ['gilet', 'cap'],
      main: 'primary',
      trim: 'secondary',
      note: 'Teal gilet, yellow cap.',
    },
    shelves: {
      rules: [
        { category: 'drink', depth: 10, end: 'cheap' },
        { category: 'readymade', depth: 8, end: 'cheap' },
        { category: 'stationery', depth: 6, end: 'cheap' },
        { category: 'travel', depth: 4, end: 'cheap' },
      ],
      priceMultiplier: 1.2,
    },
  },

  {
    id: OVERNIGHT,
    name: 'The Overnight',
    sector: 'leisure',
    category: 'hotel',
    tagline: 'Clean sheets. Nobody else’s dishes.',
    packaging: 'Plum key-card sleeves, a brass foil mark, turndown notes.',
    interior: 'Tall lobby, brass desk, soft chairs, lifts, long quiet corridors.',
    mark: {
      idea: 'A bed seen from the foot, two pillows, a brass headboard.',
      shapes: [
        { shape: 'rect', x: 6, y: 6, w: 88, h: 88, rx: 22, fill: 'primary' },
        { shape: 'rect', x: 20, y: 26, w: 60, h: 34, rx: 14, fill: 'secondary' },
        { shape: 'rect', x: 26, y: 46, w: 20, h: 10, rx: 4, fill: 'accent' },
        { shape: 'rect', x: 54, y: 46, w: 20, h: 10, rx: 4, fill: 'accent' },
        { shape: 'rect', x: 14, y: 58, w: 72, h: 16, rx: 4, fill: 'paper' },
        { shape: 'rect', x: 16, y: 74, w: 6, h: 10, fill: 'secondary' },
        { shape: 'rect', x: 78, y: 74, w: 6, h: 10, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#3d2c5e',
      secondary: '#c9a96e',
      accent: '#f2e2b1',
      ink: '#1e1530',
      paper: '#f8f3ea',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'canopy',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'secondary',
      light: 'halo',
      finish: 'brass',
      front: 'Brass letters, a plum canopy to the kerb, revolving door.',
    },
    format: 'front-desk',
    district: 'tower-quay',
    hours: { opens: at(0), closes: at(0) },
    staff: [
      {
        id: 'front',
        title: 'Front desk',
        count: 2,
        duty: 'Checks you in, hands the key card, remembers your name.',
      },
      {
        id: 'porter',
        title: 'Porter',
        count: 1,
        duty: 'Takes the bags up. Waits a polite second.',
      },
      {
        id: 'housekeeping',
        title: 'Housekeeping',
        count: 3,
        duty: 'Turns the rooms by noon, folds the towels into swans.',
      },
      {
        id: 'duty-manager',
        title: 'Duty manager',
        count: 1,
        duty: 'Fixes the room that was promised.',
      },
    ],
    uniform: {
      pieces: ['blazer', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Plum blazer, brass badge.',
    },
    menu: [
      dish(
        OVERNIGHT,
        'breakfast',
        'Breakfast tray',
        'main',
        24,
        'Brought up on a tray. Eaten in bed.',
      ),
      dish(OVERNIGHT, 'room-tea', 'Pot of tea', 'drink', 8, 'Two cups, one pot, a tiny biscuit.'),
    ],
    services: [
      service(OVERNIGHT, 'night', 'One night', 150, 720, 'A room, a bed, a door that locks.'),
      service(
        OVERNIGHT,
        'late-checkout',
        'Late checkout',
        25,
        120,
        'Two more hours. Worth every Coin.',
      ),
      service(OVERNIGHT, 'bag-hold', 'Bag hold', 0, 0, 'Leave the bags. Go and see the city.'),
    ],
  },
];
