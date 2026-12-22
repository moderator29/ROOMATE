/**
 * Everything with a name on the map: districts, places, your car and you.
 *
 * They are page elements, not paint, so they stay sharp, can be read out and
 * can be reached with the Tab key. The engine carries each one by its city
 * point; nothing here runs while the map moves.
 */

import { memo, useCallback } from 'react';
import { LANDMARK_WORDS, t, type CharacterId } from '@roomate/content';
import type { CityPoint } from '@roomate/sim';
import { Icon, Portrait } from '../../kit/index.ts';
import { cx, vars } from '../../ui/index.ts';
import { landmarkAt } from '../draw/landmarks/anchors.ts';
import { headOf } from '../draw/landmarks/index.ts';
import type { DrawnDistrict } from '../draw/types.ts';
import { nameWidth, type AreaName, type PlacePin } from '../pinLayout.ts';
import { personKey } from '../people.ts';
import { AreaKey, MapPinKey, PersonKey } from './controls.tsx';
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

/** Room round a landmark's word and between it and the side of the screen. */
const SAID_PAD_PX = 16;

/** A landmark that was tapped, and has something to say about it. */
export interface Said {
  readonly district: DrawnDistrict;
  /** How close the map was, which is how tall the landmark stood. */
  readonly scale: number;
  /** How far across the screen it stood, and how wide the screen is. */
  readonly screen: { readonly x: number; readonly width: number };
  /** When, so that a second tap says it again. */
  readonly turn: number;
}

function LandmarkWord({
  engine,
  said,
}: {
  readonly engine: MapEngine | null;
  readonly said: Said;
}): React.JSX.Element | null {
  const { district, scale, screen, turn } = said;
  const word = LANDMARK_WORDS[district.id];
  if (word === undefined) return null;
  /* Beside the edge it is pushed in, and its tail stays over the landmark. */
  const half = nameWidth(word) / 2 + SAID_PAD_PX;
  const aside = Math.max(half - screen.x, Math.min(screen.width - half - screen.x, 0));
  return (
    <Carried engine={engine} id="said" at={landmarkAt(district)} className={styles.onTop}>
      <span
        key={turn}
        className={styles.said}
        style={{
          ...vars({ '--aside': `${String(aside)}px` }),
          bottom: headOf(district.id, scale) + 8,
        }}
        role="status"
        data-testid={`said-${district.id}`}
      >
        {word}
      </span>
    </Carried>
  );
}

/** A raccoon of the flat who is out in the city: his face, and a tail to the ground he is on. */
export interface PersonPin {
  readonly id: CharacterId;
  readonly name: string;
  readonly at: CityPoint;
  /** Pixels he stands aside, so as not to be under the player's own face from far off. */
  readonly aside: number;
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
  readonly people: readonly PersonPin[];
  /** Whose card is open. */
  readonly followed: CharacterId | null;
  readonly onPerson: (id: CharacterId) => void;
  readonly car: CityPoint | null;
  readonly said: Said | null;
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
  people,
  followed,
  onPerson,
  car,
  said,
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

      {people.map(({ id, name, at, aside }) => (
        <Carried
          key={id}
          engine={engine}
          id={personKey(id)}
          at={at}
          className={id === followed ? styles.onTop : undefined}
        >
          <span
            className={cx(styles.person, id === followed && styles.personOn)}
            style={vars({ '--aside': `${String(aside)}px` })}
          >
            <PersonKey
              label={t('nav.person', { name })}
              onClick={() => {
                onPerson(id);
              }}
              testId={`person-${id}`}
            >
              <Portrait characterId={id} size="s" />
            </PersonKey>
          </span>
        </Carried>
      ))}

      {said === null ? null : <LandmarkWord engine={engine} said={said} />}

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
