import { useState } from 'react';
import { House, MapPin } from 'lucide-react';
import {
  CHARACTERS,
  INTERACTIONS,
  NEED_DISPLAY,
  ROOMMATES,
  MAP_LEVEL_LABEL,
  WORLD_AREAS,
  formatList,
  formatNumber,
  placeAt,
  placeOfObject,
  t,
  worldMapSource,
  type CharacterId,
  type InteractionDef,
  type NeedKey,
  type MapLevel,
  type MapPlace,
  type MapView,
  type WorldPlaceDef,
} from '@roomate/content';
import {
  Badge,
  Button,
  Panel,
  Screen,
  SegmentedControl,
  TabBar,
  cx,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './MapScreen.module.css';

/** Where somebody is, as the map can honestly report it. */
interface Pin {
  readonly id: CharacterId;
  readonly name: string;
  /** True for the player's own raccoon. */
  readonly you: boolean;
  /** The place they are in, or null when the flat is not running. */
  readonly place: WorldPlaceDef | null;
  /** What they are doing, while the flat is running. */
  readonly doing: string;
  /** Their spot on the plan, in metres, when it is known. */
  readonly at: { readonly x: number; readonly z: number } | null;
  /** The room their bed is in: what the map can say when nobody is home. */
  readonly bed: WorldPlaceDef | null;
}

/** A room is labelled with its name only when the name will fit inside it. */
const LABEL_MIN_WIDTH = 2.6;

/** The need an action helps most, or null when it only cleans or costs. */
function bestNeed(interaction: InteractionDef): NeedKey | null {
  let best: NeedKey | null = null;
  let most = 0;
  for (const [key, delta] of Object.entries(interaction.needDeltas)) {
    if (delta !== undefined && delta > most) {
      most = delta;
      best = key as NeedKey;
    }
  }
  return best;
}

/**
 * What the flat holds, worth showing before a player walks in: four chores,
 * because those are what rent is paid with, and four things that are not
 * work. Read off the interaction table, so nothing here can go out of date.
 */
const IN_FLAT: readonly InteractionDef[] = [
  ...INTERACTIONS.filter((i) => i.chore === true).slice(0, 4),
  ...INTERACTIONS.filter((i) => i.chore !== true).slice(0, 4),
];

/**
 * The map: the building, as far as it is built.
 *
 * It draws the areas a player can actually reach — today that is Flat 3B,
 * room by room, straight off the apartment data the simulation walks in —
 * and says who is standing where. The landing and the rest of the building
 * join the same drawing by being added to `WORLD_AREAS` in the content
 * package, not by this screen being rewritten. Nothing is drawn that a
 * player cannot walk to.
 */
export function MapScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const characterId = useProfile((s) => s.characterId);
  const agents = useGameStore((s) => s.agents);
  const mates = useGameStore((s) => s.roommates);
  const roomName = useGameStore((s) => s.roomName);
  const live = agents.length > 0;
  const levels = worldMapSource.levels();
  const [level, setLevel] = useState<MapLevel>(levels[0] ?? 'building');
  /*
   * Whatever the source hands over. Today that is the flat's rooms; when a
   * world graph implements the same two methods, the same view draws its
   * districts and streets without a line changing here.
   */
  const view = worldMapSource.view(level);
  const pins = pinsFor(view?.places ?? [], characterId, agents, mates);
  const yourPlace = view?.places.find((place) => place.name === roomName) ?? null;

  return (
    <Screen
      fill
      wide
      testId="map-screen"
      header={
        <SubHeader
          title={t('destinations.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      {levels.length > 1 ? (
        <div className={styles.levels}>
          <SegmentedControl
            label={t('map.level.label')}
            options={levels.map((one) => ({ id: one, label: MAP_LEVEL_LABEL[one] }))}
            value={level}
            onChange={setLevel}
            block
            testId="map-levels"
          />
        </div>
      ) : null}

      {view === null ? (
        <Panel title={t('map.plan.heading')}>
          <p className={styles.note}>{t('map.none')}</p>
        </Panel>
      ) : (
        <Panel title={view.parent?.name ?? t('map.plan.heading')} testId={`area-${view.level}`}>
          <p className={styles.note}>{view.parent?.line ?? t('map.plan.note')}</p>
          <AreaPlan view={view} pins={pins} yourPlaceId={yourPlace?.id ?? null} />
          <p className={styles.note} data-testid="map-live">
            {live ? t('map.live.on') : t('map.live.off')}
          </p>
          <ol className={styles.legend}>
            {view.places.map((place, index) => {
              const here = pins.filter((pin) => pin.place?.id === place.id);
              const yours = yourPlace?.id === place.id;
              return (
                <li
                  key={place.id}
                  className={cx(styles.legendRow, yours && styles.legendYou)}
                  data-testid={`place-${place.id}`}
                >
                  <span className={styles.legendNumber}>{formatNumber(index + 1)}</span>
                  <span className={styles.legendText}>
                    <span className={styles.legendName}>{place.name}</span>
                    <span className={styles.note}>{place.line}</span>
                  </span>
                  {yours ? (
                    <Badge tone="gold" label={t('map.you')}>
                      {t('map.you')}
                    </Badge>
                  ) : null}
                  {here.length > 0 ? (
                    <span className={styles.legendWho}>
                      {formatList(here.map((pin) => pin.name))}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Panel>
      )}

      <Panel title={t('map.where.heading')}>
        <ul className={styles.who}>
          {whoFor(characterId, agents, mates).map((pin) => (
            <li key={pin.id} className={styles.whoRow} data-testid={`who-${pin.id}`}>
              <span className={styles.whoIcon} aria-hidden="true">
                <MapPin size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.whoName}>{pin.name}</span>
              <span className={styles.note}>
                {pin.place === null
                  ? pin.bed === null
                    ? t('map.room.unknown')
                    : t('map.room.bed', { room: pin.bed.name })
                  : t('map.room.in', { room: pin.place.name })}
              </span>
              {pin.doing === '' ? null : <span className={styles.whoDoing}>{pin.doing}</span>}
            </li>
          ))}
        </ul>
        <div className={styles.action}>
          <Button
            icon={<House size={18} strokeWidth={2.6} />}
            onClick={() => {
              go('play');
            }}
            testId="map-play"
          >
            {t('map.action.play')}
          </Button>
        </div>
      </Panel>

      <Panel title={t('destinations.inflat.heading')} fill>
        <p className={styles.note}>{t('destinations.inflat.note')}</p>
        <ul className={styles.doing}>
          {IN_FLAT.map((interaction) => {
            const need = bestNeed(interaction);
            return (
              <li
                key={interaction.id}
                className={styles.doingRow}
                data-testid={`in-flat-${interaction.id}`}
              >
                <span className={styles.doingName}>{interaction.tag}</span>
                <span className={styles.doingMeta}>
                  {interaction.chore === true ? (
                    <span className={styles.chore}>{t('destinations.inflat.chore')}</span>
                  ) : null}
                  {need === null ? null : (
                    <span
                      className={styles.need}
                      style={vars({ '--need-tone': `var(${NEED_DISPLAY[need].token})` })}
                    >
                      {NEED_DISPLAY[need].label}
                    </span>
                  )}
                  <span className={styles.minutes}>
                    {interaction.durationMinutes} {t('destinations.inflat.minutes')}
                  </span>
                </span>
                <span className={styles.doingLine}>{interaction.label}</span>
              </li>
            );
          })}
        </ul>
      </Panel>
    </Screen>
  );
}

interface AgentLike {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
}

interface MateLike {
  readonly id: CharacterId;
  readonly name: string;
  readonly doing: string;
}

/** Everybody the map can place inside the view it is drawing. */
function pinsFor(
  places: readonly MapPlace[],
  playerId: CharacterId,
  agents: readonly AgentLike[],
  mates: readonly MateLike[],
): readonly Pin[] {
  return whoFor(playerId, agents, mates).filter((pin) =>
    pin.place === null ? false : places.some((place) => place.id === pin.place?.id),
  );
}

/**
 * The flat's raccoons, with wherever each of them honestly is: their spot on
 * the plan while the simulation is running, their own bed when it is not.
 */
function whoFor(
  playerId: CharacterId,
  agents: readonly AgentLike[],
  mates: readonly MateLike[],
): readonly Pin[] {
  const area = WORLD_AREAS[0];
  const pins: Pin[] = [];
  for (const mate of ROOMMATES) {
    if (mate.id === playerId) continue;
    const character = CHARACTERS.find((candidate) => candidate.id === mate.id);
    const agent = agents.find((candidate) => candidate.id === mate.id);
    const seen = mates.find((candidate) => candidate.id === mate.id);
    pins.push({
      id: mate.id,
      name: character?.name ?? mate.id,
      you: false,
      place:
        agent === undefined || area === undefined ? null : placeAt(area, agent.x, agent.z),
      doing: seen?.doing ?? '',
      at: agent === undefined ? null : { x: agent.x, z: agent.z },
      bed: placeOfObject(mate.bedObjectId),
    });
  }
  return pins;
}

interface AreaPlanProps {
  readonly view: MapView;
  readonly pins: readonly Pin[];
  readonly yourPlaceId: string | null;
}

/**
 * Whatever the source handed over, drawn from above.
 *
 * An SVG in the plan's own units, so a flat is its real measurements and a
 * district would be its real block sizes. The component knows nothing about
 * what it is drawing beyond the rectangles it was given.
 */
function AreaPlan({ view, pins, yourPlaceId }: AreaPlanProps): React.JSX.Element {
  const padding = Math.max(0.3, view.width * 0.025);
  return (
    <svg
      className={styles.plan}
      viewBox={`${-padding} ${-padding} ${view.width + padding * 2} ${view.depth + padding * 2}`}
      role="img"
      aria-label={view.parent?.name ?? t('map.plan.heading')}
      data-testid={`plan-${view.parent?.id ?? view.level}`}
    >
      {view.places.map((place, index) => {
        if (place.rect === null) return null;
        const width = place.rect.x[1] - place.rect.x[0];
        const depth = place.rect.z[1] - place.rect.z[0];
        return (
          <g key={place.id}>
            <rect
              x={place.rect.x[0]}
              y={place.rect.z[0]}
              width={width}
              height={depth}
              rx={0.18}
              className={cx(
                styles.room,
                styles[place.kind],
                !place.reachable && styles.scenery,
                yourPlaceId === place.id && styles.yours,
              )}
            />
            <text
              x={place.rect.x[0] + width / 2}
              y={place.rect.z[0] + depth / 2 + 0.12}
              className={styles.planNumber}
            >
              {formatNumber(index + 1)}
            </text>
            {width >= LABEL_MIN_WIDTH * (view.width / 12) ? (
              <text
                x={place.rect.x[0] + width / 2}
                y={place.rect.z[0] + depth / 2 + 0.85}
                className={styles.planName}
              >
                {place.name}
              </text>
            ) : null}
          </g>
        );
      })}
      {pins.map((pin) =>
        pin.at === null ? null : (
          <circle key={pin.id} cx={pin.at.x} cy={pin.at.z} r={0.34} className={styles.pin} />
        ),
      )}
    </svg>
  );
}
