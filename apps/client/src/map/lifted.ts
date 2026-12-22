/**
 * Which mist parts as the map opens.
 *
 * The map remembers which districts were shut the last time this player
 * looked. One that was shut then and is open now has its mist lift in front
 * of them, once. A first look remembers and shows nothing: nothing changed.
 */

const KEY = 'roomate.map.shut.v1';

function read(): readonly string[] {
  try {
    const kept: unknown = JSON.parse(globalThis.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** The districts that opened since the last look; the look is remembered as it is taken. */
export function openedSince(
  districts: readonly { readonly id: string; readonly state: string }[],
): readonly string[] {
  const before = read();
  try {
    globalThis.localStorage.setItem(
      KEY,
      JSON.stringify(districts.filter(({ state }) => state !== 'open').map(({ id }) => id)),
    );
  } catch {
    /* A private window forgets: the mist simply does not lift there. */
  }
  return districts
    .filter(({ id, state }) => state === 'open' && before.includes(id))
    .map(({ id }) => id);
}
