/**
 * The shopping list: what the pots are short of, and what would do.
 *
 * Built from the recipe book, so it never asks for something that does not
 * turn into dinner, and it suggests by value rather than by price — the
 * cheapest thing on a stall is rarely the thing that feeds anybody.
 */

import { ShoppingBasket } from '../lifekit/icons.ts';
import { catalogueItem, foodTagPhrase, formatList, larderText, recipe } from '@roomate/content';
import type { ShoppingList } from '@roomate/sim';
import { Button, CoinChip, EmptyState, Panel } from '../../ui/index.ts';
import { kitchenName } from './larderStore.ts';
import { ItemThumb } from '../../thumbs/index.ts';
import styles from './larder.module.css';

export interface BuyListProps {
  readonly list: ShoppingList;
  readonly onBuy: (itemId: string) => void;
}

export function BuyList({ list, onBuy }: BuyListProps): React.JSX.Element {
  if (list.entries.length === 0 && list.useFirst.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBasket size={40} strokeWidth={2.2} />}
        title={larderText('larder.list.empty.title')}
        line={larderText('larder.list.empty.line')}
        testId="larder-list-empty"
      />
    );
  }

  return (
    <div className={styles.stack}>
      {list.useFirst.length === 0 ? null : (
        <Panel title={larderText('larder.list.usefirst')}>
          <p className={styles.note}>
            {formatList(list.useFirst.map((line) => kitchenName(line.itemId)))}
          </p>
        </Panel>
      )}
      {list.entries.map((entry) => (
        <Panel key={entry.tag} testId={`buy-${entry.tag}`}>
          <div className={styles.buy}>
            <h3 className={styles.recipeName}>{foodTagPhrase(entry.tag, entry.count)}</h3>
            <p className={styles.recipeLine}>
              {larderText('larder.list.for', {
                name: formatList(entry.forRecipes.map((id) => recipe(id)?.name ?? id).slice(0, 3)),
              })}
            </p>
            <ul className={styles.picks}>
              {entry.picks.map((itemId) => (
                <li key={itemId} className={styles.pick}>
                  <ItemThumb kind="prop" id={itemId} fallback={<ShoppingBasket size={18} />} />
                  <span className={styles.pickName}>{kitchenName(itemId)}</span>
                  <CoinChip amountMinor={catalogueItem(itemId)?.price ?? 0} />
                  <Button
                    size="s"
                    onClick={() => {
                      onBuy(itemId);
                    }}
                    feedback="confirm"
                    testId={`buy-item-${itemId}`}
                  >
                    {larderText('larder.list.buy')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      ))}
    </div>
  );
}
