/**
 * Folding an inbox batch into the register. Pure, so it can be tested.
 *
 * Idempotent: a candidate already in the register under the same id and the
 * same source page is left exactly as it is, so running the ingest twice, or
 * after the coordinator has moved a status, changes nothing. A second
 * candidate for a source page that is already registered is refused: two
 * lanes must not import competing copies of one asset.
 */

import {
  CATEGORY_TREE,
  EMPTY_DECISION,
  LANE_STATUSES,
  STATUS_LABELS,
  candidateFileProblems,
  sourceKey,
  type AssetEntry,
  type InboxBatch,
  type InboxEntry,
} from '../../packages/shared/src/assetRegister.ts';

export interface Refusal {
  readonly id: string;
  readonly reason: string;
}

export interface FoldResult {
  readonly assets: AssetEntry[];
  readonly added: string[];
  readonly refreshed: string[];
  readonly unchanged: string[];
  readonly refused: Refusal[];
}

export interface FoldOptions {
  readonly on: string;
  readonly fileExists: (repoRelativePath: string) => boolean;
  /** Ids whose facts should be rewritten from the batch. Status is never touched. */
  readonly refresh?: ReadonlySet<string> | 'all';
}

/** "vehicles" and "Vehicles" are one category; an unknown name is kept as written. */
function canonical(name: string, known: readonly string[]): string {
  const wanted = name.trim().toLowerCase();
  return known.find((candidate) => candidate.toLowerCase() === wanted) ?? name.trim();
}

function facts(entry: InboxEntry): Omit<InboxEntry, 'status' | 'note' | 'licenceVerifiedBy'> {
  const { status: _status, note: _note, licenceVerifiedBy: _verifier, ...rest } = entry;
  const category = canonical(rest.category, Object.keys(CATEGORY_TREE));
  const subcategory = canonical(rest.subcategory, CATEGORY_TREE[category] ?? []);
  return { ...rest, category, subcategory };
}

export function foldBatch(
  current: readonly AssetEntry[],
  batch: InboxBatch,
  options: FoldOptions,
): FoldResult {
  const assets = [...current];
  const result: FoldResult = { assets, added: [], refreshed: [], unchanged: [], refused: [] };
  const refuse = (id: string, reason: string): void => {
    result.refused.push({ id, reason });
  };

  for (const candidate of batch.assets) {
    const key = sourceKey(candidate.source.url);
    const sameId = assets.findIndex((entry) => entry.id === candidate.id);
    const sameSource = assets.find((entry) => sourceKey(entry.source.url) === key);
    const existing = sameId === -1 ? undefined : assets[sameId];

    if (existing !== undefined && sourceKey(existing.source.url) !== key) {
      refuse(candidate.id, `the id is taken by another source page (${existing.source.url})`);
      continue;
    }
    if (existing === undefined && sameSource !== undefined) {
      refuse(candidate.id, `the source page is already registered as "${sameSource.id}"`);
      continue;
    }
    const refreshing =
      existing !== undefined &&
      (options.refresh === 'all' || options.refresh?.has(candidate.id) === true);
    if (existing !== undefined && !refreshing) {
      // Once ingested, the register is the record: an unchanged entry is not
      // re-checked against pictures the diet may since have trimmed.
      result.unchanged.push(candidate.id);
      continue;
    }
    const missing = candidate.previews.filter(
      (path) => !path.startsWith('assets/gallery/') || !options.fileExists(path),
    );
    if (missing.length > 0) {
      refuse(candidate.id, `not found under assets/gallery/: ${missing.join(', ')}`);
      continue;
    }
    const record = candidateFileProblems(candidate, options.fileExists);
    if (record.length > 0) {
      refuse(candidate.id, record.join('; '));
      continue;
    }

    if (existing !== undefined) {
      assets[sameId] = { ...existing, ...facts(candidate) };
      result.refreshed.push(candidate.id);
      continue;
    }

    const status = candidate.status ?? 'discovered';
    if (!LANE_STATUSES.includes(status)) {
      refuse(
        candidate.id,
        `a lane cannot submit "${STATUS_LABELS[status]}"; only the main coordinator approves`,
      );
      continue;
    }
    assets.push({
      ...facts(candidate),
      status,
      decision: {
        ...EMPTY_DECISION,
        by: batch.lane,
        on: options.on,
        why: candidate.note ?? `Submitted by ${batch.lane}.`,
        licenceVerifiedBy: candidate.licenceVerifiedBy ?? batch.lane,
      },
      history: [
        {
          status,
          by: batch.lane,
          on: options.on,
          why: candidate.note ?? `Submitted by ${batch.lane}.`,
        },
      ],
      notes: [],
      productionFiles: [],
      addedBy: batch.lane,
      addedOn: options.on,
    });
    result.added.push(candidate.id);
  }
  return result;
}
