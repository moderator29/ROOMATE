/**
 * The gallery's data: the register, fetched from the dev server, and the
 * things the page derives from it. Nothing here writes. The register is a
 * file in git, and a status moves through `pnpm assets:status`.
 */

import { useEffect, useState } from 'react';
import {
  CATEGORY_TREE,
  PIPELINE,
  registerSchema,
  type AssetEntry,
  type AssetStatus,
} from '../../../../../packages/shared/src/assetRegister.ts';

/** Where `vite.config.ts` serves `assets/gallery/` while the dev server runs. */
const DATA_ROOT = '/__gallery';

export function galleryUrl(repoPath: string): string {
  return `${DATA_ROOT}/${repoPath.replace(/^assets\/gallery\//, '')}`;
}

export async function loadRegister(): Promise<AssetEntry[]> {
  const response = await fetch(`${DATA_ROOT}/register.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`The dev server answered ${String(response.status)}.`);
  const data: unknown = await response.json();
  return registerSchema.parse(data).assets;
}

export type LicenceKind = 'public-domain' | 'attribution' | 'restricted';

/** How a licence is badged: free to use, free with a credit, or not usable as it stands. */
export function licenceKind(asset: AssetEntry): LicenceKind {
  const { licence } = asset;
  if (!licence.commercialUse || !licence.redistribution) return 'restricted';
  return licence.attribution === null ? 'public-domain' : 'attribution';
}

export interface Filters {
  readonly search: string;
  readonly category: string | null;
  readonly subcategory: string | null;
  readonly status: AssetStatus | null;
  readonly licence: string | null;
  readonly site: string | null;
  readonly needsAccount: boolean | null;
  readonly paid: boolean | null;
}

export const NO_FILTERS: Filters = {
  search: '',
  category: null,
  subcategory: null,
  status: null,
  licence: null,
  site: null,
  needsAccount: null,
  paid: null,
};

export function matches(asset: AssetEntry, filters: Filters): boolean {
  if (filters.category !== null && asset.category !== filters.category) return false;
  if (filters.subcategory !== null && asset.subcategory !== filters.subcategory) return false;
  if (filters.status !== null && asset.status !== filters.status) return false;
  if (filters.licence !== null && asset.licence.name !== filters.licence) return false;
  if (filters.site !== null && asset.source.site !== filters.site) return false;
  if (filters.needsAccount !== null && asset.source.needsAccount !== filters.needsAccount) {
    return false;
  }
  if (filters.paid !== null && asset.source.paid !== filters.paid) return false;
  const words = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [
    asset.id,
    asset.name,
    asset.category,
    asset.subcategory,
    asset.source.site,
    asset.source.creator,
    asset.licence.name,
    asset.intendedUse,
    asset.qualityNotes,
  ]
    .join(' ')
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export interface CategoryNode {
  readonly name: string;
  readonly count: number;
  readonly subcategories: readonly { readonly name: string; readonly count: number }[];
}

/**
 * The founder's category tree, grown by whatever the data names. A branch
 * the document lists but nobody has filled yet is still shown, with a zero:
 * an empty category is a to-do for the sourcing lane, not something to hide.
 */
export function categoryTree(assets: readonly AssetEntry[]): CategoryNode[] {
  const tree = new Map<string, Map<string, number>>();
  for (const [category, subcategories] of Object.entries(CATEGORY_TREE)) {
    tree.set(category, new Map(subcategories.map((name) => [name, 0])));
  }
  for (const asset of assets) {
    const branch = tree.get(asset.category) ?? new Map<string, number>();
    branch.set(asset.subcategory, (branch.get(asset.subcategory) ?? 0) + 1);
    tree.set(asset.category, branch);
  }
  return [...tree].map(([name, branch]) => ({
    name,
    count: [...branch.values()].reduce((sum, count) => sum + count, 0),
    subcategories: [...branch].map(([sub, count]) => ({ name: sub, count })),
  }));
}

export function countByStatus(assets: readonly AssetEntry[]): Record<AssetStatus, number> {
  const counts = {
    discovered: 0,
    'awaiting-inspection': 0,
    'under-review': 0,
    shortlisted: 0,
    approved: 0,
    assigned: 0,
    integrated: 0,
    verified: 0,
    rejected: 0,
    'needs-improvement': 0,
  } satisfies Record<AssetStatus, number>;
  for (const asset of assets) counts[asset.status] += 1;
  return counts;
}

export function distinct(values: readonly string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

/** How far along the forward pipeline a status is; -1 for the two side statuses. */
export function pipelineIndex(status: AssetStatus): number {
  return PIPELINE.indexOf(status);
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Not measured';
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('en')} kB`;
}

export function formatCount(value: number | null): string {
  return value === null ? 'Not measured' : value.toLocaleString('en');
}

/** Why there is no file to turn in 3D, in the words the panel prints. Null when there is one. */
export function missingFileReason(asset: AssetEntry): string | null {
  if (asset.candidateFile !== null) return null;
  if (asset.source.paid) return "File not fetched: paid, needs the founder's word";
  if (asset.source.needsAccount) return 'File not fetched: needs an account';
  return 'File not fetched yet';
}

export type CacheState = 'checking' | 'present' | 'absent';

/**
 * Whether a candidate's file is in the local cache.
 *
 * Candidate models are not in git: `pnpm assets:fetch <id>` puts them back.
 * A fresh checkout therefore has the pictures and the facts but no model,
 * and the page has to say so and show the pictures, not a broken viewer.
 */
export function useCachedFile(candidateFile: string | null): CacheState {
  const [state, setState] = useState<CacheState>(candidateFile === null ? 'absent' : 'checking');
  useEffect(() => {
    if (candidateFile === null) {
      setState('absent');
      return;
    }
    let cancelled = false;
    setState('checking');
    fetch(galleryUrl(candidateFile), { method: 'HEAD', cache: 'no-store' }).then(
      (response) => {
        if (!cancelled) setState(response.ok ? 'present' : 'absent');
      },
      () => {
        if (!cancelled) setState('absent');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [candidateFile]);
  return state;
}

/** The command that refills the cache for one candidate. */
export function fetchCommand(asset: AssetEntry): string {
  return `pnpm assets:fetch ${asset.id}`;
}
