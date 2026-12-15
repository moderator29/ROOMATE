/**
 * Your Journey, as the founder drew it.
 *
 * His board, `docs/refs/founder/2026-12-09-board-circled-journey-landlord.jpg`:
 * a title badge over a dark card, the raccoon's portrait top left with
 * "Day 7 / 30" in heavy type under it, the three meters with their figures
 * down the left, and a right column headed Aspiration — a cup and the
 * sentence — over Achievements, a star and "2 / 10".
 *
 * What is matched: the two-column split, the badge, the portrait tile, the
 * weight of the day line, the labelled bars with their percentages and the
 * cup-and-star pairing. What is not: the board's magenta-purple wash. The
 * shipping chrome is the night palette in `styles/tokens.css`, which is the
 * standing rule in `docs/refs/VISUAL_REFERENCE_LIBRARY.md`.
 *
 * It draws what it is handed and reads no store, so the same card serves the
 * sheet over the flat and any screen that wants it later.
 */

import { Heart, Smile, Soup, Star, TriangleAlert, Trophy } from '../../ui/icons/index.ts';
import {
  HUD_METERS,
  formatCoinsFull,
  formatNumber,
  formatPercent,
  j,
  type HudMeterKey,
  type CharacterId,
} from '@roomate/content';
import type { JourneySummary } from '@roomate/sim';
import { Meter, RaccoonMark, cx, needLevel, vars } from '../../ui/index.ts';
import styles from './journey.module.css';

const ICON = {
  health: Heart,
  hunger: Soup,
  sanity: Smile,
} as const satisfies Record<HudMeterKey, unknown>;

/**
 * The same three colours the in-flat meters use, from the same tokens.
 *
 * The card draws its own row rather than borrowing `NeedBar`: that one
 * drops its label below 560px of height, which is right for a HUD strip
 * over a room and wrong here, because the word is half of what the
 * founder's card is for.
 */
const TONE = {
  health: 'var(--c-coral)',
  hunger: 'var(--c-gold)',
  sanity: 'var(--c-sky-bar)',
} as const satisfies Record<HudMeterKey, string>;

/** What the card says about rent, worked out by whoever owns the numbers. */
export interface RentLine {
  /** Days until rent falls. Nought means today. */
  readonly daysUntil: number;
  /** What is outstanding, in minor units. Nought when nothing is owed. */
  readonly owedMinor: number;
}

export interface JourneyCardProps {
  readonly summary: JourneySummary;
  readonly characterId: CharacterId;
  /** The player's own name, for the portrait's label. */
  readonly name: string;
  readonly rent: RentLine;
  readonly testId?: string;
}

export function JourneyCard({
  summary,
  characterId,
  name,
  rent,
  testId,
}: JourneyCardProps): React.JSX.Element {
  const { lease, meters, aspiration, achievements } = summary;

  return (
    <div className={styles.card} data-testid={testId}>
      <div className={styles.columns}>
        <div className={styles.left}>
          <div className={styles.portraitRow}>
            <span className={styles.portrait}>
              <RaccoonMark characterId={characterId} size={54} title={name} />
            </span>
            <span className={styles.dayBlock}>
              <span
                className={styles.day}
                data-testid="journey-day"
                aria-label={j('journey.day.aria', { day: lease.day, total: lease.total })}
              >
                {j('journey.day', {
                  day: formatNumber(lease.day),
                  total: formatNumber(lease.total),
                })}
              </span>
              <span className={styles.leaseBar}>
                <Meter label={j('journey.lease')} value={lease.fraction} tone="jade" slim />
              </span>
              <span className={styles.rent}>
                {rent.owedMinor > 0
                  ? j('journey.rent.owed', { amount: formatCoinsFull(rent.owedMinor) })
                  : rent.daysUntil === 0
                    ? j('journey.rent.today')
                    : j('journey.rent.due', { days: formatNumber(rent.daysUntil) })}
              </span>
            </span>
          </div>

          <ul className={styles.meters} aria-label={j('journey.needs')}>
            {HUD_METERS.map((meter, index) => {
              const Icon = ICON[meter.key];
              const value = Math.round(meters[meter.key]);
              const level = needLevel(value / 100);
              return (
                <li
                  key={meter.key}
                  className={cx(
                    styles.meterRow,
                    level === 'low' && styles.low,
                    level === 'empty' && styles.critical,
                  )}
                  style={vars({ '--i': String(index), '--meter-tone': TONE[meter.key] })}
                  data-testid={`journey-meter-${meter.key}`}
                >
                  <span className={styles.meterIcon} aria-hidden="true">
                    <Icon size={15} strokeWidth={2.6} />
                  </span>
                  <span className={styles.meterName}>
                    {meter.label}
                    {level === 'ok' ? null : (
                      <TriangleAlert size={12} strokeWidth={3} aria-hidden />
                    )}
                  </span>
                  <span
                    className={styles.meterTrack}
                    role="progressbar"
                    aria-label={meter.label}
                    aria-valuenow={value}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span className={styles.meterFill} style={{ width: `${String(value)}%` }} />
                  </span>
                  <span className={styles.meterValue}>{formatPercent(value)}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.right}>
          <section className={styles.block} data-testid="journey-aspiration">
            <h3 className={styles.blockTitle}>{j('journey.aspiration')}</h3>
            <div className={styles.prize}>
              <span className={cx(styles.prizeMark, styles.cup)} aria-hidden="true">
                <Trophy size={22} strokeWidth={2.4} />
              </span>
              <span className={styles.prizeText}>
                <span className={styles.prizeName}>{aspiration.def.label}</span>
                <span className={styles.prizeNote}>
                  {j('journey.aspiration.steps', {
                    done: formatNumber(aspiration.done),
                    total: formatNumber(aspiration.total),
                  })}
                </span>
              </span>
            </div>
            <Meter label={aspiration.def.label} value={aspiration.fraction} tone="gold" slim />
            <p className={styles.note}>
              {aspiration.next
                ? j('journey.aspiration.next', { step: aspiration.next.step.label })
                : j('journey.aspiration.complete')}
            </p>
          </section>

          <hr className={styles.rule} />

          <section className={styles.block} data-testid="journey-achievements">
            <h3 className={styles.blockTitle}>{j('journey.achievements')}</h3>
            <div className={styles.prize}>
              <span className={cx(styles.prizeMark, styles.star)} aria-hidden="true">
                <Star size={22} strokeWidth={2.4} />
              </span>
              <span className={styles.prizeText}>
                <span className={styles.count} data-testid="journey-achievement-count">
                  {j('journey.achievements.count', {
                    done: formatNumber(achievements.done),
                    total: formatNumber(achievements.total),
                  })}
                </span>
                <span className={styles.prizeNote}>
                  {achievements.latest
                    ? j('journey.achievements.latest', { label: achievements.latest.label })
                    : j('journey.achievements.none')}
                </span>
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
