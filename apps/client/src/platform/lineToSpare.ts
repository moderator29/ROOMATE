/**
 * Whether this visitor's line has room for something they have not asked for
 * yet. The one answer for the whole client: whatever is fetched ahead of its
 * need asks here first, so data saving and a slow line are never spent on a
 * guess. Safari says nothing about its line, and is taken to be fine.
 */

interface Line {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

const SLOW: readonly string[] = ['slow-2g', '2g', '3g'];

export function lineToSpare(
  line: Line | undefined = (navigator as Navigator & { readonly connection?: Line }).connection,
): boolean {
  if (line?.saveData === true || SLOW.includes(line?.effectiveType ?? '')) return false;
  return !window.matchMedia('(prefers-reduced-data: reduce)').matches;
}
