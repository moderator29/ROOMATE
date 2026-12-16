/** A film 2 shot's lens field, keyed like its camera (`FilmKey.fov`). */

/**
 * The wide lens's field at a moment: eased between the keys that set one,
 * held from the last that did. `null` when no key sets a field.
 */
export function keyFov(
  keys: readonly { readonly t: number; readonly fov?: number }[] | undefined,
  s: number,
): number | null {
  const set = (keys ?? []).filter((k) => k.fov !== undefined);
  const first = set[0];
  if (first?.fov === undefined) return null;
  if (s <= first.t) return first.fov;
  for (let i = 0; i < set.length - 1; i += 1) {
    const a = set[i];
    const b = set[i + 1];
    if (a?.fov === undefined || b?.fov === undefined || s > b.t) continue;
    const k = (s - a.t) / Math.max(1e-6, b.t - a.t);
    return a.fov + (b.fov - a.fov) * k * k * (3 - 2 * k);
  }
  return set.at(-1)?.fov ?? null;
}
