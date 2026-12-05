/**
 * Money is a number and a currency code, never a symbol baked into a string.
 *
 * Gate 1 runs on one demo currency, but every amount the player sees goes
 * through `formatMoney`, so a later country pack changes the code and the
 * formatting follows. No component and no copy line may write a currency
 * symbol of its own.
 */

/** ISO 4217 code. The demo's own soft currency, used everywhere for now. */
export const DEMO_CURRENCY = 'RMC';

/** How the demo currency reads on screen. Coins, not dollars. */
const DEMO_SUFFIX = 'coins';

export function formatMoney(amount: number, currency: string = DEMO_CURRENCY): string {
  const rounded = Math.round(amount);
  if (currency === DEMO_CURRENCY) {
    const grouped = new Intl.NumberFormat('en', { useGrouping: true }).format(rounded);
    return `${grouped} ${DEMO_SUFFIX}`;
  }
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(rounded);
}
