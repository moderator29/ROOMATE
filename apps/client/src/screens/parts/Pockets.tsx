/**
 * What you are carrying, inside the flat, where it can actually be used.
 *
 * The shop takes coins and the inventory counts tins; this is the place the
 * two become part of the game. It sends a use-this intent to the running
 * flat and lets the simulation decide: a raccoon who is already full keeps
 * his noodles and is told why. When one is used, the sheet closes so the
 * player sees the raccoon say it and the bar move.
 */

import { useEffect, useRef } from 'react';
import { NEED_DISPLAY, SHOP_ITEMS, formatList, t, type NeedKey } from '@roomate/content';
import { Button, feedback, vars } from '../../ui/index.ts';
import { useGameApi } from '../../game/GameApiContext.tsx';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { useThings } from '../../state/things.ts';
import { useToasts } from '../../state/toasts.ts';
import { ItemIcon } from './itemIcons.tsx';
import styles from './pockets.module.css';

export interface PocketsProps {
  /** Called once a use lands, so the sheet can get out of the way. */
  readonly onUsed: () => void;
}

/** "Energy and Sanity" — the needs an item fills, in the player's words. */
function fills(deltas: Partial<Record<NeedKey, number>>): string {
  return formatList(
    (Object.keys(deltas) as NeedKey[])
      .filter((key) => (deltas[key] ?? 0) > 0)
      .map((key) => NEED_DISPLAY[key].label),
  );
}

export function Pockets({ onUsed }: PocketsProps): React.JSX.Element {
  const api = useGameApi();
  const owned = useProfile((s) => s.owned);
  const useUp = useThings((s) => s.useUp);
  const pushToast = useToasts((s) => s.push);
  const itemUse = useGameStore((s) => s.itemUse);
  /*
   * Only answers to intents sent from here, and each one only once. It
   * starts at whatever the flat last answered, because this component is
   * unmounted with the sheet: without that, reopening the sheet replayed
   * the previous use and shut it again on sight.
   */
  const seen = useRef(useGameStore.getState().itemUse?.at ?? 0);

  useEffect(() => {
    if (itemUse === null || itemUse.at <= seen.current) return;
    seen.current = itemUse.at;
    if (itemUse.ok) {
      /*
       * The flat decided the use was allowed; this takes one off the stack.
       * `useUp` releases one from the carried line, and the line goes
       * entirely when the last one is taken — so the bag never keeps an
       * empty row for a tin that has been eaten.
       */
      useUp(itemUse.itemId);
      feedback('confirm');
      onUsed();
    } else {
      feedback('error');
      pushToast(itemUse.reason, 'info');
    }
  }, [itemUse, useUp, pushToast, onUsed]);

  const held = SHOP_ITEMS.filter((item) => item.use !== undefined && (owned[item.id] ?? 0) > 0).map(
    (item) => ({ item, count: owned[item.id] ?? 0 }),
  );

  if (held.length === 0) {
    return (
      <p className={styles.empty} data-testid="pockets-empty">
        {t('flat.pockets.empty')}
      </p>
    );
  }

  return (
    <ul className={styles.list} data-testid="pockets">
      {held.map(({ item, count }, index) => (
        <li key={item.id} className={styles.row} style={vars({ '--i': String(index) })}>
          <span className={styles.art} aria-hidden="true">
            <ItemIcon icon={item.icon} />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>
              {item.name}
              {count > 1 ? <span className={styles.count}>{count}</span> : null}
            </span>
            <span className={styles.fills}>{fills(item.use?.needDeltas ?? {})}</span>
          </span>
          <Button
            size="s"
            variant="secondary"
            feedback="none"
            onClick={() => {
              api?.useItem(item.id, count);
            }}
            testId={`pockets-use-${item.id}`}
          >
            {t('flat.pockets.use')}
          </Button>
        </li>
      ))}
    </ul>
  );
}
