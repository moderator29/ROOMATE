/**
 * Where every character in the scene stands, this frame: the one list a
 * vehicle checks its corridor against (DECISIONS 92611891, `yield.ts`).
 *
 * Each kind of character reports itself under its own key every frame: the
 * player, each remote player, the crowd, each staged cast. A source that
 * goes away forgets itself. Traffic and the driven car read the whole list.
 * Plain module state, no React: it is written and read inside `useFrame`.
 */

import { useEffect, useId } from 'react';

export interface CharacterSpot {
  readonly x: number;
  readonly z: number;
  /** Set for one keeping a lane of their own, a raccoon on a bike: see `yield.ts`. */
  readonly facing?: number;
}

const sources = new Map<string, readonly CharacterSpot[]>();
const gathered: CharacterSpot[] = [];
let stale = true;

/** Where this source's characters are now. Replaces what it said before. */
export function reportCharacters(source: string, spots: readonly CharacterSpot[]): void {
  sources.set(source, spots);
  stale = true;
}

/** This source has gone: its characters are no longer anywhere. */
export function forgetCharacters(source: string): void {
  sources.delete(source);
  stale = true;
}

/** Every character reported, from every source. Shared: read, do not keep. */
export function characterSpots(): readonly CharacterSpot[] {
  if (stale) {
    gathered.length = 0;
    for (const spots of sources.values()) {
      for (const spot of spots) gathered.push(spot);
    }
    stale = false;
  }
  return gathered;
}

/**
 * The characters reported by one kind of source (`staged`, `player`, …),
 * written into `out`. For the crowd, which steps round the cast playing a
 * scene but must not step round itself.
 */
export function spotsOfKind(kind: string, out: CharacterSpot[]): CharacterSpot[] {
  out.length = 0;
  const prefix = `${kind}:`;
  for (const [key, spots] of sources) {
    if (!key.startsWith(prefix)) continue;
    for (const spot of spots) out.push(spot);
  }
  return out;
}

/**
 * Every character but those one source reported, written into `out`: for
 * the bikes, which stop for everybody else but must not stop for themselves.
 */
export function spotsExcept(source: string, out: CharacterSpot[]): CharacterSpot[] {
  out.length = 0;
  for (const [key, spots] of sources) {
    if (key === source) continue;
    for (const spot of spots) out.push(spot);
  }
  return out;
}

/** A key of this component's own for reporting under, forgotten when it unmounts. */
export function useCharacterSource(kind: string): string {
  const id = useId();
  const key = `${kind}:${id}`;
  useEffect(() => () => forgetCharacters(key), [key]);
  return key;
}
