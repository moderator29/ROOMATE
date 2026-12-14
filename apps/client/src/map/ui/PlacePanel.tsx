/**
 * The place panel: everything the founder listed for a selected destination
 * (directive §9C and the 14 December map prompt §8), every line of it real.
 *
 * A preview drawn from the same map data, the name, what it is and where, its
 * line, the distance and the walk from where the player stands, whether it is
 * open and until when, what you can do there, how you can get there, what is
 * near it, and one clear action. It sits in the side sheet, so the map stays
 * in view beside it.
 */

import { Bookmark, BookmarkCheck, ChevronLeft, Footprints, Bus, CarTaxiFront, Navigation } from 'lucide-react';
import { PLACE_CATEGORY_LABEL, t } from '@roomate/content';
import type { CityPoint, DestinationRecord, Measured, ReachMode } from '@roomate/sim';
import { cx, vars } from '../../ui/index.ts';
import { frameAt } from '../camera.ts';
import { distanceLabel, minutesLabel, openingOf } from '../format.ts';
import { REGISTRY } from '../registry.ts';
import { MapDrawing } from './MapDrawing.tsx';
import { MarkGlyph, accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const PREVIEW = { width: 280, height: 104, inset: 0 } as const;

const REACH_ICON: Readonly<Record<ReachMode, React.JSX.Element>> = {
  walk: <Footprints size={16} strokeWidth={2.2} />,
  taxi: <CarTaxiFront size={16} strokeWidth={2.2} />,
  loop: <Bus size={16} strokeWidth={2.2} />,
};

export interface PlacePanelProps {
  readonly record: DestinationRecord;
  readonly measured: Measured;
  readonly near: readonly Measured[];
  readonly minuteOfDay: number;
  readonly here: boolean;
  readonly saved: boolean;
  readonly onBack: () => void;
  readonly onSave: () => void;
  readonly onPick: (id: string) => void;
  readonly onGo: () => void;
  readonly onOpenArea: () => void;
}

function districtName(record: DestinationRecord): string | null {
  if (record.district === null || record.district === record.id) return null;
  return REGISTRY.places.get(record.district)?.name ?? null;
}

export function PlacePanel({
  record,
  measured,
  near,
  minuteOfDay,
  here,
  saved,
  onBack,
  onSave,
  onPick,
  onGo,
  onOpenArea,
}: PlacePanelProps): React.JSX.Element {
  const opening = openingOf(record, minuteOfDay);
  const area = record.kind === 'district';
  const where = districtName(record);
  const kind = area ? PLACE_CATEGORY_LABEL.area : PLACE_CATEGORY_LABEL[record.filter];
  const focus: CityPoint = record.door ?? record.point;
  const previewSpan = area ? Math.max(REGISTRY.places.get(record.place)?.size.width ?? 200, 160) * 1.3 : 60;
  const canGo = !area && !here && record.status === 'open' && record.reachedBy.length > 0;

  return (
    <div className={styles.panel} style={vars({ '--accent': accentOf(record.filter) })} data-testid="place-panel">
      <div className={styles.panelBar}>
        <button type="button" className={styles.iconButton} onClick={onBack} aria-label={t('map2.back.list')} data-testid="panel-back">
          <ChevronLeft size={18} strokeWidth={2.4} />
        </button>
        <span className={styles.panelBarTitle}>{kind}</span>
        {area ? null : (
          <button
            type="button"
            className={cx(styles.iconButton, saved && styles.iconButtonOn)}
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? t('map2.unsave') : t('map2.save')}
            data-testid="panel-save"
          >
            {saved ? <BookmarkCheck size={18} strokeWidth={2.4} /> : <Bookmark size={18} strokeWidth={2.4} />}
          </button>
        )}
      </div>

      <div className={styles.panelScroll}>
        <div className={styles.preview} aria-hidden="true">
          <MapDrawing
            camera={frameAt(focus, previewSpan, PREVIEW)}
            viewport={PREVIEW}
            level={area ? 'city' : 'destination'}
            selected={record}
            route={null}
          />
          {area ? null : (
            <span className={styles.previewMark}>
              <MarkGlyph mark={record.mark} />
            </span>
          )}
        </div>

        <h2 className={styles.panelName} data-testid="panel-name">
          {record.name}
        </h2>
        <p className={styles.panelWhere}>{where === null ? kind : `${kind} · ${where}`}</p>
        <p className={styles.panelLine}>{record.line}</p>

        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>{t('map2.stat.distance')}</dt>
            <dd data-testid="panel-distance">{here ? t('map.here') : distanceLabel(measured.metres, measured.basis)}</dd>
          </div>
          {area || here ? null : (
            <div className={styles.stat}>
              <dt>{t('map2.stat.walk')}</dt>
              <dd data-testid="panel-walk">{minutesLabel(measured.walkMinutes)}</dd>
            </div>
          )}
          <div className={styles.stat}>
            <dt>{t('map2.stat.status')}</dt>
            <dd className={styles[`tone-${opening.tone}`]} data-testid="panel-open">
              {opening.text}
            </dd>
          </div>
        </dl>

        {record.activities.length === 0 ? null : (
          <section className={styles.panelSection}>
            <h3 className={styles.sectionLabel}>{t('map2.do')}</h3>
            <ul className={styles.tags}>
              {record.activities.map((activity) => (
                <li key={activity} className={styles.tag}>
                  {activity}
                </li>
              ))}
            </ul>
          </section>
        )}

        {record.reachedBy.length === 0 ? null : (
          <section className={styles.panelSection}>
            <h3 className={styles.sectionLabel}>{t('map2.ways')}</h3>
            <ul className={styles.tags} data-testid="panel-ways">
              {record.reachedBy.map((mode) => (
                <li key={mode} className={styles.tag}>
                  <span aria-hidden="true">{REACH_ICON[mode]}</span>
                  {t(`map2.reach.${mode}`)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {near.length === 0 ? null : (
          <section className={styles.panelSection}>
            <h3 className={styles.sectionLabel}>{t('map2.near')}</h3>
            <ul className={styles.nearList}>
              {near.map((entry) => (
                <li key={entry.record.id}>
                  <button
                    type="button"
                    className={styles.nearRow}
                    style={vars({ '--accent': accentOf(entry.record.filter) })}
                    onClick={() => {
                      onPick(entry.record.id);
                    }}
                  >
                    <span className={styles.nearMark} aria-hidden="true">
                      <MarkGlyph mark={entry.record.mark} />
                    </span>
                    <span className={styles.nearName}>{entry.record.name}</span>
                    <span className={styles.nearGap}>{distanceLabel(entry.metres, entry.basis)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className={styles.panelActions}>
        {area ? (
          <button type="button" className={styles.primary} onClick={onOpenArea} data-testid="panel-open-area">
            {t('map2.open.area')}
          </button>
        ) : (
          <button
            type="button"
            className={styles.primary}
            onClick={onGo}
            disabled={!canGo}
            data-testid="panel-go"
          >
            <Navigation size={18} strokeWidth={2.4} aria-hidden="true" />
            {here ? t('map.here') : record.status === 'open' ? t('map.go') : opening.text}
          </button>
        )}
      </div>
    </div>
  );
}
