/**
 * The inspection panel: one candidate, everything known about it.
 *
 * §4 of the founder's gallery document, in order: a large preview and the
 * saved angles, the model turning in 3D, then who made it, where it came
 * from, what the licence allows, what the file contains, how it would
 * perform, and the decision record. The panel never writes: it shows the
 * command that would, so the approval rule stays in one place.
 */

import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Contrast,
  ExternalLink,
  Rotate3d,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  MAIN_COORDINATOR,
  STATUS_LABELS,
  isApprovedStatus,
  type AssetEntry,
} from '../../../../../packages/shared/src/assetRegister.ts';
import { Chip } from '../../ui/Chip.tsx';
import { Command } from './Command.tsx';
import { IconButton } from '../../ui/IconButton.tsx';
import { AccessMarks, LicenceBadge, StatusBadge, VerdictBadge } from './Badges.tsx';
import {
  fetchCommand,
  formatBytes,
  formatCount,
  galleryUrl,
  missingFileReason,
  useCachedFile,
} from './data.ts';
import { DEFAULT_SETTINGS, ModelViewer, type ViewerSettings } from './ModelViewer.tsx';
import { Pipeline } from './Pipeline.tsx';
import { ViewerToolbar } from './ViewerToolbar.tsx';
import styles from './gallery.module.css';

/** The one triangle budget the project has written down: a raccoon (CLAUDE.md §9). */
const RACCOON_TRIANGLES = 12_000;

function yesNo(value: boolean): React.JSX.Element {
  return <span data-answer={value ? 'yes' : 'no'}>{value ? 'Yes' : 'No'}</span>;
}

function Fact({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The moves that make sense from where this candidate stands. */
function nextCommands(asset: AssetEntry): { readonly label: string; readonly text: string }[] {
  const base = `pnpm assets:status ${asset.id}`;
  const why = '--why "<reason>"';
  switch (asset.status) {
    case 'approved':
      return [
        {
          label: 'Assign to an implementation lane (main coordinator)',
          text: `${base} assigned --by ${MAIN_COORDINATOR} --lane <lane> ${why}`,
        },
        { label: 'Send back', text: `${base} needs-improvement --by <who> ${why}` },
      ];
    case 'assigned':
      return [
        { label: 'Mark integrated', text: `${base} integrated --by <lane> ${why}` },
        { label: 'Send back: incompatible', text: `${base} needs-improvement --by <lane> ${why}` },
      ];
    case 'integrated':
      return [{ label: 'Mark tested and verified', text: `${base} verified --by <who> ${why}` }];
    case 'verified':
      return [];
    default:
      return [
        ...(asset.status === 'shortlisted'
          ? []
          : [{ label: 'Shortlist', text: `${base} shortlisted --by <lane> ${why}` }]),
        {
          label: 'Approve (main coordinator only)',
          text: `${base} approved --by ${MAIN_COORDINATOR} --licence-by ${MAIN_COORDINATOR} ${why}`,
        },
        { label: 'Needs improvement', text: `${base} needs-improvement --by <who> ${why}` },
        ...(asset.status === 'rejected'
          ? []
          : [{ label: 'Reject', text: `${base} rejected --by <who> ${why}` }]),
      ];
  }
}

function compatibility(asset: AssetEntry): string {
  const formats = asset.technical.formats.map((format) => format.toLowerCase());
  if (asset.candidateFile?.toLowerCase().endsWith('.glb') === true) {
    return 'A .glb is in the repository and opens in the engine as it is. The intake still has to compress it.';
  }
  if (formats.includes('glb') || formats.includes('gltf')) {
    return 'The source offers glTF, which the engine reads. The file has not been downloaded.';
  }
  return `No glTF at the source (${formats.join(', ')}): it needs converting before it can be judged in 3D.`;
}

function performance(asset: AssetEntry): string[] {
  const notes: string[] = [];
  const { triangles, textureFiles, downloadBytes } = asset.technical;
  if (triangles !== null) {
    const share = Math.round((triangles / RACCOON_TRIANGLES) * 100);
    notes.push(
      `${triangles.toLocaleString('en')} triangles: ${String(share)}% of one raccoon's 12,000.`,
    );
  }
  if (textureFiles.length > 0) {
    const bytes = textureFiles.reduce((sum, texture) => sum + texture.bytes, 0);
    const largest = Math.max(
      ...textureFiles.map((texture) => Math.max(texture.width, texture.height)),
    );
    notes.push(
      `${String(textureFiles.length)} textures up to ${String(largest)} px, ${formatBytes(bytes)}${
        downloadBytes !== null && downloadBytes > 0
          ? `: ${String(Math.round((bytes / downloadBytes) * 100))}% of the file`
          : ''
      }.`,
    );
  }
  if (notes.length === 0) notes.push('Not measured yet. Run pnpm assets:preview on the file.');
  return notes;
}

export interface InspectorProps {
  readonly asset: AssetEntry;
  readonly inCompare: boolean;
  readonly onToggleCompare: () => void;
  readonly onClose: () => void;
}

export function Inspector({
  asset,
  inCompare,
  onToggleCompare,
  onClose,
}: InspectorProps): React.JSX.Element {
  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS);
  /** A saved still shown over the viewer, or null for the live model. */
  const [still, setStill] = useState<string | null>(null);
  /** Two viewers of the one model: as scanned, and through the material pass. */
  const [split, setSplit] = useState(false);
  const { source, licence, technical, decision } = asset;
  const cache = useCachedFile(asset.candidateFile);
  const hasModel = asset.candidateFile !== null && cache === 'present';
  /** In the register, but not fetched onto this machine. */
  const notCached = asset.candidateFile !== null && cache === 'absent';
  const shownStill =
    still ?? (hasModel || cache === 'checking' ? null : (asset.previews[0] ?? null));
  const noFile = notCached ? 'File not in the local cache' : missingFileReason(asset);
  /** Steps through the saved pictures when there is no model to turn. */
  const turn = (by: -1 | 1): void => {
    const count = asset.previews.length;
    if (count === 0) return;
    const at = shownStill === null ? 0 : asset.previews.indexOf(shownStill);
    setStill(asset.previews[(at + by + count) % count] ?? null);
  };

  return (
    <aside className={styles.sheet} aria-label={`Inspect ${asset.name}`} data-testid="inspector">
      <header className={styles.sheetHead}>
        <div className={styles.sheetTitle}>
          <h2>{asset.name}</h2>
          <p>
            {asset.category} / {asset.subcategory}
          </p>
        </div>
        <StatusBadge status={asset.status} />
        <VerdictBadge asset={asset} />
        <Chip selected={inCompare} icon={<Columns2 aria-hidden />} onClick={onToggleCompare}>
          {inCompare ? 'In compare' : 'Compare'}
        </Chip>
        <IconButton
          icon={<X aria-hidden />}
          label="Close"
          onClick={onClose}
          testId="close-inspector"
        />
      </header>

      <div className={styles.sheetBody}>
        <section className={styles.look}>
          <div className={styles.lookStage}>
            {hasModel && asset.candidateFile !== null && !split && (
              <ModelViewer
                key={asset.id}
                src={galleryUrl(asset.candidateFile)}
                viewerId={`inspect-${asset.id}`}
                settings={settings}
                label={asset.name}
                {...(settings.materialPass ? { caption: 'Material pass' } : {})}
              />
            )}
            {hasModel && asset.candidateFile !== null && split && (
              <div className={styles.splitStage} data-testid="split-stage">
                <ModelViewer
                  src={galleryUrl(asset.candidateFile)}
                  viewerId={`inspect-${asset.id}-raw`}
                  synced
                  settings={{ ...settings, materialPass: false }}
                  label={`${asset.name}, as scanned`}
                  caption="As scanned"
                />
                <ModelViewer
                  src={galleryUrl(asset.candidateFile)}
                  viewerId={`inspect-${asset.id}-pass`}
                  synced
                  settings={{ ...settings, materialPass: true }}
                  label={`${asset.name}, material pass`}
                  caption="Material pass"
                />
              </div>
            )}
            {shownStill !== null && (
              <img
                className={styles.still}
                src={galleryUrl(shownStill)}
                alt={`${asset.name}, saved view`}
              />
            )}
            {noFile !== null && (
              <p className={styles.noFile} data-testid="no-file">
                {noFile}
              </p>
            )}
            {notCached && (
              <div className={styles.fetchHint} data-testid="fetch-hint">
                <span>Run this to turn it in 3D, then reload:</span>
                <Command text={fetchCommand(asset)} />
              </div>
            )}
            {!hasModel && cache !== 'checking' && asset.previews.length > 1 && (
              <div className={styles.carouselKeys}>
                <IconButton
                  icon={<ChevronLeft aria-hidden />}
                  label="Previous picture"
                  onClick={() => {
                    turn(-1);
                  }}
                />
                <span className={styles.carouselCount}>
                  {shownStill === null ? 1 : asset.previews.indexOf(shownStill) + 1} of{' '}
                  {asset.previews.length}
                </span>
                <IconButton
                  icon={<ChevronRight aria-hidden />}
                  label="Next picture"
                  onClick={() => {
                    turn(1);
                  }}
                />
              </div>
            )}
            {!hasModel && cache !== 'checking' && asset.previews.length === 0 && (
              <p className={styles.viewerNote}>No picture yet either.</p>
            )}
          </div>
          {hasModel && (
            <div className={styles.lookTools}>
              <ViewerToolbar settings={settings} onChange={setSettings} />
              <Chip
                selected={split}
                icon={<Contrast aria-hidden />}
                testId="toggle-split"
                onClick={() => {
                  setSplit(!split);
                  setStill(null);
                }}
              >
                Raw and pass
              </Chip>
            </div>
          )}
          {asset.previews.length > 0 && cache !== 'checking' && (
            <div className={styles.stills} aria-label="Saved views">
              {hasModel && (
                <button
                  type="button"
                  className={styles.stillKey}
                  aria-pressed={still === null}
                  onClick={() => {
                    setStill(null);
                  }}
                >
                  <Rotate3d size={22} aria-hidden />
                  <span>3D</span>
                </button>
              )}
              {asset.previews.map((path) => (
                <button
                  key={path}
                  type="button"
                  className={styles.stillKey}
                  aria-pressed={shownStill === path}
                  aria-label={`Saved view ${path.split('/').pop() ?? ''}`}
                  onClick={() => {
                    setStill(path);
                  }}
                >
                  <img src={galleryUrl(path)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className={styles.facts}>
          <Pipeline current={asset.status} />

          <h3>Source</h3>
          <dl className={styles.factList}>
            <Fact label="Identifier">
              <code>{asset.id}</code>
            </Fact>
            <Fact label="Creator">{source.creator}</Fact>
            <Fact label="Marketplace">{source.site}</Fact>
            <Fact label="Source page">
              <a href={source.url} target="_blank" rel="noreferrer noopener">
                {source.url.replace(/^https?:\/\//, '')}
                <ExternalLink size={16} aria-hidden />
              </a>
            </Fact>
            <Fact label="Download">
              {source.paid ? `Paid: ${source.price ?? 'price not recorded'}` : 'Free'}
              {source.needsAccount ? ', needs an account' : ', no account needed'}
              {asset.candidateFile === null
                ? '. Not fetched.'
                : cache === 'present'
                  ? '. In the local cache.'
                  : '. Not in the local cache yet.'}
              <AccessMarks asset={asset} />
            </Fact>
          </dl>

          <h3>Licence</h3>
          <dl className={styles.factList}>
            <Fact label="Licence">
              <LicenceBadge asset={asset} />
              <a href={licence.url} target="_blank" rel="noreferrer noopener">
                Read it
                <ExternalLink size={16} aria-hidden />
              </a>
            </Fact>
            <Fact label="Commercial use">{yesNo(licence.commercialUse)}</Fact>
            <Fact label="Modification">{yesNo(licence.modification)}</Fact>
            <Fact label="Served to a browser">{yesNo(licence.redistribution)}</Fact>
            <Fact label="Credit line">{licence.attribution ?? 'None needed'}</Fact>
            <Fact label="Licence read by">{decision.licenceVerifiedBy ?? 'Nobody yet'}</Fact>
          </dl>

          <h3>File</h3>
          <dl className={styles.factList}>
            <Fact label="Formats">{technical.formats.join(', ')}</Fact>
            <Fact label="Download size">{formatBytes(technical.downloadBytes)}</Fact>
            <Fact label="Triangles">{formatCount(technical.triangles)}</Fact>
            <Fact label="Vertices">{formatCount(technical.vertices)}</Fact>
            <Fact label="Materials">{formatCount(technical.materials)}</Fact>
            <Fact label="Textures">{technical.textures || 'Not described'}</Fact>
            {technical.textureFiles.length > 0 && (
              <Fact label="Texture files">
                <ul className={styles.plainList}>
                  {technical.textureFiles.map((texture) => (
                    <li key={texture.name}>
                      {texture.name}: {texture.width} x {texture.height},{' '}
                      {texture.mimeType.replace('image/', '')}, {formatBytes(texture.bytes)}
                    </li>
                  ))}
                </ul>
              </Fact>
            )}
            <Fact label="Scale">{technical.scale || 'Not described'}</Fact>
            <Fact label="Size">
              {technical.sizeMetres === null
                ? 'Not measured'
                : `${technical.sizeMetres.map((value) => value.toFixed(2)).join(' x ')} m (width, height, depth)`}
            </Fact>
            <Fact label="Rigged">{yesNo(technical.rigged)}</Fact>
            <Fact label="Animations">
              {technical.animations.length > 0
                ? technical.animations.join(', ')
                : technical.animated
                  ? 'Yes, not listed'
                  : 'None'}
            </Fact>
            <Fact label="Compatibility">{compatibility(asset)}</Fact>
            <Fact label="Performance">
              <ul className={styles.plainList}>
                {performance(asset).map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </Fact>
          </dl>

          <h3>Use</h3>
          <dl className={styles.factList}>
            <Fact label="Intended use">{asset.intendedUse}</Fact>
            <Fact label="Replaces">{asset.replaces ?? 'Nothing named yet'}</Fact>
            <Fact label="Quality notes">{asset.qualityNotes || 'None yet'}</Fact>
          </dl>

          <h3>Decision record</h3>
          <dl className={styles.factList}>
            <Fact label="Status">{STATUS_LABELS[asset.status]}</Fact>
            <Fact label="Decided by">
              {decision.by ?? 'Nobody yet'}
              {decision.on === null ? '' : `, ${decision.on}`}
            </Fact>
            <Fact label="Why">{decision.why ?? 'No reason recorded'}</Fact>
            {decision.verdict === 'conditional-approve' && (
              <Fact label="Verdict">
                <VerdictBadge asset={asset} />
                Conditional approval. Not cleared for the game; the intake refuses it.
              </Fact>
            )}
            {decision.conditions !== null && <Fact label="Conditions">{decision.conditions}</Fact>}
            <Fact label="Approved by">
              {isApprovedStatus(asset.status) && decision.approvedBy !== null
                ? `${decision.approvedBy}, ${decision.approvedOn ?? ''}`
                : 'Not approved. Only the main coordinator approves.'}
            </Fact>
            <Fact label={isApprovedStatus(asset.status) ? 'Assigned lane' : 'Intended lane'}>
              {decision.assignedLane ?? 'Not assigned'}
            </Fact>
            <Fact label="Integration">{decision.integrationStatus.replace('-', ' ')}</Fact>
            {asset.notes.length > 0 && (
              <Fact label="Notes">
                <ul className={styles.plainList}>
                  {asset.notes.map((note, index) => (
                    <li key={`${note.on}-${String(index)}`}>
                      {note.on}, {note.by}: {note.text}
                    </li>
                  ))}
                </ul>
              </Fact>
            )}
            <Fact label="History">
              <ol className={styles.plainList}>
                {asset.history.map((line, index) => (
                  <li key={`${line.on}-${String(index)}`}>
                    {line.on}: {STATUS_LABELS[line.status]}, by {line.by}. {line.why}
                  </li>
                ))}
              </ol>
            </Fact>
          </dl>

          {nextCommands(asset).length > 0 && (
            <>
              <h3>Move it along</h3>
              <p className={styles.hint}>
                The register is a file in git. Run one of these in the repository, then reload.
              </p>
              {nextCommands(asset).map((command) => (
                <div key={command.label} className={styles.commandRow}>
                  <span>{command.label}</span>
                  <Command text={command.text} />
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </aside>
  );
}
