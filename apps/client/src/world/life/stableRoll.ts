/**
 * A stable number in [0, 1) from a string, well mixed: keys that differ in
 * one last character ("washing-3", "washing-4") land far apart.
 *
 * `hashUnit` (FNV-1a) is cheap but barely moves its high bits for a change
 * at the end of a key, so every garment on a line came out the same colour
 * and width. This is the same hash run through a murmur-style finaliser.
 * Drawing only: not the sim's dice.
 */
export function stableRoll(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}
