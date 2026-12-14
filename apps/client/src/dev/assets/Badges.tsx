/** The two badges every card and panel carries: the licence and the status. */

import { BadgeCheck, CircleAlert, Coins, Hourglass, Lock, Scale } from 'lucide-react';
import {
  STATUS_LABELS,
  type AssetEntry,
  type AssetStatus,
} from '../../../../../packages/shared/src/assetRegister.ts';
import { licenceKind } from './data.ts';
import styles from './gallery.module.css';

const SHORT_STATUS: Readonly<Record<AssetStatus, string>> = {
  ...STATUS_LABELS,
  approved: 'Approved',
  assigned: 'Assigned',
  verified: 'Verified',
};

export function shortStatus(status: AssetStatus): string {
  return SHORT_STATUS[status];
}

export function StatusBadge({ status }: { readonly status: AssetStatus }): React.JSX.Element {
  return (
    <span className={styles.status} data-status={status} title={STATUS_LABELS[status]}>
      {SHORT_STATUS[status]}
    </span>
  );
}

/** The coordinator wants it, on conditions. Not an approval, and drawn so it cannot pass for one. */
export function VerdictBadge({ asset }: { readonly asset: AssetEntry }): React.JSX.Element | null {
  if (asset.decision.verdict !== 'conditional-approve') return null;
  return (
    <span className={styles.verdict} title={asset.decision.conditions ?? ''}>
      <Hourglass size={16} aria-hidden />
      Conditional
    </span>
  );
}

export function LicenceBadge({ asset }: { readonly asset: AssetEntry }): React.JSX.Element {
  const kind = licenceKind(asset);
  const Icon = kind === 'public-domain' ? BadgeCheck : kind === 'attribution' ? Scale : CircleAlert;
  const meaning =
    kind === 'public-domain'
      ? 'Commercial use, no credit needed'
      : kind === 'attribution'
        ? 'Commercial use with a credit'
        : 'Not cleared for the game as it stands';
  return (
    <span className={styles.licence} data-kind={kind} title={`${asset.licence.name}: ${meaning}`}>
      <Icon size={16} aria-hidden />
      <span className={styles.clip}>{asset.licence.name}</span>
    </span>
  );
}

/** Small marks for the two things that stop a download: an account and a price. */
export function AccessMarks({ asset }: { readonly asset: AssetEntry }): React.JSX.Element | null {
  const { needsAccount, paid, price } = asset.source;
  if (!needsAccount && !paid) return null;
  return (
    <span className={styles.access}>
      {needsAccount && (
        <span className={styles.accessMark} title="The download needs an account">
          <Lock size={16} aria-hidden />
          Account
        </span>
      )}
      {paid && (
        <span className={styles.accessMark} title="Paid: needs the founder's word">
          <Coins size={16} aria-hidden />
          {price ?? 'Paid'}
        </span>
      )}
    </span>
  );
}
