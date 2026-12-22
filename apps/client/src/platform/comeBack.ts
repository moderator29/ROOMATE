/**
 * A fresh page that opens where he stood.
 *
 * A file whose request hangs cannot be asked for again by the same page:
 * a second import joins the first and waits with it. Only a fresh page asks
 * anew. The day, his needs and his money are in their own saves already, so
 * the one thing carried over is the place he was going to.
 *
 * The note is for one page load, and is thrown away as it is read. A page
 * is only ever loaded again because he pressed for it, never by itself, and
 * a second one starts at home: there is no way round in circles.
 */

import { z } from 'zod';

const KEY = 'roomate.comeback.v1';
/** A note older than this is from another visit. */
const GOOD_FOR_MS = 5 * 60_000;

const spotSchema = z.object({
  place: z.string().min(1).max(200),
  landing: z.object({ x: z.number(), z: z.number(), facing: z.number() }),
  at: z.number(),
});

type Spot = Pick<z.infer<typeof spotSchema>, 'place' | 'landing'>;

function read(): Spot | null {
  if (typeof window === 'undefined') return null;
  try {
    const kept = window.sessionStorage.getItem(KEY);
    if (kept === null) return null;
    window.sessionStorage.removeItem(KEY);
    const spot = spotSchema.parse(JSON.parse(kept));
    return Date.now() - spot.at < GOOD_FOR_MS ? spot : null;
  } catch {
    /* Storage shut off, or a note nobody can read: he starts at home. */
    return null;
  }
}

let sent = read();

/** Where this page was asked to open, until he is there; null is home. */
export function sentBackTo(): Spot | null {
  return sent;
}

/** He is there: the next time in is an ordinary one. */
export function isBack(): void {
  sent = null;
}

/** Loads the page again and opens it at `spot`. */
export function comeBack({ place, landing }: Spot): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ place, landing, at: Date.now() }));
  } catch {
    /* Without storage it is still a fresh page, at home. */
  }
  window.location.reload();
}
