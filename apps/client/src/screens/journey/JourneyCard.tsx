/**
 * Your Journey: the founder's board
 * (`docs/refs/founder/2026-12-09-board-circled-journey-landlord.jpg`) in the
 * game's own panel. What it says is his, in his order: the raccoon and
 * "Day 7 / 30", the three meters with their figures, the aspiration with its
 * cup, the achievements with their star. How it is drawn is the shared row
 * every other panel uses.
 *
 * It draws what it is handed and reads no store, so the same card serves the
 * sheet over the flat and any screen that wants it later.
 */

import { Heart, Smile, Soup, Star, Trophy } from '../../ui/icons/index.ts';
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
import { Meter, RaccoonMark, cx, needLevel, useCountUp, vars } from '../../ui/index.ts';
import { faceOf, howHeIs } from '../../hud/howHeIs.ts';
import styles from './journey.module.css';

const ICON = {
  health: Heart,
  hunger: Soup,
  sanity: Smile,
} as const satisfies Record<HudMeterKey, unknown>;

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

interface MeterCardProps {
  readonly meterKey: HudMeterKey;
  readonly label: string;
  /** 0 to 100. */
  readonly value: number;
  readonly index: number;
}

/** One figure and its bar, which run up together as the card opens. */
function MeterCard({ meterKey, label, value, index }: MeterCardProps): React.JSX.Element {
  const Icon = ICON[meterKey];
  const whole = Math.round(value);
  const shown = useCountUp(whole, 420, 0);
  const level = needLevel(whole / 100);
  return (
    <li
      className={cx(
        styles.meterRow,
        level === 'low' && styles.low,
        level === 'empty' && styles.critical,
      )}
      style={vars({ '--i': String(index), '--fill': String(shown / 100) })}
      data-testid={`journey-meter-${meterKey}`}
    >
      <span className={styles.meterTop}>
        <Icon size={18} aria-hidden />
        <span className={styles.meterValue}>{formatPercent(shown)}</span>
      </span>
      <span
        className={styles.meterTrack}
        role="progressbar"
        aria-label={label}
        aria-valuenow={whole}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span className={styles.meterFill} />
      </span>
      <span className={styles.meterName}>{label}</span>
    </li>
  );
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
      <div className={styles.hero}>
        <span className={styles.portrait}>
          <RaccoonMark characterId={characterId} size={96} mood={faceOf(meters)} title={name} />
        </span>
        <span className={styles.dayBlock}>
          <span className={styles.how} data-testid="journey-how">
            {howHeIs(meters)}
          </span>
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
          <Meter label={j('journey.lease')} value={lease.fraction} tone="gold" slim />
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
        {HUD_METERS.map(({ key, label }, index) => (
          <MeterCard key={key} meterKey={key} label={label} value={meters[key]} index={index} />
        ))}
      </ul>

      <section
        className={styles.goal}
        aria-label={j('journey.aspiration')}
        data-testid="journey-aspiration"
      >
        <span className={styles.mark} aria-hidden="true">
          <Trophy size={20} />
        </span>
        <span className={styles.text}>
          <span className={styles.line}>{j('journey.aspiration')}</span>
          <span className={styles.name}>{aspiration.def.label}</span>
          <span className={styles.goalBar}>
            <Meter label={aspiration.def.label} value={aspiration.fraction} tone="gold" slim />
          </span>
          <span className={styles.line}>
            {aspiration.next
              ? j('journey.aspiration.next', { step: aspiration.next.step.label })
              : j('journey.aspiration.complete')}
          </span>
        </span>
        <span className={styles.count}>
          {j('journey.achievements.count', {
            done: formatNumber(aspiration.done),
            total: formatNumber(aspiration.total),
          })}
        </span>
      </section>

      <section
        className={styles.goal}
        aria-label={j('journey.achievements')}
        data-testid="journey-achievements"
      >
        <span className={styles.mark} aria-hidden="true">
          <Star size={20} />
        </span>
        <span className={styles.text}>
          <span className={styles.name}>{j('journey.achievements')}</span>
          <span className={styles.line}>
            {achievements.latest
              ? j('journey.achievements.latest', { label: achievements.latest.label })
              : j('journey.achievements.none')}
          </span>
        </span>
        <span className={styles.count} data-testid="journey-achievement-count">
          {j('journey.achievements.count', {
            done: formatNumber(achievements.done),
            total: formatNumber(achievements.total),
          })}
        </span>
      </section>
    </div>
  );
}
