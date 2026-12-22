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
  boss: { back: 0.307, head: 0.407, lap: [0.259, 0.33, 0.38, 0.375, 0.248, 0.212, 0.239] },
  billpayer: { back: 0.258, head: 0.38, lap: [0.309, 0.3, 0.364, 0.348, 0.0, 0.165, 0.175] },
  freeloader: { back: 0.23, head: 0.343, lap: [0.251, 0.278, 0.355, 0.336, 0.241, 0.0, 0.142] },
  bosslady: { back: 0.238, head: 0.343, lap: [0.199, 0.214, 0.246, 0.28, 0.0, 0.12, 0.131] },
  landlord: { back: 0.306, head: 0.348, lap: [0.274, 0.336, 0.415, 0.404, 0.174, 0.191, 0.24] },
  cryptodegen: { back: 0.232, head: 0.312, lap: [0.164, 0.272, 0.296, 0.342, 0.236, 0.153, 0.173] },
  nightowl: { back: 0.26, head: 0.347, lap: [0.25, 0.279, 0.296, 0.304, 0.147, 0.153, 0.166] },
  gymbro: { back: 0.286, head: 0.333, lap: [0.266, 0.293, 0.318, 0.293, 0.277, 0.158, 0.156] },
  rider: { back: 0.195, head: 0.307, lap: [0.239, 0.269, 0.295, 0.336, 0.281, 0.0, 0.174] },
  shopkeeper: { back: 0.303, head: 0.433, lap: [0.207, 0.277, 0.342, 0.379, 0.329, 0.166, 0.168] },
  cook: { back: 0.287, head: 0.348, lap: [0.244, 0.273, 0.301, 0.285, 0.191, 0.176, 0.185] },
  server: { back: 0.297, head: 0.427, lap: [0.284, 0.3, 0.317, 0.313, 0.134, 0.172, 0.179] },
  caretaker: { back: 0.252, head: 0.428, lap: [0.271, 0.308, 0.336, 0.331, 0.236, 0.164, 0.187] },
  meterreader: { back: 0.161, head: 0.309, lap: [0.233, 0.264, 0.328, 0.324, 0.24, 0.18, 0.0] },
  nurse: { back: 0.187, head: 0.308, lap: [0.179, 0.21, 0.239, 0.301, 0.141, 0.145, 0.155] },
  student: { back: 0.239, head: 0.343, lap: [0.199, 0.215, 0.247, 0.281, 0.0, 0.12, 0.131] },
  influencer: { back: 0.283, head: 0.338, lap: [0.275, 0.3, 0.299, 0.273, 0.174, 0.168, 0.119] },
  musician: { back: 0.186, head: 0.358, lap: [0.256, 0.283, 0.281, 0.313, 0.126, 0.121, 0.123] },
  techbro: { back: 0.188, head: 0.328, lap: [0.227, 0.251, 0.313, 0.324, 0.119, 0.113, 0.112] },
  banker: { back: 0.213, head: 0.318, lap: [0.216, 0.245, 0.282, 0.312, 0.146, 0.143, 0.16] },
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
