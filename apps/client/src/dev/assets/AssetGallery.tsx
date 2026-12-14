/**
 * The Asset Gallery: where third-party candidates are found, inspected,
 * compared and judged before any of them reaches the game.
 *
 * A developer tool at `/assets.html`, served only by `vite dev`. It reads
 * `assets/gallery/register.json` and never writes it: a status moves through
 * `pnpm assets:status`, which is where the approval rule lives, and the
 * inspection panel shows the command to run.
 *
 * Matched to the identity boards in `docs/refs/identity/`: deep purple cards
 * on a darker purple ground, cream for what is read, and gold kept for the
 * one thing that is selected or approved.
 */

import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Columns2,
  HandCoins,
  ImageOff,
  PackageOpen,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AssetEntry } from '../../../../../packages/shared/src/assetRegister.ts';
import { awaitsDecision, founderList } from '../../../../../packages/shared/src/assetLists.ts';
import { Button } from '../../ui/Button.tsx';
import { Chip } from '../../ui/Chip.tsx';
import { EmptyState } from '../../ui/EmptyState.tsx';
import { FailureState } from '../../ui/FailureState.tsx';
import { IconButton } from '../../ui/IconButton.tsx';
import { LoadingState } from '../../ui/LoadingState.tsx';
import { AccessMarks, LicenceBadge, StatusBadge, VerdictBadge } from './Badges.tsx';
import { Compare } from './Compare.tsx';
import { Decisions } from './Decisions.tsx';
import { FounderView } from './FounderView.tsx';
import {
  NO_FILTERS,
  categoryTree,
  countByStatus,
  distinct,
  formatCount,
  galleryUrl,
  loadRegister,
  matches,
  type Filters,
} from './data.ts';
import { Inspector } from './Inspector.tsx';
import { Pipeline } from './Pipeline.tsx';
import styles from './gallery.module.css';

const MAX_COMPARE = 4;

type Load =
  | { readonly state: 'loading' }
  | { readonly state: 'failed'; readonly message: string }
  | { readonly state: 'ready'; readonly assets: readonly AssetEntry[] };

interface Route {
  readonly asset: string | null;
  readonly compare: readonly string[];
  readonly view: View;
}

/** What the main pane shows. Compare covers the whole page; the others share the rail. */
type View = 'browse' | 'compare' | 'decisions' | 'founder';
const VIEWS: readonly View[] = ['browse', 'compare', 'decisions', 'founder'];

/** The address carries what is open, so a view can be linked in a hand-back. */
function readRoute(): Route {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const compare = (params.get('compare') ?? '').split(',').filter(Boolean).slice(0, MAX_COMPARE);
  const view = VIEWS.find((each) => each === params.get('view')) ?? 'browse';
  return { asset: params.get('asset'), compare, view };
}

function writeRoute(route: Route): void {
  const params = new URLSearchParams();
  if (route.asset !== null) params.set('asset', route.asset);
  if (route.compare.length > 0) params.set('compare', route.compare.join(','));
  if (route.view !== 'browse') params.set('view', route.view);
  const hash = params.toString();
  window.history.replaceState(null, '', hash === '' ? window.location.pathname : `#${hash}`);
}

function triState(value: boolean | null): string {
  return value === null ? 'any' : value ? 'yes' : 'no';
}

function fromTriState(value: string): boolean | null {
  return value === 'any' ? null : value === 'yes';
}

interface CardProps {
  readonly asset: AssetEntry;
  readonly selected: boolean;
  readonly inCompare: boolean;
  readonly compareFull: boolean;
  readonly onInspect: () => void;
  readonly onToggleCompare: () => void;
}

function Card({
  asset,
  selected,
  inCompare,
  compareFull,
  onInspect,
  onToggleCompare,
}: CardProps): React.JSX.Element {
  const preview = asset.previews[0];
  return (
    <li className={styles.card} data-selected={selected} data-testid={`card-${asset.id}`}>
      <button type="button" className={styles.cardMain} onClick={onInspect}>
        <span className={styles.cardImage}>
          {preview === undefined ? (
            <span className={styles.noPreview}>
              <ImageOff size={28} aria-hidden />
              No preview yet
            </span>
          ) : (
            <img src={galleryUrl(preview)} alt="" loading="lazy" />
          )}
        </span>
        <span className={styles.cardName}>{asset.name}</span>
        <span className={styles.cardMeta}>
          {asset.subcategory} · {asset.source.site}
          <br />
          {asset.technical.triangles === null
            ? 'Triangles not measured'
            : `${formatCount(asset.technical.triangles)} triangles`}
        </span>
        <span className={styles.cardBadges}>
          <StatusBadge status={asset.status} />
          <VerdictBadge asset={asset} />
          <LicenceBadge asset={asset} />
          <AccessMarks asset={asset} />
        </span>
      </button>
      <button
        type="button"
        className={styles.cardCompare}
        aria-pressed={inCompare}
        aria-label={
          inCompare ? `Remove ${asset.name} from compare` : `Add ${asset.name} to compare`
        }
        disabled={!inCompare && compareFull}
        onClick={onToggleCompare}
      >
        <Columns2 size={20} aria-hidden />
      </button>
    </li>
  );
}

export function AssetGallery(): React.JSX.Element {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [route, setRouteState] = useState<Route>(readRoute);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);

  const setRoute = useCallback((next: Route): void => {
    writeRoute(next);
    setRouteState(next);
  }, []);

  const reload = useCallback((): void => {
    setLoad({ state: 'loading' });
    loadRegister().then(
      (assets) => {
        setLoad({ state: 'ready', assets });
      },
      (error: unknown) => {
        setLoad({
          state: 'failed',
          message: error instanceof Error ? error.message : 'Something went wrong reading it.',
        });
      },
    );
  }, []);

  useEffect(reload, [reload]);

  const assets = useMemo(() => (load.state === 'ready' ? load.assets : []), [load]);
  const tree = useMemo(() => categoryTree(assets), [assets]);
  /** The pipeline counts follow every filter except the status itself. */
  const counts = useMemo(
    () => countByStatus(assets.filter((asset) => matches(asset, { ...filters, status: null }))),
    [assets, filters],
  );
  const shown = useMemo(() => assets.filter((asset) => matches(asset, filters)), [assets, filters]);
  const inspected = assets.find((asset) => asset.id === route.asset) ?? null;
  const compared = route.compare
    .map((id) => assets.find((asset) => asset.id === id))
    .filter((asset): asset is AssetEntry => asset !== undefined);
  const extraFilters = [filters.licence, filters.site, filters.needsAccount, filters.paid].filter(
    (value) => value !== null,
  ).length;

  const browsing = route.view === 'browse' || route.view === 'compare';
  const waiting = useMemo(() => assets.filter(awaitsDecision).length, [assets]);
  const forFounder = useMemo(() => {
    const list = founderList(assets);
    return list.needsAccount.length + list.paid.length;
  }, [assets]);

  const toggleCompare = (id: string): void => {
    const compare = route.compare.includes(id)
      ? route.compare.filter((other) => other !== id)
      : [...route.compare, id].slice(0, MAX_COMPARE);
    setRoute({
      ...route,
      compare,
      view: route.view === 'compare' && compare.length < 2 ? 'browse' : route.view,
    });
  };

  const toggleBranch = (name: string): void => {
    const next = new Set(open);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setOpen(next);
  };

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <h1 className={styles.title}>
          Asset Gallery
          <span className={styles.tag}>Developer tool</span>
        </h1>
        <label className={styles.search}>
          <Search size={18} aria-hidden />
          <input
            type="search"
            placeholder="Search name, creator, source, notes"
            aria-label="Search candidates"
            value={filters.search}
            onChange={(event) => {
              setFilters({ ...filters, search: event.target.value });
            }}
          />
        </label>
        <Chip
          selected={filtersOpen || extraFilters > 0}
          icon={<SlidersHorizontal aria-hidden />}
          testId="toggle-filters"
          onClick={() => {
            setFiltersOpen(!filtersOpen);
          }}
        >
          {extraFilters > 0 ? `Filters (${String(extraFilters)})` : 'Filters'}
        </Chip>
        <Button
          size="s"
          icon={<Columns2 aria-hidden />}
          disabled={compared.length < 2}
          testId="open-compare"
          onClick={() => {
            setRoute({ ...route, asset: null, view: 'compare' });
          }}
        >
          {compared.length > 0 ? `Compare (${String(compared.length)})` : 'Compare'}
        </Button>
        <IconButton icon={<RefreshCw aria-hidden />} label="Reload the register" onClick={reload} />
      </header>

      <Pipeline
        counts={counts}
        current={filters.status}
        onPick={(status) => {
          setFilters({ ...filters, status });
        }}
      />

      {filtersOpen && (
        <div className={styles.filters} role="group" aria-label="Filters">
          <label>
            Licence
            <select
              className={styles.select}
              value={filters.licence ?? ''}
              onChange={(event) => {
                setFilters({ ...filters, licence: event.target.value || null });
              }}
            >
              <option value="">Any</option>
              {distinct(assets.map((asset) => asset.licence.name)).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Source
            <select
              className={styles.select}
              value={filters.site ?? ''}
              onChange={(event) => {
                setFilters({ ...filters, site: event.target.value || null });
              }}
            >
              <option value="">Any</option>
              {distinct(assets.map((asset) => asset.source.site)).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Needs an account
            <select
              className={styles.select}
              value={triState(filters.needsAccount)}
              onChange={(event) => {
                setFilters({ ...filters, needsAccount: fromTriState(event.target.value) });
              }}
            >
              <option value="any">Any</option>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </label>
          <label>
            Paid
            <select
              className={styles.select}
              value={triState(filters.paid)}
              onChange={(event) => {
                setFilters({ ...filters, paid: fromTriState(event.target.value) });
              }}
            >
              <option value="any">Any</option>
              <option value="no">Free only</option>
              <option value="yes">Paid only</option>
            </select>
          </label>
          <Chip
            icon={<X aria-hidden />}
            onClick={() => {
              setFilters(NO_FILTERS);
            }}
          >
            Clear all
          </Chip>
        </div>
      )}

      <div className={styles.body}>
        <nav className={styles.tree} aria-label="Categories">
          <button
            type="button"
            className={styles.branch}
            data-testid="open-decisions"
            aria-pressed={route.view === 'decisions'}
            onClick={() => {
              setRoute({ ...route, view: 'decisions' });
            }}
          >
            <span className={styles.branchName}>
              <ClipboardCheck aria-hidden />
              Decisions waiting
            </span>
            <span className={styles.branchCount} data-alert={waiting > 0}>
              {waiting}
            </span>
          </button>
          <button
            type="button"
            className={styles.branch}
            data-testid="open-founder"
            aria-pressed={route.view === 'founder'}
            onClick={() => {
              setRoute({ ...route, view: 'founder' });
            }}
          >
            <span className={styles.branchName}>
              <HandCoins aria-hidden />
              Needs the founder
            </span>
            <span className={styles.branchCount}>{forFounder}</span>
          </button>
          <hr className={styles.rule} />
          <button
            type="button"
            className={styles.branch}
            aria-pressed={browsing && filters.category === null}
            onClick={() => {
              setRoute({ ...route, view: 'browse' });
              setFilters({ ...filters, category: null, subcategory: null });
            }}
          >
            <span className={styles.branchName}>Everything</span>
            <span className={styles.branchCount}>{assets.length}</span>
          </button>
          {tree.map((node) => {
            const expanded = open.has(node.name) || filters.category === node.name;
            return (
              <div key={node.name}>
                <div className={styles.branchRow}>
                  <button
                    type="button"
                    className={styles.twist}
                    aria-label={expanded ? `Fold ${node.name}` : `Unfold ${node.name}`}
                    aria-expanded={expanded}
                    onClick={() => {
                      toggleBranch(node.name);
                    }}
                  >
                    {expanded ? (
                      <ChevronDown size={18} aria-hidden />
                    ) : (
                      <ChevronRight size={18} aria-hidden />
                    )}
                  </button>
                  <button
                    type="button"
                    className={styles.branch}
                    aria-pressed={
                      browsing && filters.category === node.name && filters.subcategory === null
                    }
                    data-empty={node.count === 0}
                    onClick={() => {
                      setRoute({ ...route, view: 'browse' });
                      setFilters({ ...filters, category: node.name, subcategory: null });
                    }}
                  >
                    <span className={styles.branchName}>{node.name}</span>
                    <span className={styles.branchCount}>{node.count}</span>
                  </button>
                </div>
                {expanded &&
                  node.subcategories.map((sub) => (
                    <button
                      key={sub.name}
                      type="button"
                      className={styles.leaf}
                      aria-pressed={
                        browsing &&
                        filters.category === node.name &&
                        filters.subcategory === sub.name
                      }
                      data-empty={sub.count === 0}
                      onClick={() => {
                        setRoute({ ...route, view: 'browse' });
                        setFilters({ ...filters, category: node.name, subcategory: sub.name });
                      }}
                    >
                      <span className={styles.branchName}>{sub.name}</span>
                      <span className={styles.branchCount}>{sub.count}</span>
                    </button>
                  ))}
              </div>
            );
          })}
        </nav>

        <main className={styles.main}>
          {load.state === 'loading' && (
            <div className={styles.message}>
              <LoadingState title="Reading the register" line="assets/gallery/register.json" />
            </div>
          )}
          {load.state === 'failed' && (
            <div className={styles.message}>
              <FailureState
                title="The register did not load"
                line={`${load.message} The gallery runs under the dev server, and the register must pass its guard.`}
                onRetry={reload}
              />
            </div>
          )}
          {load.state === 'ready' && route.view === 'decisions' && (
            <Decisions
              assets={assets}
              onInspect={(id) => {
                setRoute({ ...route, asset: id });
              }}
            />
          )}
          {load.state === 'ready' && route.view === 'founder' && (
            <FounderView
              assets={assets}
              onInspect={(id) => {
                setRoute({ ...route, asset: id });
              }}
            />
          )}
          {load.state === 'ready' && browsing && shown.length === 0 && (
            <div className={styles.message}>
              {assets.length === 0 ? (
                <EmptyState
                  icon={<PackageOpen aria-hidden />}
                  title="The register is empty"
                  line="Add a batch to assets/gallery/inbox and run pnpm assets:ingest."
                />
              ) : (
                <EmptyState
                  icon={<PackageOpen aria-hidden />}
                  title="No candidates here yet"
                  line="Nothing matches this category, status and search. This slot is still to be sourced."
                  action={
                    <Button
                      size="s"
                      variant="secondary"
                      onClick={() => {
                        setFilters(NO_FILTERS);
                      }}
                    >
                      Show everything
                    </Button>
                  }
                />
              )}
            </div>
          )}
          {browsing && shown.length > 0 && (
            <ul className={styles.grid} data-testid="asset-grid">
              {shown.map((asset) => (
                <Card
                  key={asset.id}
                  asset={asset}
                  selected={asset.id === route.asset}
                  inCompare={route.compare.includes(asset.id)}
                  compareFull={route.compare.length >= MAX_COMPARE}
                  onInspect={() => {
                    setRoute({ ...route, asset: asset.id });
                  }}
                  onToggleCompare={() => {
                    toggleCompare(asset.id);
                  }}
                />
              ))}
            </ul>
          )}
        </main>
      </div>

      {route.view === 'compare' && compared.length >= 2 && inspected === null && (
        <Compare
          assets={compared}
          onRemove={toggleCompare}
          onInspect={(id) => {
            setRoute({ ...route, asset: id });
          }}
          onClose={() => {
            setRoute({ ...route, view: 'browse' });
          }}
        />
      )}
      {inspected !== null && (
        <Inspector
          key={inspected.id}
          asset={inspected}
          inCompare={route.compare.includes(inspected.id)}
          onToggleCompare={() => {
            toggleCompare(inspected.id);
          }}
          onClose={() => {
            setRoute({ ...route, asset: null });
          }}
        />
      )}
    </div>
  );
}
