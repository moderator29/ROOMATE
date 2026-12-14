/**
 * Choosing how to get there: the leaving state.
 *
 * Every way that runs from where the player is standing, with the fare and
 * the minutes it really costs, straight off the fare table. A way that is
 * too dear is shown, priced and refused with a reason rather than hidden,
 * because a fare you cannot pay yet is information. Nothing has been charged
 * while this is open, and the sheet says so.
 */

import { Footprints, CarTaxiFront, Bus, TramFront, Car } from '../../ui/icons/index.ts';
import { formatCoins, formatCoinsFull, formatNumber, t } from '@roomate/content';
import { Button, Sheet, cx } from '../../ui/index.ts';
import type { TravelChoice } from '../../map/travelWorld.ts';
import styles from './map.module.css';

/** What the place is for, and what finding it pays, before the fare. */
export interface PlaceBrief {
  /** The purpose's own label: `Food`, `Care`, `Night out`. */
  readonly label: string;
  /** What you can do there. Twelve words or fewer. */
  readonly doing: string;
  /**
   * What a first visit pays, in minor units, or nought.
   *
   * A promise about a place not yet reached, never a claim that money has
   * moved: the arrival card is the only thing that says that, and only with
   * a Trail entry behind it.
   */
  readonly paysMinor: number;
}

export interface TravelSheetProps {
  readonly open: boolean;
  /** Where the player is going, already named by the world. */
  readonly placeName: string;
  readonly line: string;
  /** What the place is for. Null while no place is chosen. */
  readonly brief: PlaceBrief | null;
  readonly choices: readonly TravelChoice[];
  /** The last refusal, in the model's own words, or null. */
  readonly refusal: string | null;
  readonly onDepart: (modeId: string) => void;
  readonly onClose: () => void;
}

const ICON: Readonly<Record<string, React.JSX.Element>> = {
  walk: <Footprints size={20} strokeWidth={2.4} />,
  cab: <CarTaxiFront size={20} strokeWidth={2.4} />,
  bus: <Bus size={20} strokeWidth={2.4} />,
  train: <TramFront size={20} strokeWidth={2.4} />,
  car: <Car size={20} strokeWidth={2.4} />,
};

/** Minutes as the player reads them: whole, and never zero for a real walk. */
export function minutesLabel(minutes: number): string {
  return formatNumber(Math.max(1, Math.round(minutes)));
}

export function TravelSheet({
  open,
  placeName,
  line,
  brief,
  choices,
  refusal,
  onDepart,
  onClose,
}: TravelSheetProps): React.JSX.Element {
  const runnable = choices.filter((choice) => choice.offered);
  return (
    <Sheet open={open} title={t('travel.title')} onClose={onClose} testId="travel-sheet">
      <p className={styles.sheetHeading}>{t('travel.ways', { place: placeName })}</p>
      <p className={styles.note}>{line}</p>
      {/* What the place is for, said where the fare is paid rather than
          after the player has paid it. */}
      {brief === null ? null : (
        <p className={styles.brief} data-testid="travel-brief">
          <span className={styles.briefLabel}>{brief.label}</span>
          <span className={styles.note}>{brief.doing}</span>
          {brief.paysMinor > 0 ? (
            <span className={styles.briefPays} data-testid="travel-pays">
              {t('map.discovery.pays', { coins: formatCoinsFull(brief.paysMinor) })}
            </span>
          ) : null}
        </p>
      )}
      {runnable.length === 0 ? (
        <p className={styles.refusal} data-testid="travel-none">
          {t('travel.none')}
        </p>
      ) : (
        <ul className={styles.choices}>
          {runnable.map((choice) => {
            const mode = choice.option.mode;
            return (
              <li key={mode.id} className={styles.choice} data-testid={`travel-${mode.id}`}>
                <span className={styles.choiceIcon} aria-hidden="true">
                  {ICON[mode.kind] ?? ICON['walk']}
                </span>
                <span className={styles.choiceText}>
                  <span className={styles.choiceName}>{mode.label}</span>
                  <span className={styles.note}>
                    {t('travel.minutes', { minutes: minutesLabel(choice.option.minutes) })}
                    {mode.waitMinutes > 0
                      ? ` · ${t('travel.wait', {
                          minutes: formatNumber(Math.round(mode.waitMinutes)),
                        })}`
                      : ''}
                  </span>
                </span>
                <span
                  className={cx(styles.fare, !choice.affordable && styles.fareShort)}
                  data-testid={`fare-${mode.id}`}
                >
                  {choice.option.coins === 0
                    ? t('travel.free')
                    : t('travel.fare', { coins: formatCoins(choice.option.coins) })}
                </span>
                <span className={styles.choiceGo}>
                  <Button
                    size="s"
                    onClick={() => {
                      onDepart(mode.id);
                    }}
                    disabled={!choice.affordable}
                    testId={`depart-${mode.id}`}
                  >
                    {t('travel.depart')}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {refusal === null ? null : (
        <p className={styles.refusal} data-testid="travel-refusal" role="status">
          {refusal}
        </p>
      )}
      <p className={styles.note}>{t('travel.cancel.note')}</p>
      <div className={styles.sheetActions}>
        <Button variant="ghost" block onClick={onClose} testId="travel-cancel">
          {t('travel.cancel')}
        </Button>
      </div>
    </Sheet>
  );
}
