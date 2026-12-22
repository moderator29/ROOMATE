/**
 * How many shaders the street may have, and the mistakes that double them.
 *
 * A phone builds every one the first time it is drawn with. How long that
 * takes on a phone has not been measured; that it is done once for each is
 * certain, so the number is what is kept down.
 */

import type { ShaderKey } from './shaderKeys.ts';

export interface StreetShader extends ShaderKey {
  /** The components whose meshes wear it, the most common first. Empty for shadows and passes. */
  readonly who: readonly string[];
}

/** On arrival at Fairlight Square, high quality, nine seconds after the card lifts. */
export const STREET_SHADERS = 127;

/** Different values of one count among shaders otherwise the same. */
function doubled(
  shaders: readonly StreetShader[],
  count: keyof ShaderKey['counts'],
): Map<string, Set<string>> {
  const seen = new Map<string, Set<string>>();
  for (const one of shaders) {
    const rest = Object.entries(one.counts).filter(([name]) => name !== count);
    const same = JSON.stringify([one.shader, one.added, one.switches, rest]);
    seen.set(same, (seen.get(same) ?? new Set()).add(one.counts[count] ?? 'none'));
  }
  return new Map([...seen].filter(([, values]) => values.size > 1));
}

/** What is wrong with a street's shaders, in words. Empty when nothing is. */
export function shaderFaults(shaders: readonly StreetShader[], budget: number): string[] {
  const faults: string[] = [];
  if (shaders.length > budget)
    faults.push(`${String(shaders.length)} shaders, over the ${String(budget)} allowed.`);
  const mirrored = shaders.filter((one) => one.counts['mirror size'] !== undefined);
  for (const [same, sizes] of doubled(mirrored, 'mirror size'))
    faults.push(`Built for mirrors of ${[...sizes].join(' and ')}, make them one size: ${same}`);
  const shadows = shaders.filter((one) => one.shader === 'depth');
  for (const lights of ['directional lights', 'point lights'] as const)
    for (const [same, numbers] of doubled(shadows, lights))
      faults.push(
        `A shadow built for ${[...numbers].join(' and ')} ${lights}, draw them all with the scene's own lights: ${same}`,
      );
  return faults;
}
