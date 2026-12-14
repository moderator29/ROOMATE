/**
 * What is catching up with you.
 *
 * The warning half of the founder's rule: illness builds from causes a
 * player can see, so before anything happens this panel names every cause
 * the risk model counted and how far gone each one is. A raccoon who goes
 * down with something can always point at the row that said it was coming.
 */

import { HeartPulse, Soup, ShowerHead, BedDouble, Trash2 } from '../../ui/icons/index.ts';
import { tl } from '@roomate/content';
import { riskBand, type RiskCause } from '@roomate/sim';
import { Panel } from '../../ui/index.ts';
import styles from './life.module.css';

const ICON = 18;

const CAUSE_ICON: Readonly<Record<RiskCause['id'], React.JSX.Element>> = {
  hunger: <Soup size={ICON} strokeWidth={2.6} />,
  hygiene: <ShowerHead size={ICON} strokeWidth={2.6} />,
  energy: <BedDouble size={ICON} strokeWidth={2.6} />,
  flat: <Trash2 size={ICON} strokeWidth={2.6} />,
};

const CAUSE_LABEL = {
  hunger: 'life.cause.hunger',
  hygiene: 'life.cause.hygiene',
  energy: 'life.cause.energy',
  flat: 'life.cause.flat',
} as const;

export interface WellPanelProps {
  readonly risk: number;
  readonly causes: readonly RiskCause[];
}

export function WellPanel({ risk, causes }: WellPanelProps): React.JSX.Element {
  const band = riskBand(risk);
  const headline =
    band === 'bad'
      ? tl('life.risk.bad')
      : band === 'watch'
        ? tl('life.risk.watch')
        : tl('life.risk.safe');

  return (
    <Panel title={tl('life.risk.heading')} testId="life-risk">
      <p className={styles.line} data-testid="life-risk-band">
        {headline}
      </p>
      {causes.length === 0 ? (
        <p className={styles.quiet}>
          <HeartPulse size={ICON} strokeWidth={2.6} />
          {tl('life.risk.none')}
        </p>
      ) : (
        <>
          <ul className={styles.causes}>
            {causes.map((cause) => (
              <li key={cause.id} className={styles.cause} data-testid={`life-cause-${cause.id}`}>
                {CAUSE_ICON[cause.id]}
                {tl(CAUSE_LABEL[cause.id])}
                <span className={styles.causeBar}>
                  <span
                    className={styles.causeFill}
                    style={{ width: `${String(Math.round(cause.severity * 100))}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.quiet}>{tl('life.risk.fix')}</p>
        </>
      )}
    </Panel>
  );
}
