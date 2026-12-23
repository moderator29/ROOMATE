/** The slip beside a finished take: the frozen build it was filmed on, and which writing of its shot. */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export interface Slip {
  readonly id: string;
  readonly build: string;
  readonly shot: string;
}

export const slipOf = (id: string, build: string, shot: string): Slip => ({ id, build, shot });

const beside = (take: string): string => take.replace(/\.mp4$/, '.json');

export function writeSlip(take: string, slip: Slip): void {
  writeFileSync(beside(take), `${JSON.stringify(slip, null, 2)}\n`);
}

/** Null for a take that has none. */
export function readSlip(take: string): Slip | null {
  const file = beside(take);
  if (!existsSync(file)) return null;
  const { id, build, shot } = JSON.parse(readFileSync(file, 'utf8')) as Partial<Slip>;
  if (id === undefined || build === undefined || shot === undefined)
    throw new Error(`${file} is not a take's slip`);
  return { id, build, shot };
}

/** What a film is made of, in a line a build: `3d9b52830: map-ride, taken`. */
export function builds(slips: readonly (Slip | null)[]): string[] {
  const by = new Map<string, Set<string>>();
  for (const slip of slips) {
    if (slip === null) continue;
    const ids = by.get(slip.build) ?? new Set<string>();
    by.set(slip.build, ids.add(slip.id));
  }
  return [...by].map(([build, ids]) => `${build.slice(0, 9)}: ${[...ids].join(', ')}`);
}
