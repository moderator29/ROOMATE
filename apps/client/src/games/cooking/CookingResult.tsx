import { COOKING_COPY, formatNumber } from '@roomate/content';
import type { CookedPlate } from '@roomate/sim';
import { Button } from '../../kit/index.ts';
import styles from './cooking.module.css';

export interface CookingResultProps {
  readonly plate: CookedPlate;
  /** What a flatmate says of it; null on a go that was only for fun. */
  readonly opinion: string | null;
  readonly heated: boolean;
  readonly practice: boolean;
  readonly onAgain: () => void;
  readonly onDone: () => void;
}

const TITLE = {
  good: COOKING_COPY.resultGood,
  fine: COOKING_COPY.resultFine,
  poor: COOKING_COPY.resultPoor,
} as const;

/** How it came out, under the plate itself. */
export function CookingResult({
  plate,
  opinion,
  heated,
  practice,
  onAgain,
  onDone,
}: CookingResultProps): React.JSX.Element {
  const title = TITLE[plate.grade];
  const counts: readonly (readonly [string, number])[] = [
    [heated ? COOKING_COPY.golden : COOKING_COPY.cutRight, plate.golden],
    [heated ? COOKING_COPY.pale : COOKING_COPY.lumpy, plate.pale],
    [COOKING_COPY.charcoal, plate.burnt],
    [COOKING_COPY.floor, plate.over],
  ];
  return (
    <section
      className={styles.card}
      role="dialog"
      aria-label={title}
      data-testid="cooking-result"
      data-grade={plate.grade}
    >
      <h2 className={styles.title}>{title}</h2>
      {opinion === null ? null : <p className={styles.opinion}>{opinion}</p>}
      <ul className={styles.counts}>
        {counts
          .filter(([, count]) => count > 0)
          .map(([label, count]) => (
            <li key={label} className={styles.count}>
              <span className={styles.value}>{formatNumber(count)}</span> {label}
            </li>
          ))}
      </ul>
      <p className={styles.note}>{practice ? COOKING_COPY.practice : COOKING_COPY.same}</p>
      <div className={styles.pair}>
        <Button variant="quiet" size="l" onClick={onAgain} testId="cooking-again">
          {COOKING_COPY.again}
        </Button>
        <Button variant="primary" size="l" block onClick={onDone} testId="cooking-done">
          {COOKING_COPY.done}
        </Button>
      </div>
    </section>
  );
}
