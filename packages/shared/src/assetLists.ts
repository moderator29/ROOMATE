/**
 * The two lists people act on, derived from the Asset Gallery's register.
 *
 * - What is waiting for the main coordinator: every Shortlisted candidate
 *   that has no decision of the coordinator's on it yet.
 * - What is waiting for the founder: candidates that cannot be fetched
 *   without his account, and candidates that cost money.
 *
 * Pure, and shared by the gallery page and `tools/assets/founder-list.ts`,
 * so the page and the generated document can never disagree.
 * Like `assetRegister.ts`, not exported from the package index.
 */

import { MAIN_COORDINATOR, type AssetEntry } from './assetRegister.js';

/** Shortlisted by a lane, and the main coordinator has not ruled on it. */
export function awaitsDecision(asset: AssetEntry): boolean {
  return asset.status === 'shortlisted' && asset.decision.by !== MAIN_COORDINATOR;
}

export interface LaneGroup {
  readonly lane: string;
  readonly assets: readonly AssetEntry[];
}

/** Candidates waiting for a decision, grouped by the lane that asked, largest group first. */
export function decisionsWaiting(assets: readonly AssetEntry[]): LaneGroup[] {
  const groups = new Map<string, AssetEntry[]>();
  for (const asset of assets.filter(awaitsDecision)) {
    const lane = asset.decision.by ?? asset.addedBy;
    groups.set(lane, [...(groups.get(lane) ?? []), asset]);
  }
  return [...groups]
    .map(([lane, list]) => ({
      lane,
      assets: [...list].sort(
        (a, b) =>
          a.category.localeCompare(b.category) ||
          a.subcategory.localeCompare(b.subcategory) ||
          a.name.localeCompare(b.name),
      ),
    }))
    .sort((a, b) => b.assets.length - a.assets.length || a.lane.localeCompare(b.lane));
}

export interface FounderList {
  /** Free, but the download needs a signed-in account. */
  readonly needsAccount: readonly AssetEntry[];
  /** Costs money, whatever else it needs. */
  readonly paid: readonly AssetEntry[];
}

/** A rejected candidate asks nothing of the founder. Wanted ones come first. */
export function founderList(assets: readonly AssetEntry[]): FounderList {
  const rank = (asset: AssetEntry): number =>
    asset.decision.verdict === 'conditional-approve' ? 0 : asset.status === 'shortlisted' ? 1 : 2;
  const live = assets
    .filter((asset) => asset.status !== 'rejected')
    .sort(
      (a, b) =>
        rank(a) - rank(b) || a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
    );
  return {
    needsAccount: live.filter((asset) => asset.source.needsAccount && !asset.source.paid),
    paid: live.filter((asset) => asset.source.paid),
  };
}

/** How wanted a candidate is, in the words both lists print. */
export function standing(asset: AssetEntry): string {
  if (asset.decision.verdict === 'conditional-approve') return 'Conditionally approved';
  if (asset.status === 'shortlisted') return 'Shortlisted';
  if (asset.status === 'needs-improvement') return 'Needs improvement';
  return 'Found, not yet shortlisted';
}

const cell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

function table(assets: readonly AssetEntry[], withPrice: boolean): string {
  if (assets.length === 0) return 'Nothing at the moment.\n';
  const head = withPrice
    ? '| Asset | Price | Source | Licence | Standing | What it is for |\n| --- | --- | --- | --- | --- | --- |\n'
    : '| Asset | Source | Licence | Standing | What it is for |\n| --- | --- | --- | --- | --- |\n';
  const rows = assets.map((asset) => {
    const cells = [
      `[${cell(asset.name)}](${asset.source.url}) by ${cell(asset.source.creator)}`,
      ...(withPrice ? [cell(asset.source.price ?? 'not recorded')] : []),
      cell(asset.source.site) + (withPrice && asset.source.needsAccount ? ' (account)' : ''),
      cell(asset.licence.name),
      standing(asset),
      cell(asset.intendedUse),
    ];
    return `| ${cells.join(' | ')} |`;
  });
  return `${head}${rows.join('\n')}\n`;
}

/** `docs/design/ASSET-FOUNDER-LIST.md`, whole. */
export function founderListMarkdown(assets: readonly AssetEntry[]): string {
  const list = founderList(assets);
  return [
    '# Assets that need the founder',
    '',
    'Generated from `assets/gallery/register.json` by `pnpm assets:founder-list`. Do not edit by',
    'hand: a guard fails when this file and the register disagree.',
    '',
    'Nothing here has been bought, and no account has been opened or used. Each row is a',
    'candidate a lane found and read the licence for; the wanted ones are listed first. The',
    'main coordinator still has to approve an asset before it enters the game.',
    '',
    `## Needs your account (${String(list.needsAccount.length)})`,
    '',
    'Free to use under the licence shown, but the download needs a signed-in account on the',
    'source site. With your word, and your account, these can be fetched.',
    'Parked by his ruling of 14 December: nothing that needs an account (Sketchfab included)',
    'is fetched or wired until he opens the account himself.',
    '',
    table(list.needsAccount, false),
    `## Paid, with price (${String(list.paid.length)})`,
    '',
    'Prices as the source page showed them on the day the candidate was recorded.',
    'Parked by his ruling of 14 December: free assets only for now. None of these is bought,',
    'and nothing in the game expects them; vehicles stay code-built.',
    '',
    table(list.paid, true),
  ].join('\n');
}
