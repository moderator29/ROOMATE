/**
 * The rest of the passengers: the seats the named cast (`CabinPeople`) do
 * not fill, taken by the city's own people at the airline's load factor,
 * drawn by the street's crowd renderer (`Crowd`): the nearest few as full
 * models, everyone else as the baked far copy in one draw, all sat down.
 *
 * Seeded, so the same seats are taken every flight. The player's own seat,
 * the seats with a blanket left on them and the seats the cast are in stay
 * empty.
 */

import {
  AIRLINER_CABIN as C,
  FIGURE_HEIGHT_M,
  SEAT_BODY,
  SEAT_BODY_DEFAULT,
  cabinRowZ,
  cabinSeatX,
  seatBody,
  type CharacterId,
  type CrowdModelId,
} from '@roomate/content';
import { makeCitizens, type CitizenLook, type CrowdPerson } from '@roomate/sim';
import { castAvoiding } from '../../life/crowdCasting.ts';
import { CHARACTER_HEIGHT_M } from '../../../scene/normaliseCharacter.ts';

/** A steady hash of a seat, 0 to 1. */
function seatRoll(row: number, seat: number): number {
  let h = (row * 2654435761 + seat * 40503 + 17) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** A crowd passenger's name: his seat. */
function idOf(row: number, seat: number): string {
  return `flight-${String(row)}-${String(seat)}`;
}

/** Heads closer than this overlap: cheek fur may touch a neighbour's, no more. */
const CHEEK_M = 0.01;

/** A crowd figure's build as the seats measure one: the cast's own, or the middling body. */
export function crowdBuild(
  model: CrowdModelId,
  look: CitizenLook,
): { readonly back: number; readonly head: number } {
  const known = SEAT_BODY[model as CharacterId] ?? SEAT_BODY_DEFAULT;
  /* Drawn at the street's size (`CrowdNear`), as thick and wide as his girth. */
  const scale = (FIGURE_HEIGHT_M * look.height * look.girth) / CHARACTER_HEIGHT_M;
  return { back: known.back * scale, head: known.head * scale };
}

/** The crowd aboard, and who each of them is drawn as. */
export interface CabinCrowd {
  readonly people: readonly CrowdPerson[];
  readonly models: ReadonlyMap<string, CrowdModelId>;
}

export interface CabinSitter {
  readonly row: number;
  readonly seat: number;
  readonly who: CharacterId;
}

/**
 * The crowd's passengers for this flight. `free` is the player's seat;
 * `seated` is everybody a scene has put in a seat itself, over and above the
 * named passengers. Nobody is given a seat somebody is in, and nobody whose
 * head does not fit beside the neighbours already sat down: he waits for a
 * seat where it does.
 */
export function cabinCrowd(
  free: { readonly row: number; readonly seat: number } | null,
  seated: readonly CabinSitter[] = [],
): CabinCrowd {
  const taken = new Set<string>();
  const heads = new Map<string, number>();
  const named = [...C.passengers.map(([row, seat, who]) => ({ row, seat, who })), ...seated];
  for (const { row, seat, who } of named) {
    taken.add(`${String(row)}:${String(seat)}`);
    heads.set(`${String(row)}:${String(seat)}`, seatBody(who).head);
  }
  for (const [r, s] of C.blankets) taken.add(`${String(r)}:${String(s)}`);
  if (free !== null) taken.add(`${String(free.row)}:${String(free.seat)}`);
  const seats: { row: number; seat: number }[] = [];
  for (let row = 0; row < C.rows; row += 1) {
    for (let seat = 0; seat < 6; seat += 1) {
      if (taken.has(`${String(row)}:${String(seat)}`)) continue;
      /* The player squeezes along his own row's block: it stays clear. */
      if (free !== null && free.row === row && seat < 3 === free.seat < 3) continue;
      if (seatRoll(row, seat) < C.loadFactor) seats.push({ row, seat });
    }
  }
  const looks = makeCitizens(
    'flight-214',
    { ways: [], stations: [{ id: 'gate', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    seats.length,
  );
  const waiting = looks.map((person, index) => ({ look: person.look, index }));
  const models = new Map<string, CrowdModelId>();
  /* Nobody beside his double, or behind him. */
  const near = (row: number, seat: number): ReadonlySet<CrowdModelId> => {
    const out = new Set<CrowdModelId>();
    for (let r = row - 1; r <= row; r += 1) {
      for (let s = 0; s < 6; s += 1) {
        const model = s < 3 === seat < 3 ? models.get(idOf(r, s)) : undefined;
        if (model !== undefined) out.add(model);
      }
    }
    return out;
  };
  const people = seats.flatMap(({ row, seat }): CrowdPerson[] => {
    const beside = [seat - 1, seat + 1]
      .filter((other) => other >= 0 && other < 6 && other < 3 === seat < 3)
      .map((other) => heads.get(`${String(row)}:${String(other)}`) ?? 0);
    const room = C.seatWidth + CHEEK_M - Math.max(0, ...beside);
    const id = idOf(row, seat);
    const model = castAvoiding(id, undefined, near(row, seat));
    const pick = waiting.findIndex(({ look }) => crowdBuild(model, look).head <= room);
    const next = waiting[pick];
    if (next === undefined) return [];
    waiting.splice(pick, 1);
    const { look, index } = next;
    const body = crowdBuild(model, look);
    models.set(id, model);
    heads.set(`${String(row)}:${String(seat)}`, body.head);
    return [
      {
        id,
        index,
        tier: 'middle',
        x: cabinSeatX(seat),
        /* His back on the backrest, as the named passengers' (`cabinSitForward`). */
        z: cabinRowZ(row) + C.backFaceAhead + body.back,
        facing: 0,
        speed: 0,
        activity: 'sitting',
        look,
        workwear: null,
        seatY: C.cushionY,
        reason: null,
      },
    ];
  });
  return { people, models };
}
