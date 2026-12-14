/**
 * Tonight, and what it comes to.
 *
 * The other half of the founder's rule: a chosen Spell states its price
 * before anybody commits. The quote is worked out by `quoteNight` in the
 * sim out of the night's own tuning — the door for each head, a round for
 * everybody who came, and one ride home — and every line of it is shown,
 * so the total on the button is never a number the player has to trust.
 */

import { Martini, TriangleAlert } from '../lifekit/icons.ts';
import { tl, type CharacterId, type LifeCopyId } from '@roomate/content';
import { canAffordNight, quoteNight, type NightLine } from '@roomate/sim';
import { Button, SegmentedControl } from '../../ui/index.ts';
import { LifeSection } from '../lifekit/LifeSection.tsx';
import { Coins } from '../parts/Coins.tsx';
import { shortName } from './lifeStore.ts';
import styles from './life.module.css';

const ICON = 18;

const LINE_LABEL: Readonly<Record<NightLine['id'], LifeCopyId>> = {
  door: 'life.night.door',
  round: 'life.night.round',
  ride: 'life.night.ride',
};

export interface NightPanelProps {
  /** The other two raccoons in the flat: whoever the player is not. */
  readonly carers: readonly CharacterId[];
  readonly guests: number;
  readonly onGuests: (guests: number) => void;
  readonly purseMinor: number;
  readonly onGo: () => void;
  readonly refusal: string | null;
}

export function NightPanel({
  carers,
  guests,
  onGuests,
  purseMinor,
  onGo,
  refusal,
}: NightPanelProps): React.JSX.Element {
  const quote = quoteNight(guests);
  const afford = canAffordNight(quote, purseMinor);

  const options = [
    { id: '0', label: tl('life.night.alone') },
    { id: '1', label: shortName(carers[0] ?? 'boss') },
    { id: '2', label: tl('life.night.both') },
  ];

  return (
    <LifeSection title={tl('life.night.heading')} testId="life-night">
      <div className={styles.who}>
        <SegmentedControl
          label={tl('life.night.who')}
          options={options}
          value={String(quote.guests)}
          onChange={(id) => {
            onGuests(Number.parseInt(id, 10));
          }}
          block
          testId="life-night-company"
        />
      </div>
      <ul className={styles.quote}>
        {quote.lines.map((line) => (
          <li key={line.id} className={styles.quoteRow}>
            <span>{tl(LINE_LABEL[line.id])}</span>
            <Coins amountMinor={line.amountMinor} size="small" exact />
          </li>
        ))}
        <li className={`${styles.quoteRow} ${styles.quoteTotal}`}>
          <span>{tl('life.night.quote')}</span>
          <Coins amountMinor={quote.totalMinor} exact testId="life-night-total" />
        </li>
      </ul>
      <Button
        block
        icon={<Martini size={ICON} />}
        disabled={!afford}
        onClick={onGo}
        testId="life-night-go"
      >
        {tl('life.night.go')}
      </Button>
      {refusal === null ? null : (
        <p className={styles.refusal} data-testid="life-refusal">
          <TriangleAlert size={ICON} />
          {refusal}
        </p>
      )}
    </LifeSection>
  );
}
