/**
 * How each raccoon's body meets a seat when he sits in a seated clip,
 * measured from his hip bone in metres, so a seat can put every body where
 * it belongs rather than the reference body's numbers on everyone:
 *
 * - `back`: how far his back reaches behind his hip bone, against a
 *   backrest leaning back `SEAT_BACK_LEAN` (his back goes on the backrest,
 *   not through it or a hand's width off it);
 * - `beltHalf`: half the width of his hips at belt height
 *   (`BELT_OVER_HIP_M`), where a lap belt's straps come up past them;
 * - `beltFront`: how far ahead of his hip bone the front of his belly is at
 *   that height, where the buckle sits.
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

export interface SeatBody {
  readonly back: number;
  readonly beltHalf: number;
  readonly beltFront: number;
}

export const SEAT_BODY: Readonly<Partial<Record<CharacterId, SeatBody>>> = {
  boss: { back: 0.307, beltHalf: 0.311, beltFront: 0.239 },
  billpayer: { back: 0.258, beltHalf: 0.309, beltFront: 0.175 },
  freeloader: { back: 0.23, beltHalf: 0.26, beltFront: 0.142 },
  bosslady: { back: 0.238, beltHalf: 0.213, beltFront: 0.136 },
  landlord: { back: 0.306, beltHalf: 0.308, beltFront: 0.24 },
  cryptodegen: { back: 0.232, beltHalf: 0.241, beltFront: 0.188 },
  nightowl: { back: 0.26, beltHalf: 0.265, beltFront: 0.166 },
  gymbro: { back: 0.286, beltHalf: 0.279, beltFront: 0.175 },
  rider: { back: 0.195, beltHalf: 0.257, beltFront: 0.174 },
  shopkeeper: { back: 0.303, beltHalf: 0.262, beltFront: 0.168 },
  cook: { back: 0.287, beltHalf: 0.266, beltFront: 0.185 },
  server: { back: 0.297, beltHalf: 0.287, beltFront: 0.179 },
  caretaker: { back: 0.252, beltHalf: 0.286, beltFront: 0.187 },
  meterreader: { back: 0.161, beltHalf: 0.249, beltFront: 0.184 },
  nurse: { back: 0.187, beltHalf: 0.204, beltFront: 0.155 },
  student: { back: 0.239, beltHalf: 0.213, beltFront: 0.136 },
  influencer: { back: 0.283, beltHalf: 0.284, beltFront: 0.162 },
  musician: { back: 0.186, beltHalf: 0.273, beltFront: 0.123 },
  techbro: { back: 0.188, beltHalf: 0.247, beltFront: 0.112 },
  banker: { back: 0.213, beltHalf: 0.232, beltFront: 0.16 },
};

/** A body with no model of its own wears the stand-in's, which sits like the middle of the cast. */
export const SEAT_BODY_DEFAULT: SeatBody = { back: 0.25, beltHalf: 0.27, beltFront: 0.17 };

/** How his body meets a seat. */
export function seatBody(who: CharacterId): SeatBody {
  return SEAT_BODY[who] ?? SEAT_BODY_DEFAULT;
}
