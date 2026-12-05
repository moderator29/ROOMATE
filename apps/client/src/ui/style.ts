import type { CSSProperties } from 'react';

/**
 * Hand CSS custom properties to a stylesheet through an inline style.
 *
 * React types `style` as CSSProperties, which has no slot for `--name`: an
 * object literal written at the call site is rejected by the excess-property
 * check. Spreading through this function sidesteps that check while the
 * parameter type still guarantees every key is a custom property.
 */
export function vars(values: Record<`--${string}`, string>, base?: CSSProperties): CSSProperties {
  return { ...base, ...values };
}
