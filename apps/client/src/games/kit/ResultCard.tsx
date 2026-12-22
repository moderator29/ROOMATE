/** How it went: one card for every game. Two ways on: finish, or go again. */

import { GAME_KIT_COPY, formatNumber } from '@roomate/content';
import { Button } from '../../kit/index.ts';
import { cx } from '../../ui/cx.ts';
import styles from './game.module.css';

/** What a game puts on its card. */
export interface GameResult {
  readonly headline: string;
  /** The game's own picture of how it went: a plate, a stamp. */
  readonly picture?: React.ReactNode;
  /** One sentence under the headline: a grade, or somebody's opinion. */
  readonly grade?: string;
  /** Named by the game, three or four of them. */
  readonly rows: readonly (readonly [label: string, value: string])[];
  /** The scene is the result: leave it clear instead of dimming it behind the card. */
  readonly clear?: boolean;
  /** A quiet line above the buttons. */
  readonly note?: string;
}

export interface ResultCardProps {
  readonly id: string;
  readonly result: GameResult;
  readonly finish: string;
  /** Left out, the card shows no number and no best. */
  readonly score: number | undefined;
  readonly best: number;
  readonly newBest: boolean;
  readonly onAgain: () => void;
  readonly onDone: () => void;
}

export function ResultCard({
  id,
  result,
  finish,
  score,
  best,
  newBest,
  onAgain,
  onDone,
}: ResultCardProps): React.JSX.Element {
  return (
    <section
      className={styles.card}
      role="dialog"
      aria-label={result.headline}
      data-testid={`${id}-result`}
    >
      {result.picture === undefined ? null : <div className={styles.picture}>{result.picture}</div>}
      <h2 className={styles.title}>{result.headline}</h2>
      {result.grade === undefined ? null : <p className={styles.grade}>{result.grade}</p>}
      {score === undefined ? null : (
        <p className={styles.points}>
          <span className={styles.figure}>{formatNumber(score)}</span>
          <span className={cx(styles.beside, newBest && styles.earned)}>
            {newBest ? GAME_KIT_COPY.newBest : `${GAME_KIT_COPY.best} ${formatNumber(best)}`}
          </span>
        </p>
      )}
      <dl className={styles.rows}>
        {result.rows.map(([label, value]) => (
          <div key={label}>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>
      {result.note === undefined ? null : <p className={styles.note}>{result.note}</p>}
      <div className={styles.ways}>
        <Button variant="quiet" size="l" onClick={onAgain} testId={`${id}-again`}>
          {GAME_KIT_COPY.again}
        </Button>
        <Button variant="primary" size="l" block onClick={onDone} testId={`${id}-finish`}>
          {finish}
        </Button>
      </div>
    </section>
  );
}
