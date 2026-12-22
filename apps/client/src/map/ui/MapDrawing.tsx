/**
 * The map's ground: the city, its districts, Market Row's real streets and
 * buildings, the transport lines, and the route line when there is one.
 *
 * Everything is drawn from the data the world is built from: the generated
 * district layout (the same streets and footprints the 3D street stands on),
 * the place tree's district outlines and the Tailway's own track polylines.
 * Nothing here is decoration painted to look like a city.
 *
 * Geometry is in city metres under one transform; strokes do not scale, so
 * lines stay crisp at every zoom.
 */

import { memo } from 'react';
import { SEED_CITY, TAILWAY_LINES, TAILWAY_STOPS } from '@roomate/content';
import type { CityPoint, DestinationRecord } from '@roomate/sim';
import { vars } from '../../ui/index.ts';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import type { MapCamera, MapLevelId, MapViewport } from '../camera.ts';
import { REGISTRY, STREETS } from '../registry.ts';
import { accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const LAYOUT = MARKET_ROW_LAYOUT;
const CITY = REGISTRY.places.get(SEED_CITY);

/** Districts of this city, from the place tree: the outlines the city view is made of. */
const DISTRICTS: readonly DestinationRecord[] = REGISTRY.records.filter(
  (record) => record.kind === 'district' && record.city === SEED_CITY,
);

function districtRect(record: DestinationRecord): { x: number; z: number; w: number; d: number } {
  const size = REGISTRY.places.get(record.place)?.size ?? { width: 0, depth: 0 };
  return {
    x: record.point.x - size.width / 2,
    z: record.point.z - size.depth / 2,
    w: size.width,
    d: size.depth,
  };
}

function footprint(building: (typeof LAYOUT.buildings)[number]): {
  x: number;
  z: number;
  w: number;
  d: number;
} {
  const alongX = building.facing === 0 || building.facing === 2;
  const w = alongX ? building.width : building.depth;
  const d = alongX ? building.depth : building.width;
  return { x: building.x - w / 2, z: building.z - d / 2, w, d };
}

const pointsOf = (path: readonly CityPoint[]): string => path.map((p) => `${p.x},${p.z}`).join(' ');

export interface MapDrawingProps {
  readonly camera: MapCamera;
  readonly viewport: MapViewport;
  readonly level: MapLevelId;
  /** The place picked, outlined in its accent. */
  readonly selected: DestinationRecord | null;
  /** The walking route to the selected place, in city metres. */
  readonly route: readonly CityPoint[] | null;
}

function MapDrawingInner({
  camera,
  viewport,
  level,
  selected,
  route,
}: MapDrawingProps): React.JSX.Element {
  const centreX = viewport.inset + Math.max(1, viewport.width - viewport.inset) / 2;
  const transform = `translate(${centreX} ${viewport.height / 2}) scale(${camera.scale}) translate(${-camera.cx} ${-camera.cz})`;
  const detailed = level !== 'city';
  const close = level === 'local' || level === 'destination';
  const citySize = CITY?.size ?? { width: 0, depth: 0 };

  const accent = selected === null ? undefined : vars({ '--accent': accentOf(selected.filter) });
  return (
    <svg
      className={styles.drawing}
      style={accent}
      width={viewport.width}
      height={viewport.height}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="map-listed"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" className={styles.listedFill} />
          <line x1="0" y1="0" x2="0" y2="8" className={styles.listedHatch} />
        </pattern>
      </defs>
      <rect width={viewport.width} height={viewport.height} className={styles.ground} />
      <g transform={transform}>
        <rect
          x={-citySize.width / 2}
          y={-citySize.depth / 2}
          width={citySize.width}
          height={citySize.depth}
          className={styles.land}
        />
        {DISTRICTS.map((district) => {
          const rect = districtRect(district);
          const listed = district.stage === 'planned' || district.stage === 'locked';
          return (
            <rect
              key={district.id}
              x={rect.x}
              y={rect.z}
              width={rect.w}
              height={rect.d}
              rx={Math.min(rect.w, rect.d) * 0.06}
              className={listed ? styles.districtListed : styles.district}
              fill={listed ? 'url(#map-listed)' : undefined}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {LAYOUT.blocks.map((block) => (
          <rect
            key={block.id}
            x={block.x}
            y={block.z}
            width={block.width}
            height={block.depth}
            rx={1.5}
            className={styles.block}
          />
        ))}
        {LAYOUT.square === null ? null : (
          <rect
            x={LAYOUT.square.x + 2.4}
            y={LAYOUT.square.z + 2.4}
            width={LAYOUT.square.width - 4.8}
            height={LAYOUT.square.depth - 4.8}
            rx={3}
            className={styles.park}
          />
        )}
        {STREETS.lines.map((line, index) => (
          <line
            key={`road-${index}`}
            x1={line.from.x}
            y1={line.from.z}
            x2={line.to.x}
            y2={line.to.z}
            strokeWidth={(LAYOUT.streets[index]?.width ?? 10) * (detailed ? 0.8 : 0.6)}
            className={styles.road}
          />
        ))}
        {close
          ? STREETS.lines.map((line, index) => (
              <line
                key={`lane-${index}`}
                x1={line.from.x}
                y1={line.from.z}
                x2={line.to.x}
                y2={line.to.z}
                className={styles.laneLine}
                vectorEffect="non-scaling-stroke"
              />
            ))
          : null}
        {detailed
          ? LAYOUT.buildings.map((building) => {
              const rect = footprint(building);
              const isSelected =
                selected !== null &&
                building.place !== null &&
                selected.place.startsWith(building.place);
              return (
                <rect
                  key={building.id}
                  x={rect.x}
                  y={rect.z}
                  width={rect.w}
                  height={rect.d}
                  rx={0.6}
                  className={
                    isSelected
                      ? styles.buildingSelected
                      : building.place === null
                        ? styles.building
                        : styles.buildingPlace
                  }
                  vectorEffect="non-scaling-stroke"
                />
              );
            })
          : null}
        {close
          ? null
          : TAILWAY_LINES.map((line) => (
              <polyline
                key={line.id}
                points={pointsOf(line.path)}
                stroke={line.colour}
                className={detailed ? styles.railFaint : styles.rail}
                vectorEffect="non-scaling-stroke"
              />
            ))}
        {detailed
          ? null
          : TAILWAY_STOPS.map((stop) => (
              <circle
                key={stop.id}
                cx={stop.at.x}
                cy={stop.at.z}
                r={4 / camera.scale}
                className={stop.status === 'open' ? styles.station : styles.stationListed}
                vectorEffect="non-scaling-stroke"
              />
            ))}
        {route === null || route.length < 2 ? null : (
          <>
            <polyline
              points={pointsOf(route)}
              className={styles.routeCasing}
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={pointsOf(route)}
              className={styles.route}
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </g>
    </svg>
  );
}

export const MapDrawing = memo(MapDrawingInner);
