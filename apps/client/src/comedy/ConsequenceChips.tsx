/**
 * What an answer changed, one line at a time under the status bar: a
 * need, a bond, the landlord's patience, a nickname earned, a mark on the
 * flat, a real receipt (`docs/design/COMEDY-BEATS.md`, ripple chips).
 */

import { useEffect } from 'react';
import { t } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { chipLook } from './chipText.ts';
import { held } from './stage.ts';
import { useComedyView, type ComedyChip } from './useComedyView.ts';
import styles from './comedy.module.css';

/** How long each one stays before the next takes its place. */
const CHIP_MS = 2800;

export function ConsequenceChips(): React.JSX.Element | null {
  const chips = useComedyView((s) => s.chips);
  const first = chips[0];
  if (first === undefined) return null;
  return (
    <ul className={styles.chips} aria-label={t('comedy.chips.label')} data-testid="comedy-chips">
      <Chip key={first.id} chip={first} />
    </ul>
  );
}

function Chip({ chip }: { readonly chip: ComedyChip }): React.JSX.Element {
  const drop = useComedyView((s) => s.dropChip);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      drop(chip.id);
    }, held(CHIP_MS));
    return () => {
      window.clearTimeout(timer);
    };
  }, [chip.id, drop]);
  const look = chipLook(chip.who, chip.chip);
  const Icon = look.icon;
  return (
    <li className={cx(styles.chip, styles[look.mood])} data-kind={chip.chip.kind}>
      <span className={styles.chipMark}>
        <Icon size={16} aria-hidden />
      </span>
      {look.text}
    </li>
  );
}
