/**
 * The stripes printed under a booking code: one to three pixels each, read
 * off the code's own letters so the same pass always prints the same.
 */
export function barsFor(code: string): number[] {
  const bars: number[] = [];
  for (const letter of code) {
    const n = letter.charCodeAt(0);
    for (let bit = 0; bit < 5; bit += 1) bars.push(1 + ((n >> bit) % 3));
  }
  return bars;
}
