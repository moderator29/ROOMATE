/**
 * Side by side: two to four candidates for the same slot, turned together.
 *
 * One toolbar drives every viewer and, with the cameras linked, turning one
 * model turns them all to the same side at the same relative zoom, so the
 * comparison is of the models and not of the angles they happened to be at.
 */

import { Link2, Link2Off, X } from 'lucide-react';
import { useState } from 'react';
import type { AssetEntry } from '../../../../../packages/shared/src/assetRegister.ts';
import { Chip } from '../../ui/Chip.tsx';
import { IconButton } from '../../ui/IconButton.tsx';
import { LicenceBadge, StatusBadge, VerdictBadge } from './Badges.tsx';
import {
  fetchCommand,
  formatBytes,
  formatCount,
  galleryUrl,
  missingFileReason,
  useCachedFile,
} from './data.ts';
import { DEFAULT_SETTINGS, ModelViewer, type ViewerSettings } from './ModelViewer.tsx';
import { ViewerToolbar } from './ViewerToolbar.tsx';
import styles from './gallery.module.css';

export interface CompareProps {
  readonly assets: readonly AssetEntry[];
  readonly onRemove: (id: string) => void;
  readonly onInspect: (id: string) => void;
  readonly onClose: () => void;
}

function rows(asset: AssetEntry): readonly (readonly [string, string])[] {
  const { technical } = asset;
  const textureBytes = technical.textureFiles.reduce((sum, texture) => sum + texture.bytes, 0);
  return [
    ['Triangles', formatCount(technical.triangles)],
    [
      'Size',
      technical.sizeMetres === null
        ? 'Not measured'
        : `${technical.sizeMetres.map((value) => value.toFixed(2)).join(' x ')} m`,
    ],
    [
      'Textures',
      technical.textureFiles.length === 0
        ? technical.textures || 'Not measured'
        : `${String(technical.textureFiles.length)} files, ${formatBytes(textureBytes)}`,
    ],
    ['File', formatBytes(technical.downloadBytes)],
    ['Creator', `${asset.source.creator}, ${asset.source.site}`],
    ['Use', asset.intendedUse],
  ];
}

/** The model when its file is in the cache; otherwise its first picture, and why. */
function CompareStage({
  asset,
  linked,
  settings,
}: {
  readonly asset: AssetEntry;
  readonly linked: boolean;
  readonly settings: ViewerSettings;
}): React.JSX.Element {
  const cache = useCachedFile(asset.candidateFile);
  const picture = asset.previews[0];
  const reason =
    asset.candidateFile !== null
      ? `File not in the local cache. Run ${fetchCommand(asset)}`
      : missingFileReason(asset);
  return (
    <div className={styles.compareStage}>
      {asset.candidateFile !== null && cache === 'present' && (
        <ModelViewer
          src={galleryUrl(asset.candidateFile)}
          viewerId={`compare-${asset.id}`}
          synced={linked}
          settings={settings}
          label={asset.name}
        />
      )}
      {cache === 'absent' && picture !== undefined && (
        <>
          <img className={styles.still} src={galleryUrl(picture)} alt={asset.name} />
          <p className={styles.noFile}>{reason}</p>
        </>
      )}
      {cache === 'absent' && picture === undefined && (
        <p className={styles.viewerNote}>{reason}. No picture either.</p>
      )}
    </div>
  );
}

export function Compare({ assets, onRemove, onInspect, onClose }: CompareProps): React.JSX.Element {
  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS);
  const [linked, setLinked] = useState(true);
  return (
    <section className={styles.compare} aria-label="Compare candidates" data-testid="compare">
      <header className={styles.compareHead}>
        <h2>Compare</h2>
        <ViewerToolbar settings={settings} onChange={setSettings} />
        <Chip
          selected={linked}
          icon={linked ? <Link2 aria-hidden /> : <Link2Off aria-hidden />}
          testId="toggle-linked"
          onClick={() => {
            setLinked(!linked);
          }}
        >
          {linked ? 'Cameras linked' : 'Cameras free'}
        </Chip>
        <IconButton icon={<X aria-hidden />} label="Close compare" onClick={onClose} />
      </header>
      <div className={styles.compareColumns} style={{ ['--columns' as string]: assets.length }}>
        {assets.map((asset) => (
          <article key={asset.id} className={styles.compareColumn}>
            <header className={styles.compareName}>
              <button
                type="button"
                className={styles.linkKey}
                onClick={() => {
                  onInspect(asset.id);
                }}
              >
                {asset.name}
              </button>
              <IconButton
                icon={<X aria-hidden />}
                label={`Remove ${asset.name} from compare`}
                onClick={() => {
                  onRemove(asset.id);
                }}
              />
            </header>
            <CompareStage asset={asset} linked={linked} settings={settings} />
            <div className={styles.compareBadges}>
              <StatusBadge status={asset.status} />
              <VerdictBadge asset={asset} />
              <LicenceBadge asset={asset} />
            </div>
            <dl className={styles.compareFacts}>
              {rows(asset).map(([label, value]) => (
                <div key={label} className={styles.fact}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
