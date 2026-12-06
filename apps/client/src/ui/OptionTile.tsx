import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import styles from './OptionTile.module.css';

export interface OptionTileProps {
  /** The word under the art. Always present: art alone is a guessing game. */
  readonly label: string;
  /** The thing being chosen: a swatch, a garment, a Lucide glyph. */
  readonly art: ReactNode;
  readonly selected?: boolean;
  readonly onClick: () => void;
  /** Not yours yet. Drawn with a padlock and refused. */
  readonly locked?: boolean;
  readonly disabled?: boolean;
  /** A small line under the label: a price, a rarity, "New". */
  readonly note?: string;
  readonly testId?: string;
}

/**
 * One square option in a picker grid: the Create Your Raccoon style and
 * accessory rows on the concept board, and the shop's item grid.
 *
 * The chosen tile is raised on a gold bevel and carries a tick, so the
 * choice reads by elevation and by shape, not only by colour.
 */
export function OptionTile({
  label,
  art,
  selected = false,
  onClick,
  locked = false,
  disabled = false,
  note,
  testId,
}: OptionTileProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.tile, selected && styles.selected, locked && styles.locked)}
      aria-pressed={selected}
      disabled={disabled || locked}
      onClick={() => {
        feedback('select');
        onClick();
      }}
      data-testid={testId}
    >
      <span className={styles.art} aria-hidden="true">
        {art}
      </span>
      <span className={styles.label}>{label}</span>
      {note === undefined ? null : <span className={styles.note}>{note}</span>}
      {selected ? (
        <span className={styles.tick} aria-hidden="true">
          <Check size={14} strokeWidth={3.4} />
        </span>
      ) : null}
      {locked ? (
        <span className={styles.lock} aria-label={t('kit.tile.locked')}>
          <Lock size={14} strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}
