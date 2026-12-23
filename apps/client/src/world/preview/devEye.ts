/**
 * Dev only: `?eye=x,y,z&look=x,y,z` stands a review page's camera anywhere,
 * close enough to see how somebody sits. The crowd's full bodies are the ones
 * nearest it.
 */
export function devEye(): {
  readonly eye: readonly [number, number, number];
  readonly at: readonly [number, number, number];
} | null {
  if (typeof window === 'undefined') return null;
  const query = new URLSearchParams(window.location.search);
  const point = (name: string): readonly [number, number, number] | null => {
    const [x, y, z] = (query.get(name) ?? '').split(',').map(Number);
    const all = [x, y, z].every(Number.isFinite);
    return x === undefined || y === undefined || z === undefined || !all ? null : [x, y, z];
  };
  const [eye, at] = [point('eye'), point('look')];
  return eye === null || at === null ? null : { eye, at };
}
