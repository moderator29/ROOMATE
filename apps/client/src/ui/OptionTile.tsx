import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { Check, Lock } from './icons/index.ts';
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
  /**
   * One square of art and nothing else, for a dense row where the chosen
   * option is named in the row's own header. The label becomes the key's
   * accessible name rather than disappearing.
   */
  readonly compact?: boolean;
  readonly testId?: string;
}

/**
 * One square key in a picker: the Create Your Raccoon style and accessory
 * rows on the concept board, and the shop's item grid.
 *
 * Same rounded square and same lip as every other control in the kit. The
 * chosen key is ringed in gold and lifts off its lip, so the choice reads by
 * shape and elevation and not by colour alone.
 */
export function OptionTile({
  label,
  art,
  selected = false,
  onClick,
  locked = false,
  disabled = false,
  note,
  compact = false,
  testId,
}: OptionTileProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(
        styles.tile,
        compact && styles.compact,
        selected && styles.selected,
        locked && styles.locked,
      )}
      aria-pressed={selected}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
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
      {compact ? null : <span className={styles.label}>{label}</span>}
      {note === undefined || compact ? null : <span className={styles.note}>{note}</span>}
      {selected ? (
        <span className={styles.tick} aria-hidden="true">
          <Check size={compact ? 11 : 14} strokeWidth={3.4} />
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
