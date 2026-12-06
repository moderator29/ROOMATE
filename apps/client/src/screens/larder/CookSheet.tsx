/**
 * Cooking, watched.
 *
 * The rule in CLAUDE.md §13 is that every interaction answers back, and
 * cooking especially should be a pleasure to watch. So the pot goes on, it
 * bubbles, the ring fills, and the meal is announced with its grade — rather
 * than a recipe vanishing and a line of food appearing in a list.
 *
 * The wait is a few seconds of real time, not the recipe's sim minutes. A
 * sim hour is ninety real seconds, so a long stew would hold a player at a
 * spinner for nearly two minutes; the minutes still decide the grade and
 * what the pot makes, and they are shown on the recipe.
 */

import { useEffect, useState } from 'react';
import { CookingPot } from 'lucide-react';
import { larderText, type ApplianceId, type RecipeDef } from '@roomate/content';
import { Button, Sheet, useReducedMotion } from '../../ui/index.ts';
import { useLarder } from './larderStore.ts';
import styles from './larder.module.css';

export interface CookSheetProps {
  /** The recipe being made, or null when the sheet is shut. */
  readonly recipe: RecipeDef | null;
  readonly at: ApplianceId | undefined;
  readonly day: number;
  readonly onClose: () => void;
}

/** How long the player watches, in milliseconds, from the recipe's minutes. */
function watchMs(minutes: number): number {
  return Math.min(4200, Math.max(1400, minutes * 70));
}

export function CookSheet({ recipe, at, day, onClose }: CookSheetProps): React.JSX.Element {
  const cookRecipe = useLarder((s) => s.cookRecipe);
  const reduced = useReducedMotion();
  const [result, setResult] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (recipe === null || at === undefined) return;
    setResult(null);
    setRunning(true);
    const wait = reduced ? 300 : watchMs(recipe.minutes);
    const id = window.setTimeout(() => {
      const done = cookRecipe(recipe.id, at, day);
      setRunning(false);
      setResult(done.ok ? done.line : done.reason);
    }, wait);
    return () => {
      window.clearTimeout(id);
    };
  }, [recipe, at, day, cookRecipe, reduced]);

  const title = recipe?.name ?? larderText('larder.cook.running');

  return (
    <Sheet open={recipe !== null} title={title} onClose={onClose} testId="cook-sheet">
      <div className={styles.cook}>
        <span
          className={styles.pot}
          data-running={running}
          aria-hidden="true"
          data-testid="cook-pot"
        >
          <CookingPot size={44} strokeWidth={2.4} />
        </span>
        <p className={styles.cookLine} data-testid="cook-status">
          {running ? larderText('larder.cook.running') : (result ?? '')}
        </p>
        {running ? null : (
          <>
            {recipe === null ? null : <p className={styles.note}>{recipe.line}</p>}
            <Button block onClick={onClose} feedback="confirm" testId="cook-close">
              {larderText('larder.cook.close')}
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}
