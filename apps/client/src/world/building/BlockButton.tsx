/**
 * The way into the block view: one pill, in the thumb column.
 *
 * It only ever appears inside Number 14, because the building is what it
 * shows. It stacks above the doors, the stairs and the lift rather than over
 * them — `below` is how many of those are on screen — so the way out is
 * never covered by a way of looking at the building.
 */

import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { BLOCK_COPY, type InteriorObjectDef } from '@roomate/content';
import { tap } from '../../ui/index.ts';
import { BlockView } from './BlockView.tsx';
import styles from './block.module.css';
import pills from '../place/portals.module.css';

export interface BlockButtonProps {
  /** Where the player is standing. */
  readonly place: string;
  /** The hour of the game's day, 0 to 24. */
  readonly hour: number;
  /** What the player bought and put down in the flat. */
  readonly extras?: readonly InteriorObjectDef[];
  /** How many other pills are already in the column under this one. */
  readonly below?: number;
}

export function BlockButton({
  place,
  hour,
  extras,
  below = 0,
}: BlockButtonProps): React.JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className={styles.pill} style={{ '--below': String(below) } as React.CSSProperties}>
        <button
          type="button"
          className={pills.portal}
          data-testid="block-open"
          onClick={() => {
            tap();
            setOpen(true);
          }}
        >
          <span className={pills.icon}>
            <Building2 size={20} strokeWidth={2.6} aria-hidden />
          </span>
          <span className={pills.text}>
            <span>{BLOCK_COPY.title}</span>
          </span>
        </button>
      </div>
      {open ? (
        <BlockView
          hour={hour}
          here={place}
          {...(extras === undefined ? {} : { extras })}
          onClose={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
