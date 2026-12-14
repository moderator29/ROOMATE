/**
 * The recipe book, and what it would take.
 *
 * A recipe you cannot make is never hidden: it sits in the same list and
 * says what it is short of, in words that work on a market stall. That is
 * the difference between a cookbook and a locked door.
 */

import { CookingPot, Flame } from '../../ui/icons/index.ts';
import {
  foodTagPhrase,
  formatList,
  larderText,
  RECIPES,
  type ApplianceId,
  type RecipeDef,
} from '@roomate/content';
import { cookPlan, type Larder } from '@roomate/sim';
import { Button, Chip, Panel } from '../../ui/index.ts';
import styles from './larder.module.css';

export interface CookListProps {
  readonly larder: Larder;
  readonly day: number;
  /** The appliance the raccoon is standing at, or undefined when none. */
  readonly at: ApplianceId | undefined;
  readonly onCook: (def: RecipeDef) => void;
}

function needsLine(def: RecipeDef): string {
  return larderText('larder.cook.needs', {
    list: formatList(def.needs.map((slot) => foodTagPhrase(slot.tag, slot.count))),
  });
}

export function CookList({ larder, day, at, onCook }: CookListProps): React.JSX.Element {
  return (
    <div className={styles.recipes}>
      {RECIPES.map((def) => {
        const plan = cookPlan(larder, def, day);
        const ready = plan.ok;
        const cold = at !== undefined && at !== def.appliance && def.appliance === 'cooker';
        return (
          <Panel key={def.id} testId={`recipe-${def.id}`}>
            <div className={styles.recipe}>
              <h3 className={styles.recipeName}>{def.name}</h3>
              <p className={styles.recipeLine}>{def.line}</p>
              <div className={styles.recipeMeta}>
                <Chip icon={<Flame size={14} strokeWidth={2.6} />}>
                  {larderText('larder.cook.minutes', { minutes: def.minutes })}
                </Chip>
                <Chip>
                  {def.portions === 1
                    ? larderText('larder.cook.makesone')
                    : larderText('larder.cook.makes', { count: def.portions })}
                </Chip>
              </div>
              <p className={ready ? styles.recipeNeeds : styles.recipeShort}>
                {ready
                  ? needsLine(def)
                  : larderText('larder.cook.missing', {
                      list: formatList(
                        plan.missing.map((gap) => foodTagPhrase(gap.tag, gap.short)),
                      ),
                    })}
              </p>
              {cold && ready ? (
                <p className={styles.recipeWarn}>{larderText('larder.cook.noheat')}</p>
              ) : null}
              {at === undefined ? (
                <p className={styles.recipeWarn}>{larderText('larder.cook.atcooker')}</p>
              ) : null}
              <Button
                block
                disabled={!ready || at === undefined}
                icon={<CookingPot size={18} strokeWidth={2.6} />}
                onClick={() => {
                  onCook(def);
                }}
                feedback="confirm"
                testId={`cook-${def.id}`}
              >
                {larderText('larder.cook.start')}
              </Button>
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
