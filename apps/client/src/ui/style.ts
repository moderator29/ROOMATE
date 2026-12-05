import type { CSSProperties } from 'react';

/**
 * An inline style that may also set custom properties.
 *
 * React types `style` as CSSProperties, which has no slot for `--name`, so a
 * component that hands a token through to its stylesheet declares it here
 * rather than casting at the call site.
 */
export type StyleWithVars = CSSProperties & Record<`--${string}`, string>;
