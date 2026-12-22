/**
 * The places, nearest first: what the search found, what the player saved,
 * or everything of one kind. Each row says how far, how long on foot and
 * whether its door is open, all of it worked out and none of it written down.
 */

import {
  PLACE_CATEGORY_LABEL,
  PLACE_CATEGORY_ORDER,
  t,
  type PlaceCategory,
} from '@roomate/content';
import { filtersPresent, type DestinationRecord, type Measured } from '@roomate/sim';
import { Icon, List, Row } from '../../kit/index.ts';
import { cx, vars } from '../../ui/index.ts';
import { distanceLabel, minutesLabel, openingOf, openingWord } from '../format.ts';
import { REGISTRY } from '../registry.ts';
import { FilterKey } from './controls.tsx';
import { accentOf, markOf } from './marks.tsx';
import styles from './CityMap.module.css';

const FILTERS: readonly PlaceCategory[] = filtersPresent(REGISTRY, PLACE_CATEGORY_ORDER);

export type ListTab = 'nearby' | 'saved';

export function PlaceDisc({ record }: { readonly record: DestinationRecord }): React.JSX.Element {
  return (
    <span
      className={cx(styles.disc, record.stage !== 'open' && styles.discDim)}
      style={vars({ '--accent': accentOf(record.filter) })}
      aria-hidden="true"
    >
      <Icon icon={markOf(record.mark)} size="m" />
    </span>
  );
}

export function OpenWord({
  record,
  minuteOfDay,
}: {
  readonly record: DestinationRecord;
  readonly minuteOfDay: number;
}): React.JSX.Element {
  const opening = openingWord(record, minuteOfDay);
  return <span className={cx(styles.word, styles[opening.tone])}>{opening.text}</span>;
}

export interface BrowseListProps {
  readonly tab: ListTab;
  readonly onTab: (tab: ListTab) => void;
  readonly filter: PlaceCategory | null;
  readonly onFilter: (filter: PlaceCategory | null) => void;
  readonly searching: boolean;
  readonly rows: readonly Measured[];
  readonly minuteOfDay: number;
  readonly hereId: string;
  readonly onPick: (id: string) => void;
}

function emptyLine(searching: boolean, tab: ListTab): string {
  if (searching) return t('nav.none.search');
  return tab === 'saved' ? t('nav.none.saved') : t('map.none.here');
}

export function BrowseList({
  tab,
  onTab,
  filter,
  onFilter,
  searching,
  rows,
  minuteOfDay,
  hereId,
  onPick,
}: BrowseListProps): React.JSX.Element {
  const pick = (next: ListTab, kind: PlaceCategory | null) => () => {
    onTab(next);
    onFilter(kind);
  };
  return (
    <>
      {searching ? null : (
        <div
          className={styles.filters}
          role="toolbar"
          aria-label={t('map.filter.label')}
          data-testid="map-filters"
        >
          <FilterKey
            on={tab === 'nearby' && filter === null}
            onClick={pick('nearby', null)}
            testId="map-tab-nearby"
          >
            {t('nav.nearby')}
          </FilterKey>
          <FilterKey on={tab === 'saved'} onClick={pick('saved', null)} testId="map-tab-saved">
            {t('nav.saved')}
          </FilterKey>
          {FILTERS.map((kind) => (
            <FilterKey
              key={kind}
              on={filter === kind}
              onClick={pick('nearby', filter === kind ? null : kind)}
              testId={`map-filter-${kind}`}
            >
              {PLACE_CATEGORY_LABEL[kind]}
            </FilterKey>
          ))}
        </div>
      )}
      {rows.length === 0 ? (
        <p className={styles.quiet} data-testid="map-empty">
          {emptyLine(searching, tab)}
        </p>
      ) : (
        <div data-testid="map-list">
          <List>
            {rows.map(({ record, metres, walkMinutes, basis }) => {
              const here = record.id === hereId;
              const detail = here
                ? t('map.here')
                : record.stage === 'open'
                  ? [
                      distanceLabel(metres, basis),
                      ...(basis === 'street' ? [minutesLabel(walkMinutes)] : []),
                    ].join(' · ')
                  : openingOf(record, minuteOfDay).text;
              return (
                <Row
                  key={record.id}
                  title={record.name}
                  detail={detail}
                  leading={<PlaceDisc record={record} />}
                  trailing={
                    record.stage === 'open' ? (
                      <OpenWord record={record} minuteOfDay={minuteOfDay} />
                    ) : undefined
                  }
                  onClick={() => {
                    onPick(record.id);
                  }}
                  testId={`row-${record.id}`}
                />
              );
            })}
          </List>
        </div>
      )}
    </>
  );
}
