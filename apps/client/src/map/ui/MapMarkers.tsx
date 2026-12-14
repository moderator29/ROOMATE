/**
 * The destinations on the map, as buttons a thumb can hit.
 *
 * Contextual visibility (directive §9A, "do not fill the map with hundreds of
 * confusing icons"): the city view shows its districts and landmarks, the
 * district view adds the major places, and the street view shows everything,
 * stops included. Labels are placed greedily by prominence and dropped where
 * they would overlap, so the map never turns into a pile of words.
 *
 * Each mark is a 28 px disc in its filter's accent inside a 44 px hit area.
 */

import { memo } from 'react';
import { t } from '@roomate/content';
import type { CityPoint, DestinationRecord } from '@roomate/sim';
import { cx, vars } from '../../ui/index.ts';
import { toScreen, type MapCamera, type MapLevelId, type MapViewport } from '../camera.ts';
import { stageWord } from '../format.ts';
import { REGISTRY } from '../registry.ts';
import { MapLabelButton, MapPin } from './controls.tsx';
import { MarkGlyph, accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const RANK = { landmark: 0, major: 1, local: 2 } as const;

function shownAt(record: DestinationRecord, level: MapLevelId): boolean {
  if (record.kind === 'city' || record.kind === 'country') return false;
  if (record.kind === 'district') return level === 'city';
  if (level === 'city') return false;
  if (level === 'district') return record.prominence !== 'local';
  return true;
}

/**
 * Where a mark stands: a place at its door, a district's name just inside the
 * top edge of its outline, clear of the player's dot in its middle.
 */
function anchorOf(record: DestinationRecord): CityPoint {
  if (record.kind !== 'district') return record.door ?? record.point;
  const depth = REGISTRY.places.get(record.place)?.size.depth ?? 0;
  return { x: record.point.x, z: record.point.z - depth / 2 };
}

interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

const overlaps = (a: Box, b: Box): boolean =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

/** Rough label width at 14 px: wide enough to keep labels from colliding. */
const labelWidth = (name: string): number => 16 + name.length * 7.4;

export interface MapMarkersProps {
  readonly camera: MapCamera;
  readonly viewport: MapViewport;
  readonly level: MapLevelId;
  readonly selectedId: string | null;
  readonly player: CityPoint;
  /** The mode of a journey under way, drawn on the moving player; null when still. */
  readonly travelMode: string | null;
  readonly onPick: (id: string) => void;
  /** A grouped mark was tapped: zoom in about this screen point. */
  readonly onGather: (at: CityPoint) => void;
}

function MapMarkersInner({
  camera,
  viewport,
  level,
  selectedId,
  player,
  travelMode,
  onPick,
  onGather,
}: MapMarkersProps): React.JSX.Element {
  const visible = REGISTRY.records
    .filter((record) => shownAt(record, level) || record.id === selectedId)
    .map((record) => ({ record, at: toScreen(camera, viewport, anchorOf(record)) }))
    .filter(
      ({ at }) =>
        at.x > viewport.inset - 20 &&
        at.x < viewport.width + 20 &&
        at.z > -20 &&
        at.z < viewport.height + 20,
    )
    .sort(
      (a, b) =>
        Number(b.record.id === selectedId) - Number(a.record.id === selectedId) ||
        RANK[a.record.prominence] - RANK[b.record.prominence],
    );

  // Two passes. Discs first, in prominence order: a disc that would sit on
  // one already placed joins it as a count and shows itself at a closer
  // zoom, so pins never pile up. Then labels, in the same order, each only
  // where it covers no disc and no label already placed.
  const marks: { record: DestinationRecord; at: CityPoint; showLabel: boolean; more: number }[] =
    [];
  for (const { record, at } of visible) {
    const chosen = record.id === selectedId;
    const host = chosen
      ? undefined
      : marks.find(
          (mark) =>
            mark.record.kind !== 'district' &&
            record.kind !== 'district' &&
            Math.hypot(mark.at.x - at.x, mark.at.z - at.z) < 30,
        );
    if (host !== undefined) {
      host.more += 1;
      continue;
    }
    marks.push({ record, at, showLabel: false, more: 0 });
  }
  const taken: Box[] = marks
    .filter((mark) => mark.record.kind !== 'district')
    .map(({ at }) => ({ x0: at.x - 15, x1: at.x + 15, z0: at.z - 15, z1: at.z + 15 }));
  for (const mark of marks) {
    if (mark.record.kind === 'district') {
      mark.showLabel = true;
      continue;
    }
    const label: Box = {
      x0: mark.at.x + 16,
      x1: mark.at.x + 16 + labelWidth(mark.record.name),
      z0: mark.at.z - 10,
      z1: mark.at.z + 10,
    };
    mark.showLabel = mark.record.id === selectedId || !taken.some((box) => overlaps(box, label));
    if (mark.showLabel) taken.push(label);
  }

  const you = toScreen(camera, viewport, player);

  return (
    <div className={styles.markers}>
      {marks.map(({ record, at, showLabel, more }) => {
        const area = record.kind === 'district';
        // A district drawn smaller than its own name carries the name above it.
        const depth = REGISTRY.places.get(record.place)?.size.depth ?? 0;
        const above = area && depth * camera.scale < 64;
        return (
          <div
            key={record.id}
            className={cx(
              styles.marker,
              area && styles.markerArea,
              above && styles.markerAbove,
              record.stage !== 'open' && styles.markerDim,
              record.id === selectedId && styles.markerSelected,
            )}
            style={vars({
              '--mx': `${at.x}px`,
              '--mz': `${at.z}px`,
              '--accent': accentOf(record.filter),
            })}
          >
            {area ? (
              <MapLabelButton
                onClick={() => {
                  onPick(record.id);
                }}
                testId={`mark-${record.id}`}
              >
                <span className={styles.markerLabel}>
                  {record.name}
                  {record.stage !== 'open' ? (
                    <span className={styles.markerNote}>{stageWord(record.stage)}</span>
                  ) : null}
                </span>
              </MapLabelButton>
            ) : (
              <>
                <MapPin
                  icon={<MarkGlyph mark={record.mark} />}
                  label={
                    more > 0
                      ? t('nav.group', { name: record.name, count: String(more) })
                      : record.name
                  }
                  chosen={record.id === selectedId}
                  onClick={() => {
                    if (more > 0) onGather(at);
                    else onPick(record.id);
                  }}
                  testId={`mark-${record.id}`}
                />
                {more > 0 ? (
                  <span className={styles.markerMore} aria-hidden="true">
                    +{more}
                  </span>
                ) : null}
                {showLabel ? (
                  <span className={styles.markerLabel} aria-hidden="true">
                    {record.name}
                  </span>
                ) : null}
              </>
            )}
          </div>
        );
      })}
      <span
        className={styles.player}
        style={vars({ '--mx': `${you.x}px`, '--mz': `${you.z}px` })}
        data-testid="map-player"
        aria-label={t('map.here')}
        role="img"
      >
        <span className={styles.playerPulse} aria-hidden="true" />
        <span className={styles.playerDot} aria-hidden="true" />
        {travelMode === null ? null : (
          <span className={styles.playerMode} aria-hidden="true" data-testid="map-traveller">
            <MarkGlyph mark={travelMode} />
          </span>
        )}
      </span>
    </div>
  );
}

export const MapMarkers = memo(MapMarkersInner);
