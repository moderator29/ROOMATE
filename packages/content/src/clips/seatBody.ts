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
 * - `lap`: his lap's outline at belt height (`BELT_OVER_HIP_M`), metres
 *   out from his hip bone at each of `LAP_OUTLINE_DEGREES` (his side round
 *   to his middle): his hips, the tops of his thighs, his belly. A lap belt
 *   is drawn over it, bridging the dip between his thighs.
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
  readonly lap: readonly number[];
}

export const SEAT_BODY: Readonly<Partial<Record<CharacterId, SeatBody>>> = {
  boss: { back: 0.252, head: 0.327, lap: [0.227, 0.255, 0.313, 0.31, 0.201, 0.125, 0.135] },
  billpayer: { back: 0.209, head: 0.301, lap: [0.234, 0.238, 0.271, 0.256, 0, 0.096, 0.104] },
  freeloader: { back: 0.189, head: 0.279, lap: [0.205, 0.22, 0.268, 0.251, 0.069, 0, 0.085] },
  bosslady: { back: 0.196, head: 0.272, lap: [0.166, 0.174, 0.198, 0.218, 0.056, 0.077, 0.085] },
  landlord: { back: 0.252, head: 0.266, lap: [0.213, 0.272, 0.341, 0.327, 0.097, 0.109, 0.142] },
  cryptodegen: { back: 0.192, head: 0.245, lap: [0.156, 0.206, 0.238, 0.269, 0.102, 0, 0.109] },
  nightowl: { back: 0.214, head: 0.268, lap: [0.203, 0.221, 0.244, 0.227, 0.109, 0.1, 0] },
  gymbro: { back: 0.236, head: 0.249, lap: [0.217, 0.234, 0.252, 0, 0, 0.095, 0.096] },
  rider: { back: 0.16, head: 0.244, lap: [0.19, 0.213, 0.236, 0.263, 0.092, 0, 0.106] },
  shopkeeper: { back: 0.246, head: 0.348, lap: [0.192, 0.229, 0.276, 0.308, 0.264, 0, 0.106] },
  cook: { back: 0.242, head: 0.287, lap: [0.197, 0.217, 0.24, 0.235, 0.103, 0.097, 0.099] },
  server: { back: 0.241, head: 0.348, lap: [0.215, 0.233, 0.248, 0.232, 0.07, 0, 0.103] },
  caretaker: { back: 0.206, head: 0.35, lap: [0.213, 0.239, 0.267, 0.259, 0.105, 0, 0.115] },
  meterreader: { back: 0.133, head: 0.248, lap: [0.185, 0.213, 0.27, 0.263, 0.085, 0.106, 0] },
  nurse: { back: 0.154, head: 0.248, lap: [0.156, 0.178, 0.193, 0.241, 0.09, 0.098, 0.102] },
  student: { back: 0.196, head: 0.273, lap: [0.166, 0.174, 0.199, 0.218, 0.056, 0.077, 0.085] },
  influencer: { back: 0.234, head: 0.266, lap: [0.217, 0.229, 0.24, 0.175, 0.086, 0.108, 0.076] },
  musician: { back: 0.154, head: 0.285, lap: [0.196, 0.225, 0.23, 0.247, 0.077, 0.077, 0.076] },
  techbro: { back: 0.154, head: 0.261, lap: [0.187, 0.203, 0.238, 0.239, 0.072, 0.082, 0.07] },
  banker: { back: 0.174, head: 0.242, lap: [0.184, 0.198, 0.224, 0.246, 0.093, 0.088, 0.098] },
};

/** A body with no model of its own wears the stand-in's, which sits like the middle of the cast. */
export const SEAT_BODY_DEFAULT: SeatBody = {
  back: 0.206,
  head: 0.272,
  lap: [0.197, 0.221, 0.244, 0.247, 0.09, 0.088, 0.099],
};

/** How his body meets a seat. */
export function seatBody(who: CharacterId): SeatBody {
  return SEAT_BODY[who] ?? SEAT_BODY_DEFAULT;
}

/** The heights over his hip bone, metres, that `SEAT_SPINE` is read at. */
export const SPINE_HEIGHTS_M = [-0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35] as const;

/**
 * The line of his back, sat straight: metres behind his hip bone at each of
 * `SPINE_HEIGHTS_M`, down the middle of him with his tail left out. It is
 * what a backrest meets when he leans back on it (`reclineFor`), and it is
 * sliced from the shipped models by `seatFit.test.ts`. A nought is where the
 * root of his tail is all there is of his back.
 */
export const SEAT_SPINE: Readonly<Partial<Record<CharacterId, readonly number[]>>> = {
  boss: [0.136, 0.149, 0.15, 0.16, 0.16, 0.166, 0.161, 0.172, 0.246],
  billpayer: [0.12, 0.114, 0.122, 0.133, 0.131, 0.149, 0.167, 0.183, 0.23],
  freeloader: [0.102, 0.106, 0.103, 0.106, 0.109, 0.108, 0.11, 0.143, 0.193],
  bosslady: [0.095, 0.097, 0.105, 0.101, 0.102, 0.109, 0.107, 0.164, 0.225],
  landlord: [0.153, 0, 0, 0, 0.151, 0.152, 0.158, 0.168, 0.212],
  cryptodegen: [0.12, 0.097, 0.09, 0.097, 0.098, 0.104, 0.161, 0.164, 0.181],
  nightowl: [0.176, 0.137, 0.125, 0.126, 0.132, 0.139, 0.193, 0.228, 0.252],
  gymbro: [0.035, 0.049, 0.057, 0.092, 0.119, 0.131, 0.135, 0.211, 0.269],
  rider: [0.114, 0.095, 0.104, 0.102, 0.109, 0.118, 0.118, 0.139, 0.173],
  shopkeeper: [0, 0.109, 0.111, 0.113, 0.123, 0.126, 0.126, 0.14, 0.231],
  cook: [0.12, 0.112, 0.112, 0.114, 0.113, 0.111, 0.146, 0.174, 0.204],
  server: [0.091, 0.116, 0.12, 0.129, 0.135, 0.143, 0.149, 0.215, 0.269],
  caretaker: [0.111, 0.107, 0.104, 0.112, 0.113, 0.105, 0.107, 0.169, 0.228],
  meterreader: [0.094, 0.085, 0.095, 0.101, 0.098, 0.098, 0.103, 0.1, 0.147],
  nurse: [0.083, 0.087, 0.088, 0.087, 0.089, 0.098, 0.093, 0.101, 0.179],
  student: [0.096, 0.097, 0.105, 0.101, 0.103, 0.109, 0.107, 0.163, 0.225],
  influencer: [0.084, 0.117, 0.128, 0.117, 0.135, 0.187, 0.211, 0.153, 0.274],
  musician: [0.107, 0.099, 0.11, 0.114, 0.115, 0.118, 0.118, 0.113, 0.157],
  techbro: [0.102, 0.099, 0.107, 0.104, 0.108, 0.118, 0.124, 0.155, 0.174],
  banker: [0.065, 0.071, 0.074, 0.078, 0.084, 0.094, 0.098, 0.103, 0.186],
};

const SPINE_DEFAULT: readonly number[] = [
  0.102, 0.097, 0.096, 0.102, 0.112, 0.118, 0.126, 0.164, 0.225,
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
