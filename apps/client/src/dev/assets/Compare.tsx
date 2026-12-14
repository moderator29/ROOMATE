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
import { LicenceBadge, StatusBadge } from './Badges.tsx';
import { formatBytes, formatCount, galleryUrl } from './data.ts';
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

export function Compare({ assets, onRemove, onInspect, onClose }: CompareProps): React.JSX.Element {
  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS);
  const [linked, setLinked] = useState(true);
  return (
    <section className={styles.compare} aria-label="Compare candidates" data-testid="compare">
      <header className={styles.compareHead}>
        <h2>Compare</h2>
        <ViewerToolbar settings={settings} onChange={setSettings} />
        <button
          type="button"
          className={styles.toolKey}
          aria-pressed={linked}
          onClick={() => {
            setLinked(!linked);
          }}
        >
          {linked ? <Link2 size={18} aria-hidden /> : <Link2Off size={18} aria-hidden />}
          {linked ? 'Cameras linked' : 'Cameras free'}
        </button>
        <button
          type="button"
          className={styles.toolIcon}
          aria-label="Close compare"
          onClick={onClose}
        >
          <X size={22} aria-hidden />
        </button>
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
              <button
                type="button"
                className={styles.toolIcon}
                aria-label={`Remove ${asset.name} from compare`}
                onClick={() => {
                  onRemove(asset.id);
                }}
              >
                <X size={18} aria-hidden />
              </button>
            </header>
            <div className={styles.compareStage}>
              {asset.candidateFile !== null ? (
                <ModelViewer
                  src={galleryUrl(asset.candidateFile)}
                  viewerId={`compare-${asset.id}`}
                  synced={linked}
                  settings={settings}
                  label={asset.name}
                />
              ) : asset.previews[0] !== undefined ? (
                <img
                  className={styles.still}
                  src={galleryUrl(asset.previews[0])}
                  alt={asset.name}
                />
              ) : (
                <p className={styles.viewerNote}>No file and no preview yet.</p>
              )}
            </div>
            <div className={styles.compareBadges}>
              <StatusBadge status={asset.status} />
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
