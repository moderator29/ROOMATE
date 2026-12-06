/**
 * Codes the server has minted and is willing to open a house under.
 *
 * Why this exists: `POST /rooms` is rate limited per address, but it is not
 * the only way to make a room. A client can reach Colyseus's matchmaker
 * directly, and `joinOrCreate` with a code that nobody holds creates a house
 * under it. Measured against the running server: eight varied codes in eight
 * requests produced eight live houses, with the per-address create limit
 * never consulted. The room cap bounds that at 250 houses, each running a
 * 20 Hz simulation, after which `onCreate` turns real players away with "the
 * building is full" — a denial of service costing one script and a second.
 *
 * So the room now refuses to be created under a code the server did not mint
 * for somebody. `POST /rooms` reserves a code; `HouseRoom.onCreate` claims
 * it; a claim succeeds once. Joining an existing house never reaches
 * `onCreate`, so this is invisible to every honest path.
 *
 * Pure except for the one module-level map, and the clock is injected, so
 * the whole thing is testable without a server or a timer. A reservation is
 * held in this process only: a second server process would mint codes its
 * neighbour would refuse, which is why `docs/TODO.md` records that going
 * multi-process means moving this into Colyseus's presence store.
 */

/**
 * How long a minted code stays claimable. It only has to cover the gap
 * between `POST /rooms` reserving and `matchMaker.createRoom` running, which
 * is microseconds; a minute is slack for a slow event loop, and it is short
 * enough that a code leaked from a log is useless by the time it is read.
 */
export const RESERVATION_TTL_MS = 60_000;

/** Reserved codes, each with the time it was minted. */
const held = new Map<string, number>();

/** Mark a code as one this server has just handed out. */
export function reserve(code: string, now: number): void {
  held.set(code, now);
}

/**
 * Spend a reservation. True once per reserved code, then false: two houses
 * must never open under one code, however the second request arrives.
 */
export function claim(code: string, now: number): boolean {
  const at = held.get(code);
  if (at === undefined) return false;
  held.delete(code);
  // An expired reservation is spent rather than left to rot, so a stale code
  // cannot be claimed later by someone who read it off an old response.
  return now - at <= RESERVATION_TTL_MS;
}

/**
 * Give back a code whose house failed to open, so a crash in `createRoom`
 * does not leak the reservation until it expires.
 */
export function release(code: string): void {
  held.delete(code);
}

/** Drop reservations nobody claimed, so the map cannot grow for ever. */
export function sweepReservations(now: number): void {
  for (const [code, at] of held) {
    if (now - at > RESERVATION_TTL_MS) held.delete(code);
  }
}

/** For tests only: how many reservations are outstanding. */
export function reservationCount(): number {
  return held.size;
}
