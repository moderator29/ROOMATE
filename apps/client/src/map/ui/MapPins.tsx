/**
 * Everything with a name on the map: districts, places, your car and you.
 *
 * They are page elements, not paint, so they stay sharp, can be read out and
 * can be reached with the Tab key. The engine carries each one by its city
 * point; nothing here runs while the map moves.
 */

import { memo, useCallback } from 'react';
import { t, type CharacterId } from '@roomate/content';
import type { CityPoint } from '@roomate/sim';
import { Icon, Portrait } from '../../kit/index.ts';
import { cx, vars } from '../../ui/index.ts';
import type { AreaName, PlacePin } from '../pinLayout.ts';
import { AreaKey, MapPinKey } from './controls.tsx';
import { closedWords } from '../closed.ts';
import { CarFront, Hammer } from './icons.ts';
import type { MapEngine } from './mapEngine.ts';
import { accentOf, markOf } from './marks.tsx';
import styles from './CityMap.module.css';

interface CarriedProps {
  readonly engine: MapEngine | null;
  readonly id: string;
  readonly at: CityPoint;
  readonly className?: string | undefined;
  readonly children: React.ReactNode;
}

/** An element the engine keeps on its spot of the city. */
function Carried({ engine, id, at, className, children }: CarriedProps): React.JSX.Element {
  const { x, z } = at;
  const hold = useCallback(
    (element: HTMLDivElement | null) => {
      if (element === null || engine === null) return undefined;
      engine.carry(id, element, { x, z });
      return () => {
        engine.carry(id, null, { x, z });
      };
    },
    [engine, id, x, z],
  );
  return (
    <div ref={hold} className={cx(styles.carried, className)}>
      {children}
    </div>
  );
}

export interface MapPinsProps {
  readonly engine: MapEngine | null;
  readonly areas: readonly AreaName[];
  readonly pins: readonly PlacePin[];
  readonly chosen: string | null;
  readonly you: CityPoint;
  readonly characterId: CharacterId;
  /** The way they are travelling, while a journey runs. */
  readonly riding: string | null;
  readonly car: CityPoint | null;
  readonly onPick: (id: string) => void;
  readonly onGather: (at: CityPoint) => void;
}

/** The mist says a district is shut; a hammer says somebody is at work under it. */
function ClosedMark({ place }: { readonly place: string }): React.JSX.Element | null {
  const words = closedWords(place);
  if (words === null) return null;
  return (
    <>
      {words.state === 'building' ? (
        <span className={styles.areaLock}>
          <Icon icon={Hammer} size="s" />
        </span>
      ) : null}
      <span className={styles.unseen}>{words.word}</span>
    </>
  );
}

function MapPinsInner({
  engine,
  areas,
  pins,
  chosen,
  you,
  characterId,
  riding,
  car,
  onPick,
  onGather,
}: MapPinsProps): React.JSX.Element {
  return (
    <div className={styles.pins}>
      {areas.map(({ district, at }) => (
        <Carried key={district.id} engine={engine} id={`area:${district.id}`} at={at}>
          <span
            className={cx(
              styles.area,
              district.state !== 'open' && styles.areaPlanned,
              chosen === district.place && styles.areaChosen,
            )}
          >
            <AreaKey
              onClick={() => {
                onPick(district.place);
              }}
              testId={`mark-${district.place}`}
            >
              {district.name}
              {district.state === 'open' ? null : <ClosedMark place={district.place} />}
            </AreaKey>
          </span>
        </Carried>
      ))}

      {car === null ? null : (
        <Carried engine={engine} id="car" at={car}>
          <span className={styles.car} role="img" aria-label={t('nav.car')} data-testid="map-car">
            <Icon icon={CarFront} size="s" />
          </span>
        </Carried>
      )}

      {pins.map(({ record, at, named, more }) => (
        <Carried
          key={record.id}
          engine={engine}
          id={`pin:${record.id}`}
          at={at}
          className={record.id === chosen ? styles.onTop : undefined}
        >
          <span className={styles.pin} style={vars({ '--accent': accentOf(record.filter) })}>
            <MapPinKey
              icon={markOf(record.mark)}
              label={
                more > 0 ? t('nav.group', { name: record.name, count: String(more) }) : record.name
              }
              chosen={record.id === chosen}
              dim={record.stage !== 'open'}
              onClick={() => {
                if (more > 0 && record.id !== chosen) onGather(at);
                else onPick(record.id);
              }}
              testId={`mark-${record.id}`}
            />
            {more > 0 ? (
              <span className={styles.pinMore} aria-hidden="true">
                +{more}
              </span>
            ) : null}
            {named ? (
              <span className={styles.pinName} aria-hidden="true">
                {record.name}
              </span>
            ) : null}
          </span>
        </Carried>
      ))}

      <Carried engine={engine} id="you" at={you} className={styles.onTop}>
        <span className={styles.you} role="img" aria-label={t('map.here')} data-testid="map-player">
          <span className={styles.youRing} aria-hidden="true" />
          <span className={styles.youFace}>
            <Portrait characterId={characterId} size="s" />
          </span>
          {riding === null ? null : (
            <span className={styles.youRiding} data-testid="map-traveller">
              <Icon icon={markOf(riding)} size="s" />
            </span>
          )}
        </span>
      </Carried>
    </div>
  );
}

export const MapPins = memo(MapPinsInner);
