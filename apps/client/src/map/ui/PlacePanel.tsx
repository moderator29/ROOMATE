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

import {
  Ship,
  TrainFront,
  TramFront,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  Footprints,
  Bus,
  CarTaxiFront,
  Navigation,
} from './icons.ts';
import { PLACE_CATEGORY_LABEL, formatCoinsFull, t } from '@roomate/content';
import {
  wasRewarded,
  type CityPoint,
  type DestinationRecord,
  type Measured,
  type ReachMode,
} from '@roomate/sim';
import { useDiscoveries } from '../../state/discoveries.ts';
import { discoveryRewardOf } from '../placePurpose.ts';
import { cx, vars } from '../../ui/index.ts';
import { frameAt } from '../camera.ts';
import { distanceLabel, minutesLabel, openingOf } from '../format.ts';
import { REGISTRY } from '../registry.ts';
import { MapButton, MapIconButton, MapRow } from './controls.tsx';
import { MapDrawing } from './MapDrawing.tsx';
import { MarkGlyph, accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

/** Wide enough for the widest sheet; a narrower one shows its middle. */
const PREVIEW = { width: 380, height: 140, inset: 0 } as const;

const REACH_ICON: Readonly<Record<ReachMode, React.JSX.Element>> = {
  walk: <Footprints size={16} strokeWidth={2.2} />,
  taxi: <CarTaxiFront size={16} strokeWidth={2.2} />,
  loop: <Bus size={16} strokeWidth={2.2} />,
  bus: <Bus size={16} strokeWidth={2.2} />,
  metro: <TrainFront size={16} strokeWidth={2.2} />,
  glide: <TramFront size={16} strokeWidth={2.2} />,
  intercity: <TrainFront size={16} strokeWidth={2.2} />,
  ferry: <Ship size={16} strokeWidth={2.2} />,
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

/** The most places a district's own list shows: the rest are on the map. */
const INSIDE_MAX = 8;

/** What is open inside a district, the landmarks first. */
export function openInside(district: DestinationRecord): readonly DestinationRecord[] {
  const rank = { landmark: 0, major: 1, local: 2 } as const;
  return REGISTRY.records
    .filter(
      (entry) =>
        entry.district === district.id &&
        entry.id !== district.id &&
        entry.source === 'place' &&
        entry.stage === 'open',
    )
    .sort((a, b) => rank[a.prominence] - rank[b.prominence] || a.name.localeCompare(b.name))
    .slice(0, INSIDE_MAX);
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
  const previewSpan = area
    ? Math.max(REGISTRY.places.get(record.place)?.size.width ?? 200, 160) * 1.3
    : 60;
  const canGo = !area && !here && record.stage === 'open';
  const inside = area ? openInside(record) : [];
  const found = useDiscoveries((state) => state.record);
  const seen = wasRewarded(found, record.place);
  const pays = record.source === 'place' && !seen ? discoveryRewardOf(record.place) : 0;

  return (
    <div
      className={styles.panel}
      style={vars({ '--accent': accentOf(record.filter) })}
      data-testid="place-panel"
    >
      <div className={styles.panelBar}>
        <MapIconButton
          icon={<ChevronLeft size={18} strokeWidth={2.4} />}
          label={t('nav.back.list')}
          onClick={onBack}
          testId="panel-back"
        />
        <span className={styles.panelBarTitle}>{kind}</span>
        {area ? null : (
          <MapIconButton
            icon={
              saved ? (
                <BookmarkCheck size={18} strokeWidth={2.4} />
              ) : (
                <Bookmark size={18} strokeWidth={2.4} />
              )
            }
            label={saved ? t('nav.unsave') : t('nav.save')}
            onClick={onSave}
            testId="panel-save"
          />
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
        <p
          className={cx(styles.panelOpen, styles[`tone-${opening.tone}`])}
          data-testid="panel-open"
        >
          <span className={styles.openDot} aria-hidden="true" />
          {opening.text}
        </p>
        <p className={styles.panelWhere}>{where === null ? kind : `${kind} · ${where}`}</p>
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>{t('nav.stat.distance')}</dt>
            <dd data-testid="panel-distance">
              {here ? t('map.here') : distanceLabel(measured.metres, measured.basis)}
            </dd>
          </div>
          {area || here ? null : (
            <div className={styles.stat}>
              <dt>{t('nav.stat.walk')}</dt>
              <dd data-testid="panel-walk">{minutesLabel(measured.walkMinutes)}</dd>
            </div>
          )}
        </dl>
        <p className={styles.panelLine}>{record.line}</p>
        {/* A promise about a place not yet reached; it is only paid on arrival,
            through the Jar, and announced then (`GoPanel`). */}
        {pays > 0 ? (
          <p className={styles.firstVisit} data-testid={`new-${record.place}`}>
            {t('map.discovery.pays', { coins: formatCoinsFull(pays) })}
          </p>
        ) : seen ? (
          <p className={styles.panelBeen} data-testid={`seen-${record.place}`}>
            {t('map.discovery.seen')}
          </p>
        ) : null}

        {record.activities.length === 0 ? null : (
          <section className={styles.panelSection}>
            <h3 className={styles.sectionLabel}>{t('nav.do')}</h3>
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
            <h3 className={styles.sectionLabel}>{t('nav.ways')}</h3>
            <ul className={styles.tags} data-testid="panel-ways">
              {record.reachedBy.map((mode) => (
                <li key={mode} className={styles.tag}>
                  <span aria-hidden="true">{REACH_ICON[mode]}</span>
                  {t(`nav.reach.${mode}`)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {inside.length === 0 ? null : (
          <section className={styles.panelSection} data-testid="panel-inside">
            <h3 className={styles.sectionLabel}>{t('nav.inside')}</h3>
            <ul className={styles.nearList}>
              {inside.map((entry) => (
                <li key={entry.id}>
                  <span style={vars({ '--accent': accentOf(entry.filter) })}>
                    <MapRow
                      onClick={() => {
                        onPick(entry.id);
                      }}
                    >
                      <span className={styles.nearMark} aria-hidden="true">
                        <MarkGlyph mark={entry.mark} />
                      </span>
                      <span className={styles.nearName}>{entry.name}</span>
                      <span className={styles.nearGap}>{PLACE_CATEGORY_LABEL[entry.filter]}</span>
                    </MapRow>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {near.length === 0 ? null : (
          <section className={styles.panelSection}>
            <h3 className={styles.sectionLabel}>{t('nav.near')}</h3>
            <ul className={styles.nearList}>
              {near.map((entry) => (
                <li key={entry.record.id}>
                  <span style={vars({ '--accent': accentOf(entry.record.filter) })}>
                    <MapRow
                      onClick={() => {
                        onPick(entry.record.id);
                      }}
                    >
                      <span className={styles.nearMark} aria-hidden="true">
                        <MarkGlyph mark={entry.record.mark} />
                      </span>
                      <span className={styles.nearName}>{entry.record.name}</span>
                      <span className={styles.nearGap}>
                        {distanceLabel(entry.metres, entry.basis)}
                      </span>
                    </MapRow>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className={styles.panelActions}>
        {area ? (
          <MapButton onClick={onOpenArea} testId="panel-open-area">
            {t('nav.open.area')}
          </MapButton>
        ) : (
          <MapButton
            onClick={onGo}
            disabled={!canGo}
            icon={<Navigation size={18} strokeWidth={2.4} />}
            testId="panel-go"
          >
            {here ? t('map.here') : record.stage === 'open' ? t('map.go') : opening.text}
          </MapButton>
        )}
      </div>
    </div>
  );
}
