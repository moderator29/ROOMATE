/**
 * Decisions waiting: the main coordinator's review, on one screen.
 *
 * Every Shortlisted candidate the coordinator has not ruled on, grouped by
 * the lane that asked. Each row carries what the ruling needs: the saved
 * angles, the licence, what blocks a download, the triangles, what it is
 * for, the lane's own reason, and the command for each possible ruling.
 * The pictures open the inspection panel, because an approval is given
 * "after looking at it from several angles", not from a thumbnail.
 */

import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import {
  MAIN_COORDINATOR,
  type AssetEntry,
} from '../../../../../packages/shared/src/assetRegister.ts';
import { decisionsWaiting } from '../../../../../packages/shared/src/assetLists.ts';
import { Chip } from '../../ui/Chip.tsx';
import { EmptyState } from '../../ui/EmptyState.tsx';
import { AccessMarks, LicenceBadge } from './Badges.tsx';
import { Command } from './Command.tsx';
import { formatCount, galleryUrl, missingFileReason } from './data.ts';
import styles from './gallery.module.css';

const RULINGS = ['approve', 'conditional', 'reject', 'send-back'] as const;
type Ruling = (typeof RULINGS)[number];

const RULING_LABELS: Readonly<Record<Ruling, string>> = {
  approve: 'Approve',
  conditional: 'Conditional',
  reject: 'Reject',
  'send-back': 'Send back',
};

function rulingCommand(asset: AssetEntry, ruling: Ruling): string {
  const base = `pnpm assets:status ${asset.id}`;
  const by = `--by ${MAIN_COORDINATOR}`;
  switch (ruling) {
    case 'approve':
      return `${base} approved ${by} --licence-by ${MAIN_COORDINATOR} --why "<reason>"`;
    case 'conditional':
      return `${base} shortlisted ${by} --lane ${asset.addedBy} --why "<decision>" --conditions "<what must happen first>"`;
    case 'reject':
      return `${base} rejected ${by} --why "<reason>"`;
    case 'send-back':
      return `${base} needs-improvement ${by} --why "<what to fix>"`;
  }
}

function Row({
  asset,
  onInspect,
}: {
  readonly asset: AssetEntry;
  readonly onInspect: () => void;
}): React.JSX.Element {
  /** A candidate with nothing to look at cannot be approved, so that ruling is not offered first. */
  const [ruling, setRuling] = useState<Ruling>(
    asset.candidateFile === null ? 'conditional' : 'approve',
  );
  const noFile = missingFileReason(asset);
  return (
    <li className={styles.decision} data-testid={`decision-${asset.id}`}>
      <button
        type="button"
        className={styles.decisionLook}
        aria-label={`Inspect ${asset.name}`}
        onClick={onInspect}
      >
        {asset.previews.length === 0 ? (
          <span className={styles.decisionBlank}>No picture</span>
        ) : (
          asset.previews
            .slice(0, 4)
            .map((path) => <img key={path} src={galleryUrl(path)} alt="" loading="lazy" />)
        )}
      </button>
      <div className={styles.decisionFacts}>
        <button type="button" className={styles.linkKey} onClick={onInspect}>
          {asset.name}
        </button>
        <p className={styles.decisionMeta}>
          {asset.category} / {asset.subcategory} · {asset.source.creator}, {asset.source.site} ·{' '}
          {asset.technical.triangles === null
            ? 'triangles not measured'
            : `${formatCount(asset.technical.triangles)} triangles`}
        </p>
        <div className={styles.compareBadges}>
          <LicenceBadge asset={asset} />
          <AccessMarks asset={asset} />
          {noFile !== null && <span className={styles.accessMark}>{noFile}</span>}
        </div>
        <p className={styles.decisionUse}>
          <strong>For:</strong> {asset.intendedUse}
        </p>
        {asset.replaces !== null && (
          <p className={styles.decisionUse}>
            <strong>Replaces:</strong> {asset.replaces}
          </p>
        )}
        <p className={styles.decisionUse}>
          <strong>{asset.decision.by ?? asset.addedBy} says:</strong>{' '}
          {asset.decision.why ?? 'No reason given.'}
        </p>
        {asset.notes.map((note, index) => (
          <p key={`${note.on}-${String(index)}`} className={styles.decisionNote}>
            <strong>Note, {note.by}:</strong> {note.text}
          </p>
        ))}
      </div>
      <div className={styles.decisionRule}>
        <div className={styles.toolGroup} role="group" aria-label={`Ruling for ${asset.name}`}>
          {RULINGS.map((each) => (
            <Chip
              key={each}
              selected={ruling === each}
              onClick={() => {
                setRuling(each);
              }}
            >
              {RULING_LABELS[each]}
            </Chip>
          ))}
        </div>
        <Command text={rulingCommand(asset, ruling)} />
      </div>
    </li>
  );
}

export interface DecisionsProps {
  readonly assets: readonly AssetEntry[];
  readonly onInspect: (id: string) => void;
}

export function Decisions({ assets, onInspect }: DecisionsProps): React.JSX.Element {
  const groups = decisionsWaiting(assets);
  if (groups.length === 0) {
    return (
      <div className={styles.message}>
        <EmptyState
          icon={<ClipboardCheck aria-hidden />}
          title="Nothing is waiting"
          line="Every shortlisted candidate has a ruling. New ones appear here when a lane shortlists them."
        />
      </div>
    );
  }
  return (
    <div data-testid="decisions">
      {groups.map((group) => (
        <section key={group.lane} className={styles.decisionGroup}>
          <h2 className={styles.groupHead}>
            Asked by {group.lane}
            <span className={styles.branchCount}>{group.assets.length}</span>
          </h2>
          <ul className={styles.decisionList}>
            {group.assets.map((asset) => (
              <Row
                key={asset.id}
                asset={asset}
                onInspect={() => {
                  onInspect(asset.id);
                }}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
