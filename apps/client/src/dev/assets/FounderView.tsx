/**
 * What needs the founder: candidates only his account can fetch, and
 * candidates that cost money, with the price.
 *
 * The same list as `docs/design/ASSET-FOUNDER-LIST.md`, from the same
 * function, so the page and the document cannot disagree. Nothing here has
 * been bought and no account has been used.
 */

import { HandCoins } from 'lucide-react';
import type { AssetEntry } from '../../../../../packages/shared/src/assetRegister.ts';
import { founderList, standing } from '../../../../../packages/shared/src/assetLists.ts';
import { EmptyState } from '../../ui/EmptyState.tsx';
import { LicenceBadge } from './Badges.tsx';
import { Command } from './Command.tsx';
import { galleryUrl } from './data.ts';
import styles from './gallery.module.css';

function Rows({
  assets,
  withPrice,
  onInspect,
}: {
  readonly assets: readonly AssetEntry[];
  readonly withPrice: boolean;
  readonly onInspect: (id: string) => void;
}): React.JSX.Element {
  if (assets.length === 0) return <p className={styles.hint}>Nothing at the moment.</p>;
  return (
    <ul className={styles.decisionList}>
      {assets.map((asset) => (
        <li key={asset.id} className={styles.founderRow} data-testid={`founder-${asset.id}`}>
          <button
            type="button"
            className={styles.founderLook}
            aria-label={`Inspect ${asset.name}`}
            onClick={() => {
              onInspect(asset.id);
            }}
          >
            {asset.previews[0] === undefined ? (
              <span className={styles.decisionBlank}>No picture</span>
            ) : (
              <img src={galleryUrl(asset.previews[0])} alt="" loading="lazy" />
            )}
          </button>
          <div className={styles.decisionFacts}>
            <button
              type="button"
              className={styles.linkKey}
              onClick={() => {
                onInspect(asset.id);
              }}
            >
              {asset.name}
            </button>
            <p className={styles.decisionMeta}>
              {asset.source.creator}, {asset.source.site} · {asset.category} / {asset.subcategory}
            </p>
            <p className={styles.decisionUse}>{asset.intendedUse}</p>
          </div>
          <div className={styles.founderSide}>
            {withPrice && (
              <span className={styles.price}>{asset.source.price ?? 'Price not recorded'}</span>
            )}
            <span
              className={styles.standing}
              data-wanted={standing(asset) !== 'Found, not yet shortlisted'}
            >
              {standing(asset)}
            </span>
            <LicenceBadge asset={asset} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export interface FounderViewProps {
  readonly assets: readonly AssetEntry[];
  readonly onInspect: (id: string) => void;
}

export function FounderView({ assets, onInspect }: FounderViewProps): React.JSX.Element {
  const list = founderList(assets);
  if (list.needsAccount.length === 0 && list.paid.length === 0) {
    return (
      <div className={styles.message}>
        <EmptyState
          icon={<HandCoins aria-hidden />}
          title="Nothing needs the founder"
          line="No candidate needs an account or costs money."
        />
      </div>
    );
  }
  return (
    <div data-testid="founder-view">
      <p className={styles.hint}>
        Nothing here has been bought and no account has been used. The same list is written to
        docs/design/ASSET-FOUNDER-LIST.md.
      </p>
      <Command text="pnpm assets:founder-list" />
      <section className={styles.decisionGroup}>
        <h2 className={styles.groupHead}>
          Needs your account
          <span className={styles.branchCount}>{list.needsAccount.length}</span>
        </h2>
        <Rows assets={list.needsAccount} withPrice={false} onInspect={onInspect} />
      </section>
      <section className={styles.decisionGroup}>
        <h2 className={styles.groupHead}>
          Paid, with price
          <span className={styles.branchCount}>{list.paid.length}</span>
        </h2>
        <Rows assets={list.paid} withPrice onInspect={onInspect} />
      </section>
    </div>
  );
}
