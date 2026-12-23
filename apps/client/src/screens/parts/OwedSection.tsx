/**
 * What he owes, in the Jar: other players' requests, and the Mend's open
 * bill. The bill is owed whether or not coins can be sent, so it brings the
 * section with it when it is the only thing there.
 */

import { MEND_COPY, t } from '@roomate/content';
import type { MoneyRequest } from '@roomate/sim';
import { LifeQuiet, LifeSection } from '../lifekit/LifeSection.tsx';
import { MendBillRow } from './MendBillRow.tsx';
import { RequestRow } from './RequestRow.tsx';
import styles from './owedSection.module.css';

export interface OwedSectionProps {
  /** Requests to answer, or null where coins cannot be sent at all. */
  readonly requests: readonly MoneyRequest[] | null;
  /** The Mend's open bill, minor units; zero is none. */
  readonly mendMinor: number;
  readonly busyId: number | null;
  readonly refusals: Readonly<Record<number, string>>;
  readonly onPay: (id: number) => void;
  readonly onDecline: (id: number) => void;
}

export function OwedSection({
  requests,
  mendMinor,
  busyId,
  refusals,
  onPay,
  onDecline,
}: OwedSectionProps): React.JSX.Element | null {
  if (requests === null && mendMinor === 0) return null;
  const rows = requests ?? [];
  const count = rows.length + (mendMinor > 0 ? 1 : 0);
  return (
    <LifeSection title={t('jar.owe.heading')} count={count} urgent testId="jar-owed">
      {count === 0 ? (
        <LifeQuiet>{t('jar.owe.none')}</LifeQuiet>
      ) : (
        <ul className={styles.rows}>
          {mendMinor > 0 ? (
            <MendBillRow name={MEND_COPY.deskTitle} amountMinor={mendMinor} />
          ) : null}
          {rows.map((request) => (
            <RequestRow
              key={request.id}
              request={request}
              side="owed"
              busy={busyId === request.id}
              refusal={refusals[request.id] ?? null}
              onPay={() => {
                onPay(request.id);
              }}
              onDecline={() => {
                onDecline(request.id);
              }}
            />
          ))}
        </ul>
      )}
    </LifeSection>
  );
}
