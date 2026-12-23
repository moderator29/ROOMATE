/**
 * One place: a picture, what it is, whether it is open, who is in there, how
 * far, and one gold Go. Every line of it is worked out from the world.
 *
 * The picture is the game's own, unretouched, where there is one. Where there
 * is not, the map draws the place itself, close up, in this hour's light.
 */

import { useEffect, useRef } from 'react';
import {
  PLACE_CATEGORY_LABEL,
  formatCoinsFull,
  getCharacter,
  t,
  type CharacterId,
} from '@roomate/content';
import { wasRewarded, type DestinationRecord, type Measured } from '@roomate/sim';
import { List, Portrait, Row, Coin } from '../../kit/index.ts';
import { cx } from '../../ui/index.ts';
import { useDiscoveries } from '../../state/discoveries.ts';
import type { MapPalette } from '../draw/colours.ts';
import { cityDrawing } from '../draw/city.ts';
import { paintCity } from '../draw/paintCity.ts';
import { plainFrame } from '../draw/projection.ts';
import { distanceLabel, minutesLabel, openingOf } from '../format.ts';
import { closedWords, districtOpen } from '../closed.ts';
import { closeUpOf, placeSpan } from '../cityView.ts';
import { fitView, viewAt } from '../motion.ts';
import { stillOf, stillSource } from '../pictures.ts';
import { discoveryRewardOf } from '../placePurpose.ts';
import { paintPortrait } from '../draw/landmarks/portrait.ts';
import { REGISTRY } from '../registry.ts';
import { OpenWord, PlaceDisc } from './BrowseList.tsx';
import styles from './CityMap.module.css';

/** The most places a district's own list shows: the rest are on the map. */
const INSIDE_MAX = 8;
const RANK = { landmark: 0, major: 1, local: 2 } as const;

/** What is open inside a district, the landmarks first. */
export function openInside(district: DestinationRecord): readonly DestinationRecord[] {
  return REGISTRY.records
    .filter(
      (entry) =>
        entry.district === district.id &&
        entry.id !== district.id &&
        entry.source === 'place' &&
        entry.stage === 'open',
    )
    .sort((a, b) => RANK[a.prominence] - RANK[b.prominence] || a.name.localeCompare(b.name))
    .slice(0, INSIDE_MAX);
}

const PICTURE = { width: 390, height: 180 } as const;

/** The place, drawn by the map: close enough to see its door. */
function DrawnPicture({
  record,
  palette,
}: {
  readonly record: DestinationRecord;
  readonly palette: MapPalette;
}): React.JSX.Element {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (element === null || ctx === null || ctx === undefined) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    element.width = PICTURE.width * ratio;
    element.height = PICTURE.height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const shut = cityDrawing().districts.find(
      (district) => district.place === record.place && district.state !== 'open',
    );
    if (shut !== undefined) {
      paintPortrait(ctx, shut, PICTURE, palette);
      return;
    }
    const frame = plainFrame(PICTURE.width, PICTURE.height);
    paintCity(ctx, {
      view:
        record.kind === 'district'
          ? fitView(closeUpOf(record.place), frame, { margin: 4, closest: 2.6 })
          : viewAt(record.point, placeSpan(record.place, 34), frame),
      frame,
      palette,
      drawing: cityDrawing(),
    });
  }, [record, palette]);
  return <canvas ref={canvas} className={styles.picture} role="img" aria-label={t('nav.drawn')} />;
}

export interface PlaceCardProps {
  readonly record: DestinationRecord;
  readonly measured: Measured;
  readonly near: readonly Measured[];
  readonly minuteOfDay: number;
  readonly here: boolean;
  readonly who: readonly CharacterId[];
  readonly palette: MapPalette;
  readonly onPick: (id: string) => void;
}

export function PlaceCard({
  record,
  measured,
  near,
  minuteOfDay,
  here,
  who,
  palette,
  onPick,
}: PlaceCardProps): React.JSX.Element {
  const area = record.kind === 'district';
  const still = stillOf(record.place);
  const inside = area ? openInside(record) : [];
  const seen = wasRewarded(
    useDiscoveries((state) => state.record),
    record.place,
  );
  const pays =
    record.source === 'place' && record.stage === 'open' && !seen
      ? discoveryRewardOf(record.place)
      : 0;
  const others = area
    ? inside.map((entry) => ({ record: entry, detail: PLACE_CATEGORY_LABEL[entry.filter] }))
    : near.map((entry) => ({
        record: entry.record,
        detail: distanceLabel(entry.metres, entry.basis),
      }));

  const closed = record.kind === 'district' ? closedWords(record.place) : null;

  return (
    <div className={styles.card} data-testid="place-panel">
      {still === null ? (
        <DrawnPicture record={record} palette={palette} />
      ) : (
        <img className={styles.picture} src={stillSource(still)} alt={record.name} />
      )}
      <p className={styles.lead}>{closed === null ? record.line : closed.line}</p>
      {closed !== null ? null : record.stage === 'planned' && !districtOpen(record.place) ? (
        <p className={styles.quiet}>{t('nav.planned.note')}</p>
      ) : (
        <dl className={styles.facts}>
          <div>
            <dt>{t('nav.stat.status')}</dt>
            <dd data-testid="panel-open">{openingOf(record, minuteOfDay).text}</dd>
          </div>
          <div>
            <dt>{t('nav.stat.distance')}</dt>
            <dd data-testid="panel-distance">
              {here ? t('map.here') : distanceLabel(measured.metres, measured.basis)}
            </dd>
          </div>
          {here || measured.basis !== 'street' ? null : (
            <div>
              <dt>{t('nav.stat.walk')}</dt>
              <dd data-testid="panel-walk">{minutesLabel(measured.walkMinutes)}</dd>
            </div>
          )}
        </dl>
      )}
      {who.length === 0 ? null : (
        <section data-testid="panel-who">
          <h3 className={styles.section}>{t('nav.who')}</h3>
          <ul className={styles.faces}>
            {who.map((id) => (
              <li key={id}>
                <Portrait characterId={id} size="m" />
                <span>{getCharacter(id).name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {pays > 0 ? (
        <p className={styles.pays} data-testid={`new-${record.place}`}>
          <Coin />
          {t('map.discovery.pays', { coins: formatCoinsFull(pays) })}
        </p>
      ) : seen ? (
        <p className={styles.quiet} data-testid={`seen-${record.place}`}>
          {t('map.discovery.seen')}
        </p>
      ) : null}
      {record.activities.length === 0 ? null : (
        <section>
          <h3 className={styles.section}>{t('nav.do')}</h3>
          <ul className={styles.dos}>
            {record.activities.map((activity) => (
              <li key={activity}>{activity}</li>
            ))}
          </ul>
        </section>
      )}
      {others.length === 0 ? null : (
        <section data-testid={area ? 'panel-inside' : 'panel-near'}>
          <h3 className={cx(styles.section)}>{area ? t('nav.inside') : t('nav.near')}</h3>
          <List>
            {others.map((entry) => (
              <Row
                key={entry.record.id}
                title={entry.record.name}
                detail={entry.detail}
                leading={<PlaceDisc record={entry.record} />}
                trailing={<OpenWord record={entry.record} minuteOfDay={minuteOfDay} />}
                onClick={() => {
                  onPick(entry.record.id);
                }}
              />
            ))}
          </List>
        </section>
      )}
    </div>
  );
}
