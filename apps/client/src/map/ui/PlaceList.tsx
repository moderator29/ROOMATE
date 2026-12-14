/**
 * The side sheet's list: nearby first, or what the search found, or the
 * places the player saved. One row per destination: its mark, its name, and
 * one line of real facts (what it is, how far, how long on foot, open or not).
 */

import { PLACE_CATEGORY_LABEL, PLACE_CATEGORY_ORDER, t, type PlaceCategory } from '@roomate/content';
import { filtersPresent, type Measured } from '@roomate/sim';
import { cx, vars } from '../../ui/index.ts';
import { distanceLabel, minutesLabel, openingOf } from '../format.ts';
import { REGISTRY } from '../registry.ts';
import { MarkGlyph, accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const FILTERS: readonly PlaceCategory[] = filtersPresent(REGISTRY, PLACE_CATEGORY_ORDER);

export type ListTab = 'nearby' | 'saved';

export interface PlaceListProps {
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

export function PlaceList({
  tab,
  onTab,
  filter,
  onFilter,
  searching,
  rows,
  minuteOfDay,
  hereId,
  onPick,
}: PlaceListProps): React.JSX.Element {
  const heading = searching ? t('map2.results') : tab === 'saved' ? t('map2.saved') : t('map2.nearby');
  const empty = searching ? t('map2.none.search') : tab === 'saved' ? t('map2.none.saved') : t('map.none.here');

  return (
    <div className={styles.listView}>
      <div className={styles.chipRow} role="toolbar" aria-label={t('map.filter.label')} data-testid="map-filters">
        {searching ? null : (
          <>
            <button
              type="button"
              className={cx(styles.chip, tab === 'nearby' && filter === null && styles.chipOn)}
              aria-pressed={tab === 'nearby' && filter === null}
              onClick={() => {
                onTab('nearby');
                onFilter(null);
              }}
              data-testid="map-tab-nearby"
            >
              {t('map2.nearby')}
            </button>
            <button
              type="button"
              className={cx(styles.chip, tab === 'saved' && styles.chipOn)}
              aria-pressed={tab === 'saved'}
              onClick={() => {
                onTab('saved');
                onFilter(null);
              }}
              data-testid="map-tab-saved"
            >
              {t('map2.saved')}
            </button>
            <span className={styles.chipRule} aria-hidden="true" />
          </>
        )}
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            className={cx(styles.chip, filter === option && styles.chipOn)}
            style={vars({ '--accent': accentOf(option) })}
            aria-pressed={filter === option}
            onClick={() => {
              onTab('nearby');
              onFilter(filter === option ? null : option);
            }}
            data-testid={`map-filter-${option}`}
          >
            <span className={styles.chipDot} aria-hidden="true" />
            {PLACE_CATEGORY_LABEL[option]}
          </button>
        ))}
      </div>
      <p className={styles.sectionLabel}>{heading}</p>
      {rows.length === 0 ? (
        <p className={styles.empty} data-testid="map-empty">
          {empty}
        </p>
      ) : (
        <ul className={styles.rows} data-testid="map-list">
          {rows.map(({ record, metres, walkMinutes, basis }) => {
            const opening = openingOf(record, minuteOfDay);
            const here = record.id === hereId;
            const facts = [
              record.kind === 'district' ? PLACE_CATEGORY_LABEL.area : PLACE_CATEGORY_LABEL[record.filter],
              here ? t('map.here') : distanceLabel(metres, basis),
              here || record.status !== 'open' ? null : t('map2.walk', { time: minutesLabel(walkMinutes) }),
            ].filter((part): part is string => part !== null);
            return (
              <li key={record.id}>
                <button
                  type="button"
                  className={cx(styles.row, record.status !== 'open' && styles.rowDim)}
                  style={vars({ '--accent': accentOf(record.filter) })}
                  onClick={() => {
                    onPick(record.id);
                  }}
                  data-testid={`row-${record.id}`}
                >
                  <span className={styles.rowMark} aria-hidden="true">
                    <MarkGlyph mark={record.mark} />
                  </span>
                  <span className={styles.rowText}>
                    <span className={styles.rowName}>{record.name}</span>
                    <span className={styles.rowFacts}>
                      {facts.join(' · ')}
                      <span className={cx(styles.rowOpen, styles[`tone-${opening.tone}`])}>{opening.text}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
