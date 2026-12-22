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
  boss: { back: 0.304, head: 0.394, lap: [0.246, 0.328, 0.378, 0.374, 0.247, 0.211, 0.238] },
  billpayer: { back: 0.252, head: 0.363, lap: [0.303, 0.295, 0.358, 0.342, 0.0, 0.162, 0.172] },
  freeloader: { back: 0.228, head: 0.337, lap: [0.251, 0.278, 0.355, 0.336, 0.241, 0.0, 0.142] },
  bosslady: { back: 0.236, head: 0.329, lap: [0.204, 0.221, 0.244, 0.278, 0.09, 0.119, 0.13] },
  landlord: { back: 0.304, head: 0.321, lap: [0.274, 0.336, 0.415, 0.404, 0.174, 0.191, 0.24] },
  cryptodegen: { back: 0.231, head: 0.295, lap: [0.164, 0.272, 0.296, 0.342, 0.236, 0.153, 0.173] },
  nightowl: { back: 0.261, head: 0.323, lap: [0.25, 0.279, 0.296, 0.304, 0.147, 0.153, 0.166] },
  gymbro: { back: 0.286, head: 0.308, lap: [0.266, 0.293, 0.318, 0.293, 0.277, 0.158, 0.156] },
  rider: { back: 0.193, head: 0.294, lap: [0.239, 0.268, 0.294, 0.335, 0.281, 0.0, 0.174] },
  shopkeeper: { back: 0.297, head: 0.419, lap: [0.202, 0.279, 0.335, 0.371, 0.322, 0.162, 0.164] },
  cook: { back: 0.287, head: 0.317, lap: [0.261, 0.274, 0.301, 0.285, 0.191, 0.176, 0.164] },
  server: { back: 0.291, head: 0.419, lap: [0.279, 0.295, 0.312, 0.307, 0.132, 0.0, 0.176] },
  caretaker: { back: 0.249, head: 0.422, lap: [0.268, 0.304, 0.332, 0.327, 0.233, 0.162, 0.185] },
  meterreader: { back: 0.16, head: 0.299, lap: [0.232, 0.264, 0.328, 0.324, 0.24, 0.18, 0.0] },
  nurse: { back: 0.186, head: 0.302, lap: [0.179, 0.21, 0.239, 0.301, 0.141, 0.145, 0.155] },
  student: { back: 0.237, head: 0.329, lap: [0.204, 0.221, 0.244, 0.278, 0.09, 0.119, 0.13] },
  influencer: { back: 0.282, head: 0.321, lap: [0.276, 0.3, 0.299, 0.273, 0.133, 0.168, 0.119] },
  musician: { back: 0.186, head: 0.346, lap: [0.256, 0.283, 0.281, 0.313, 0.126, 0.121, 0.123] },
  techbro: { back: 0.186, head: 0.315, lap: [0.226, 0.251, 0.312, 0.323, 0.118, 0.113, 0.112] },
  banker: { back: 0.21, head: 0.292, lap: [0.215, 0.244, 0.281, 0.311, 0.145, 0.142, 0.16] },
};

/** A body with no model of its own wears the stand-in's, which sits like the middle of the cast. */
export const SEAT_BODY_DEFAULT: SeatBody = {
  back: 0.25,
  head: 0.35,
  lap: [0.26, 0.29, 0.33, 0.34, 0.24, 0.16, 0.17],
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
 * sliced from the shipped models by `seatFit.test.ts`.
 */
export const SEAT_SPINE: Readonly<Partial<Record<CharacterId, readonly number[]>>> = {
  boss: [0.242, 0.237, 0.242, 0.252, 0.255, 0.265, 0.25, 0.234, 0.222],
  billpayer: [0.175, 0.165, 0.158, 0.175, 0.189, 0.2, 0.21, 0.212, 0.219],
  freeloader: [0.113, 0.128, 0.127, 0.13, 0.133, 0.166, 0.164, 0.153, 0.134],
  bosslady: [0.097, 0.111, 0.113, 0.124, 0.138, 0.15, 0.149, 0.136, 0.183],
  landlord: [0.227, 0.213, 0.219, 0.221, 0.245, 0.248, 0.248, 0.246, 0.24],
  cryptodegen: [0.143, 0.152, 0.136, 0.15, 0.14, 0.146, 0.152, 0.208, 0.207],
  nightowl: [0.186, 0.21, 0.186, 0.181, 0.185, 0.187, 0.184, 0.244, 0.279],
  gymbro: [0.057, 0.074, 0.085, 0.128, 0.17, 0.188, 0.19, 0.177, 0.228],
  rider: [0.128, 0.132, 0.131, 0.147, 0.159, 0.168, 0.174, 0.16, 0.175],
  shopkeeper: [0.0, 0.169, 0.165, 0.174, 0.183, 0.192, 0.192, 0.179, 0.144],
  cook: [0.127, 0.136, 0.137, 0.15, 0.163, 0.167, 0.16, 0.187, 0.207],
  server: [0.185, 0.171, 0.166, 0.178, 0.19, 0.21, 0.199, 0.193, 0.25],
  caretaker: [0.121, 0.138, 0.137, 0.146, 0.167, 0.165, 0.158, 0.138, 0.187],
  meterreader: [0.1, 0.11, 0.116, 0.123, 0.143, 0.152, 0.153, 0.148, 0.133],
  nurse: [0.098, 0.111, 0.116, 0.119, 0.124, 0.132, 0.138, 0.126, 0.111],
  student: [0.098, 0.112, 0.114, 0.125, 0.138, 0.15, 0.15, 0.136, 0.182],
  influencer: [0.143, 0.181, 0.197, 0.169, 0.186, 0.2, 0.256, 0.276, 0.179],
  musician: [0.133, 0.134, 0.139, 0.147, 0.153, 0.176, 0.171, 0.17, 0.142],
  techbro: [0.108, 0.119, 0.123, 0.137, 0.155, 0.17, 0.173, 0.167, 0.199],
  banker: [0.096, 0.102, 0.107, 0.111, 0.12, 0.132, 0.141, 0.138, 0.123],
};

const SPINE_DEFAULT: readonly number[] = [0.13, 0.13, 0.14, 0.15, 0.16, 0.18, 0.18, 0.18, 0.21];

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
  boss: 0.256,
  billpayer: 0.215,
  freeloader: 0.213,
  bosslady: 0.157,
  landlord: 0.304,
  cryptodegen: 0.203,
  nightowl: 0.204,
  gymbro: 0.169,
  rider: 0.18,
  shopkeeper: 0.238,
  cook: 0.222,
  server: 0.229,
  caretaker: 0.227,
  meterreader: 0.247,
  nurse: 0.194,
  student: 0.158,
  influencer: 0.221,
  musician: 0.197,
  techbro: 0.193,
  banker: 0.184,
};

export function seatSide(who: CharacterId): number {
  return SEAT_SIDE[who] ?? 0.21;
}
