/**
 * The compass, which is a raccoon's tail: the tip points north. Pressed, it
 * brings back the whole city.
 */

import { forwardRef } from 'react';
import { t } from '@roomate/content';
import { IconButton } from '../../kit/index.ts';
import type { IconComponent } from '../../ui/icons/index.ts';
import { vars } from '../../ui/index.ts';
import { MAP_BEARING } from '../motion.ts';
import styles from './CityMap.module.css';

/** Five bands, wide at the root and dark at the tip. */
const Tail: IconComponent = forwardRef<SVGSVGElement>((_, ref) => (
  <svg ref={ref} viewBox="0 0 24 24" className={styles.tail} aria-hidden="true">
    <path
      className={styles.tailFur}
      d="M12 1.6c4.6 3.4 5.4 12 2.2 20.2-.9 1-3.5 1-4.4 0C6.600 13.600 7.400 5 12 1.6Z"
    />
    <path
      className={styles.tailRing}
      d="M12 1.600c1.900 1.400 3.100 3.700 3.600 6.300-2.200.9-5 .9-7.200 0C8.900 5.300 10.100 3 12 1.600Z"
    />
    <path
      className={styles.tailRing}
      d="M8 11.200c2.500.8 5.500.8 8 0 0 1-.1 2-.2 3-2.400.7-5.200.7-7.600 0-.1-1-.2-2-.2-3Z"
    />
    <path
      className={styles.tailRing}
      d="M8.700 17c2.100.6 4.500.6 6.600 0-.2 1-.5 1.900-.8 2.800-1.600.4-3.400.4-5 0-.3-.9-.6-1.800-.8-2.800Z"
    />
  </svg>
));
Tail.displayName = 'Tail';

export function CompassKey({ onClick }: { readonly onClick: () => void }): React.JSX.Element {
  return (
    <span className={styles.floatKey} style={vars({ '--north': `${String(MAP_BEARING)}rad` })}>
      <IconButton icon={Tail} label={t('nav.whole')} onClick={onClick} testId="map-whole" />
    </span>
  );
}
