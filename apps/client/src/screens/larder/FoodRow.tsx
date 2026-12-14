/**
 * One thing in the kitchen: what it is, how long it has, and what to do.
 *
 * The freshness chip is the whole point of the row. A player should be able
 * to glance down a shelf and see what has to be used today without reading
 * a single date.
 */

import { Snowflake, Package, Soup, Trash2, Utensils } from '../../ui/icons/index.ts';
import { larderText, mealDef, type LarderPlaceId } from '@roomate/content';
import type { FoodLife, OwnedItem } from '@roomate/sim';
import { Button, Chip } from '../../ui/index.ts';
import { kitchenName } from './larderStore.ts';
import styles from './larder.module.css';

export interface FoodRowProps {
  readonly line: OwnedItem;
  readonly life: FoodLife;
  readonly place: LarderPlaceId;
  readonly onEat: () => void;
  readonly onMove: () => void;
  readonly onBin: () => void;
}

function lifeLabel(life: FoodLife): string {
  if (life.state === 'spoiled') return larderText('larder.stock.spoiled');
  if (life.state === 'turning') return larderText('larder.stock.turning');
  return life.daysLeft === 1
    ? larderText('larder.stock.dayleft')
    : larderText('larder.stock.daysleft', { days: life.daysLeft });
}

export function FoodRow({
  line,
  life,
  place,
  onEat,
  onMove,
  onBin,
}: FoodRowProps): React.JSX.Element {
  const meal = mealDef(line.itemId);
  const gone = life.state === 'spoiled';

  return (
    <li
      className={styles.row}
      data-state={life.state}
      data-testid={`larder-line-${String(line.id)}`}
    >
      <span className={styles.rowIcon} aria-hidden="true">
        {meal === undefined ? (
          <Package size={20} strokeWidth={2.4} />
        ) : (
          <Soup size={20} strokeWidth={2.4} />
        )}
      </span>
      <span className={styles.rowBody}>
        <span className={styles.rowName}>{kitchenName(line.itemId)}</span>
        <span className={styles.rowMeta}>
          <Chip>{larderText('larder.stock.portions', { count: line.count })}</Chip>
          <Chip icon={place === 'chiller' ? <Snowflake size={14} strokeWidth={2.6} /> : null}>
            {lifeLabel(life)}
          </Chip>
        </span>
      </span>
      <span className={styles.rowActions}>
        {gone ? (
          <Button
            size="s"
            variant="ghost"
            icon={<Trash2 size={16} strokeWidth={2.6} />}
            onClick={onBin}
            feedback="cancel"
          >
            {larderText('larder.stock.bin')}
          </Button>
        ) : (
          <>
            <Button
              size="s"
              icon={<Utensils size={16} strokeWidth={2.6} />}
              onClick={onEat}
              feedback="confirm"
              testId={`larder-eat-${String(line.id)}`}
            >
              {larderText('larder.stock.eat')}
            </Button>
            <Button size="s" variant="ghost" onClick={onMove}>
              {larderText('larder.stock.move')}
            </Button>
          </>
        )}
      </span>
    </li>
  );
}
