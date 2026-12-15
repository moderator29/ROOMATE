/**
 * The city painters' one source of variety: a hash of two integers and a
 * salt, 0..1. Never `Math.random`, so every device paints the same street.
 */
export function paintHash(a: number, b: number, salt: number): number {
  const h = Math.imul((a * 73_856_093) ^ (b * 19_349_663) ^ (salt * 83_492_791), 2_654_435_761);
  return ((h >>> 0) % 10_000) / 10_000;
}
