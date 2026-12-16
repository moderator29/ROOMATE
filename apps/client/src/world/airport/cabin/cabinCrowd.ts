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

import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX } from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';

/** A steady hash of a seat, 0 to 1. */
function seatRoll(row: number, seat: number): number {
  let h = (row * 2654435761 + seat * 40503 + 17) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Where a crowd sitter goes on a seat: over the cushion's middle, facing the nose. */
function seatSpot(row: number, seat: number): { x: number; z: number } {
  return { x: cabinSeatX(seat), z: cabinRowZ(row) + C.crowdSitForward };
}

/** The crowd's passengers for this flight; `free` is the player's seat. */
export function cabinCrowd(
  free: { readonly row: number; readonly seat: number } | null,
): CrowdPerson[] {
  const taken = new Set<string>();
  for (const [r, s] of C.passengers) taken.add(`${String(r)}:${String(s)}`);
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
  return seats.flatMap(({ row, seat }, index): CrowdPerson[] => {
    const look = looks[index]?.look;
    if (look === undefined) return [];
    const at = seatSpot(row, seat);
    return [
      {
        id: `flight-${String(row)}-${String(seat)}`,
        index,
        tier: 'middle',
        x: at.x,
        z: at.z,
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
}
