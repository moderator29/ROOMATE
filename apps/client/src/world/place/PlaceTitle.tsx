/**
 * The name of the place the player is standing in, shown once on arrival.
 *
 * Straight off the world graph, so it is the same name the map draws and the
 * same line the place file carries — twelve words or fewer, and never
 * "coming soon". Only outside the flat: in the flat the HUD's room title
 * already does this job, and two of them would be two of them.
 */

import { useEffect, useState } from 'react';
import { placeId } from '@roomate/world';
import { WORLD } from './arrive.ts';
import styles from './place.module.css';

/** How long the name stays up, in milliseconds. */
const SHOW_MS = 2600;

export function PlaceTitle({ place }: { readonly place: string }): React.JSX.Element | null {
  const [shown, setShown] = useState(place);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setShown(place);
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, SHOW_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [place]);

  const node = WORLD.nodes.get(placeId(...shown.split('/')));
  if (!visible || node === undefined) return null;

  return (
    <div className={styles.title} key={shown} data-testid="place-title">
      <div className={styles.panel}>
        <span className={styles.name}>{node.name}</span>
        <span className={styles.line}>{node.line}</span>
      </div>
    </div>
  );
}
