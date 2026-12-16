/**
 * A sliding-window counter per key, in this copy of the route's memory.
 *
 * The first line of defence and the cheap one: it stops a burst from one
 * address before a database call is made. It is per running copy, so the
 * limits that must hold everywhere (codes sent to an address, wrong tries on
 * a code) are counted in the database instead (`ports.ts`, `CodeStore`).
 */

export interface Limiter {
  /** Counts one hit. Null when allowed, or the seconds until one would be. */
  hit(key: string): number | null;
}

export function createLimiter(max: number, windowMs: number, now: () => number): Limiter {
  const hits = new Map<string, number[]>();
  let sweptAt = now();
  return {
    hit(key: string): number | null {
      const at = now();
      if (at - sweptAt > windowMs) {
        for (const [k, list] of hits) {
          if (list.every((t) => at - t >= windowMs)) hits.delete(k);
        }
        sweptAt = at;
      }
      const recent = (hits.get(key) ?? []).filter((t) => at - t < windowMs);
      if (recent.length >= max) {
        const oldest = recent[0] ?? at;
        hits.set(key, recent);
        return Math.max(1, Math.ceil((oldest + windowMs - at) / 1000));
      }
      recent.push(at);
      hits.set(key, recent);
      return null;
    },
  };
}
