/**
 * One id per purchase the player starts.
 *
 * Made when a till opens and sent unchanged with every tap on Buy, so the
 * rules in `packages/sim/src/items/till.ts` can tell a second tap from a
 * second purchase. It only has to be unlikely to repeat on one save; the
 * browser's own random source is used, never a guessable counter.
 */
export function newIntentId(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `buy-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}
