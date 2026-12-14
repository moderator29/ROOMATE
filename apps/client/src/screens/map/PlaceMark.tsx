/**
 * The mark a destination wears.
 *
 * The founder's complaint about the location selector, in one component:
 * every place wore the same pin, so twelve destinations read as twelve rows
 * of the same thing. A place now carries the mark of what it is **for** —
 * one glyph from the one icon set, on its purpose's own tint — so the
 * grocer, the hospital and the pavilion are told apart before a word is
 * read.
 *
 * Content names the mark; this file is the only place that knows which
 * drawing goes with the name.
 */

import {
  Car,
  Hammer,
  HeartPulse,
  House,
  Map as MapGlyph,
  Music,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
  Trees,
} from '../../ui/icons/index.ts';
import { purposeDefOf } from '../../map/placePurpose.ts';
import { vars } from '../../ui/index.ts';
import styles from './map.module.css';

const GLYPH: Readonly<Record<string, React.JSX.Element>> = {
  home: <House size={18} strokeWidth={2.4} />,
  food: <ShoppingBasket size={18} strokeWidth={2.4} />,
  goods: <Store size={18} strokeWidth={2.4} />,
  clothes: <Shirt size={18} strokeWidth={2.4} />,
  tools: <Hammer size={18} strokeWidth={2.4} />,
  homeware: <Sofa size={18} strokeWidth={2.4} />,
  wheels: <Car size={18} strokeWidth={2.4} />,
  care: <HeartPulse size={18} strokeWidth={2.4} />,
  night: <Music size={18} strokeWidth={2.4} />,
  green: <Trees size={18} strokeWidth={2.4} />,
  area: <MapGlyph size={18} strokeWidth={2.4} />,
};

export interface PlaceMarkProps {
  /** The place's id in the world graph. Its purpose is read from it. */
  readonly placeId: string;
  /** The number the plan's pin carries, so the two can be matched up. */
  readonly number?: string;
  readonly testId?: string;
}

export function PlaceMark({ placeId, number, testId }: PlaceMarkProps): React.JSX.Element {
  const purpose = purposeDefOf(placeId);
  return (
    <span
      className={styles.mark}
      style={vars({ '--mark-tint': `var(--c-purpose-${purpose.id})` })}
      data-testid={testId}
      data-purpose={purpose.id}
    >
      <span className={styles.markGlyph} aria-hidden="true">
        {GLYPH[purpose.mark] ?? GLYPH['area']}
      </span>
      {number === undefined ? null : <span className={styles.markNumber}>{number}</span>}
    </span>
  );
}
