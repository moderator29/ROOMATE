/**
 * How each raccoon's body meets a seat when he sits in a seated clip,
 * measured from his hip bone in metres, so a seat can put every body where
 * it belongs rather than the reference body's numbers on everyone:
 *
 * - `back`: how far his back reaches behind his hip bone, against a
 *   backrest leaning back `SEAT_BACK_LEAN` (his back goes on the backrest,
 *   not through it or a hand's width off it);
 * - `head`: half the width of his head, cheek fur and ears, the widest thing
 *   on him: what has to fit beside a neighbour's;
 * - `side`: how far out he comes at belt height, arms and all, sat in the
 *   clip;
 * - `lap`: the line a belt takes round him at belt height (`BELT_OVER_HIP_M`)
 *   on a seat cut for him, metres out from his hip bone at each of
 *   `LAP_OUTLINE_DEGREES` (his side round to his middle): his hips and his
 *   belly, with his arms left out, for his paws lie on it.
 *
 * Read off the shipped models: `apps/client/src/scene/clips/seatFit.test.ts`
 * measures them and fails when a model and this table disagree. The bodies
 * differ by a hand's width: the Boss's fur stands well off his back, the
 * Meter Man is slim.
 */

import type { CharacterId } from '../characters.js';

/** The backrest's lean back, run over rise (about seven degrees). */
export const SEAT_BACK_LEAN = 0.12;

/** A lap belt's height over the hip bone, where it meets his belly. */
export const BELT_OVER_HIP_M = 0.1;

/** The angles `SeatBody.lap` is measured at, degrees: 0 at his side, 90 straight ahead. */
export const LAP_OUTLINE_DEGREES = [0, 15, 30, 45, 60, 75, 90] as const;

export interface SeatBody {
  readonly back: number;
  readonly head: number;
  readonly side: number;
  readonly lap: readonly number[];
}

export const SEAT_BODY: Readonly<Partial<Record<CharacterId, SeatBody>>> = {
  boss: {
    back: 0.252,
    head: 0.327,
    side: 0.227,
    lap: [0.145, 0.138, 0.126, 0.104, 0.118, 0.128, 0.135],
  },
  billpayer: {
    back: 0.209,
    head: 0.301,
    side: 0.234,
    lap: [0.115, 0.093, 0, 0.074, 0.057, 0.094, 0.091],
  },
  freeloader: { back: 0.189, head: 0.279, side: 0.205, lap: [0, 0, 0, 0.062, 0, 0, 0.064] },
  bosslady: {
    back: 0.196,
    head: 0.272,
    side: 0.166,
    lap: [0.089, 0, 0, 0.044, 0.053, 0.066, 0.075],
  },
  landlord: {
    back: 0.252,
    head: 0.266,
    side: 0.213,
    lap: [0.179, 0.158, 0.117, 0.095, 0.097, 0.108, 0.135],
  },
  cryptodegen: {
    back: 0.192,
    head: 0.245,
    side: 0.156,
    lap: [0.121, 0.114, 0.103, 0.108, 0.092, 0.103, 0],
  },
  nightowl: {
    back: 0.214,
    head: 0.268,
    side: 0.203,
    lap: [0, 0.109, 0.124, 0.106, 0.088, 0.085, 0],
  },
  gymbro: {
    back: 0.236,
    head: 0.249,
    side: 0.217,
    lap: [0.118, 0.116, 0.111, 0.085, 0.098, 0.093, 0.093],
  },
  rider: {
    back: 0.16,
    head: 0.244,
    side: 0.19,
    lap: [0.098, 0.093, 0.088, 0.063, 0.077, 0.063, 0.095],
  },
  shopkeeper: {
    back: 0.246,
    head: 0.348,
    side: 0.192,
    lap: [0.132, 0.104, 0.127, 0.113, 0.097, 0, 0.091],
  },
  cook: {
    back: 0.242,
    head: 0.287,
    side: 0.197,
    lap: [0.126, 0.117, 0.104, 0.097, 0.093, 0.098, 0.1],
  },
  server: {
    back: 0.241,
    head: 0.348,
    side: 0.215,
    lap: [0.117, 0.102, 0.088, 0.08, 0, 0.093, 0.1],
  },
  caretaker: {
    back: 0.206,
    head: 0.35,
    side: 0.213,
    lap: [0.122, 0.115, 0.101, 0.089, 0.085, 0, 0.094],
  },
  meterreader: {
    back: 0.133,
    head: 0.248,
    side: 0.185,
    lap: [0.12, 0.101, 0.09, 0.086, 0.072, 0.084, 0],
  },
  nurse: {
    back: 0.154,
    head: 0.248,
    side: 0.156,
    lap: [0.078, 0.077, 0.085, 0.077, 0.07, 0.072, 0.08],
  },
  student: { back: 0.196, head: 0.273, side: 0.166, lap: [0.09, 0, 0, 0.044, 0.053, 0.066, 0.075] },
  influencer: {
    back: 0.234,
    head: 0.266,
    side: 0.217,
    lap: [0.115, 0.102, 0.097, 0.097, 0.088, 0.104, 0.072],
  },
  musician: {
    back: 0.154,
    head: 0.285,
    side: 0.196,
    lap: [0.113, 0.109, 0.065, 0.059, 0.059, 0.046, 0.059],
  },
  techbro: {
    back: 0.154,
    head: 0.261,
    side: 0.187,
    lap: [0.103, 0.085, 0.04, 0.062, 0.054, 0, 0.05],
  },
  banker: {
    back: 0.174,
    head: 0.242,
    side: 0.184,
    lap: [0.096, 0.084, 0.08, 0.077, 0.077, 0.072, 0.087],
  },
};

/** A body with no model of its own wears the stand-in's, which sits like the middle of the cast. */
export const SEAT_BODY_DEFAULT: SeatBody = {
  back: 0.206,
  head: 0.272,
  side: 0.197,
  lap: [0.112, 0.108, 0.096, 0.082, 0.08, 0.085, 0.085],
};

/** How his body meets a seat. */
export function seatBody(who: CharacterId): SeatBody {
  return SEAT_BODY[who] ?? SEAT_BODY_DEFAULT;
}

/** The heights over his hip bone, metres, that `SEAT_SPINE` is read at. */
export const SPINE_HEIGHTS_M = [
  -0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.42, 0.5,
] as const;

/**
 * The line of his back, sat straight: metres behind his hip bone at each of
 * `SPINE_HEIGHTS_M`, down the middle of him with his tail left out; the last
 * two are the back of his head, which a high backrest meets. It is
 * what a backrest meets when he leans back on it (`reclineFor`), and it is
 * sliced from the shipped models by `seatFit.test.ts`. A nought is where the
 * root of his tail is all there is of his back.
 */
export const SEAT_SPINE: Readonly<Partial<Record<CharacterId, readonly number[]>>> = {
  boss: [0.136, 0.149, 0.15, 0.16, 0.16, 0.166, 0.161, 0.172, 0.246, 0.286, 0.308],
  billpayer: [0.12, 0.114, 0.122, 0.133, 0.131, 0.149, 0.167, 0.183, 0.23, 0.259, 0.245],
  freeloader: [0.102, 0.106, 0.103, 0.106, 0.109, 0.108, 0.11, 0.143, 0.193, 0.236, 0.24],
  bosslady: [0.095, 0.097, 0.105, 0.101, 0.102, 0.109, 0.107, 0.164, 0.225, 0.234, 0.199],
  landlord: [0.15, 0.136, 0, 0, 0.151, 0.152, 0.158, 0.168, 0.212, 0.278, 0.277],
  cryptodegen: [0.12, 0.097, 0.09, 0.097, 0.098, 0.104, 0.161, 0.164, 0.181, 0.225, 0.209],
  nightowl: [0.176, 0.137, 0.125, 0.126, 0.132, 0.139, 0.193, 0.228, 0.252, 0.258, 0.233],
  gymbro: [0.035, 0.049, 0.057, 0.092, 0.119, 0.131, 0.135, 0.211, 0.269, 0.248, 0.194],
  rider: [0.114, 0.095, 0.104, 0.102, 0.109, 0.118, 0.118, 0.139, 0.173, 0.21, 0.208],
  shopkeeper: [0, 0.109, 0.111, 0.113, 0.123, 0.126, 0.126, 0.14, 0.231, 0.284, 0.302],
  cook: [0.12, 0.112, 0.112, 0.114, 0.113, 0.111, 0.146, 0.174, 0.204, 0.196, 0.193],
  server: [0.091, 0.116, 0.12, 0.129, 0.135, 0.143, 0.149, 0.215, 0.269, 0.29, 0.283],
  caretaker: [0.111, 0.107, 0.104, 0.112, 0.113, 0.105, 0.107, 0.169, 0.228, 0.254, 0.236],
  meterreader: [0.094, 0.085, 0.095, 0.101, 0.098, 0.098, 0.103, 0.1, 0.147, 0.17, 0.191],
  nurse: [0.083, 0.087, 0.088, 0.087, 0.089, 0.098, 0.093, 0.101, 0.179, 0.204, 0.177],
  student: [0.096, 0.097, 0.105, 0.101, 0.103, 0.109, 0.107, 0.163, 0.225, 0.237, 0.201],
  influencer: [0.084, 0.117, 0.128, 0.117, 0.135, 0.187, 0.211, 0.153, 0.274, 0.229, 0.215],
  musician: [0.107, 0.099, 0.11, 0.114, 0.115, 0.118, 0.118, 0.113, 0.157, 0.187, 0.211],
  techbro: [0.102, 0.099, 0.107, 0.104, 0.108, 0.118, 0.124, 0.155, 0.174, 0.204, 0.187],
  banker: [0.065, 0.071, 0.074, 0.078, 0.084, 0.094, 0.098, 0.103, 0.186, 0.225, 0.198],
};

const SPINE_DEFAULT: readonly number[] = [
  0.102, 0.097, 0.096, 0.102, 0.112, 0.118, 0.126, 0.164, 0.225, 0.236, 0.225,
];

export function seatSpine(who: CharacterId): readonly number[] {
  return SEAT_SPINE[who] ?? SPINE_DEFAULT;
}

/** How far his seat and the small of his back reach behind his hip bone. */
export function seatOfBack(who: CharacterId): number {
  return Math.max(...seatSpine(who).slice(0, 4));
}

/**
 * How wide he is beside his hip where he meets the seat, metres each side,
 * leant back with his thighs forward: a paw comes down just past it. (`lap` is
 * his outline at a belt's height, sat straight.)
 */
export const SEAT_SIDE: Readonly<Partial<Record<CharacterId, number>>> = {
  boss: 0.225,
  billpayer: 0.166,
  freeloader: 0.174,
  bosslady: 0.128,
  landlord: 0.236,
  cryptodegen: 0.179,
  nightowl: 0.166,
  gymbro: 0.138,
  rider: 0.143,
  shopkeeper: 0.209,
  cook: 0.168,
  server: 0.176,
  caretaker: 0.18,
  meterreader: 0.197,
  nurse: 0.169,
  student: 0.129,
  influencer: 0.174,
  musician: 0.151,
  techbro: 0.16,
  banker: 0.157,
};

export function seatSide(who: CharacterId): number {
  return SEAT_SIDE[who] ?? 0.175;
}
