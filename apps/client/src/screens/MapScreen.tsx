import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, House, MapPin } from '../ui/icons/index.ts';
import {
  CHARACTERS,
  HOME_UNIT,
  PLACE_CATEGORY_LABEL,
  PLACE_CATEGORY_ORDER,
  formatCoins,
  formatCoinsFull,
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
  type CharacterId,
  type InteractionDef,
  type MapLevel,
  type MapPlace,
  type NeedKey,
  type PlaceCategory,
  type WorldPlaceDef,
} from '@roomate/content';
import { wasRewarded } from '@roomate/sim';
import {
  Badge,
  Button,
  IconButton,
  Panel,
  Screen,
  SegmentedControl,
  TabBar,
  cx,
  useReducedMotion,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useGameStore } from '../game/store.ts';
import { useDiscoveries } from '../state/discoveries.ts';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { WORLD } from '../world/place/arrive.ts';
import { parentForLevel, planViewAt, worldGraphMapSource } from '../map/mapSource.ts';
import { discoveryRewardOf, purposeDefOf } from '../map/placePurpose.ts';
import { useChoices, useTravel } from '../map/travelStore.ts';
import { cheapestWay, nodeOf, reachable } from '../map/travelWorld.ts';
import { countsByPlace } from '../map/whereabouts.ts';
import { isStack } from '../map/stacked.ts';
import { HeadCount } from './map/HeadCount.tsx';
import { MapPlan } from './map/MapPlan.tsx';
import { PlaceMark } from './map/PlaceMark.tsx';
import { PlaceStack } from './map/PlaceStack.tsx';
import { minutesLabel } from './map/TravelSheet.tsx';
import { TravelSheet } from './map/TravelSheet.tsx';
import { ArrivalCard, JourneyCard } from './map/JourneyCard.tsx';
import { SubHeader } from './SubHeader.tsx';
import styles from './MapScreen.module.css';

/** Where somebody is, as the map can honestly report it. */
interface Pin {
  readonly id: CharacterId;
  readonly name: string;
  /** The place they are in, or null when the flat is not running. */
  readonly place: WorldPlaceDef | null;
  /** What they are doing, while the flat is running. */
  readonly doing: string;
  /** Their spot on the flat's plan, in metres, when it is known. */
  readonly at: { readonly x: number; readonly z: number } | null;
  /** The room their bed is in: what the map can say when nobody is home. */
  readonly bed: WorldPlaceDef | null;
}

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
 * What the flat holds, worth showing while the map is looking inside it:
 * four chores, because those are what rent is paid with, and four things
 * that are not work. Read off the interaction table, so nothing here can go
 * out of date.
 */
const IN_FLAT: readonly InteractionDef[] = [
  ...INTERACTIONS.filter((i) => i.chore === true).slice(0, 4),
  ...INTERACTIONS.filter((i) => i.chore !== true).slice(0, 4),
];

/**
 * The map: four levels of one world, and the journeys between them.
 *
 * World, City, District and Building are the same drawing asked four
 * different questions — `docs/contracts/MAP-READ-CONTRACT.md` is the seam,
 * and the places come off `packages/world`'s graph. This is not the camera:
 * it never moves the view in the 3D scene, and the camera never starts a
 * journey. Choosing a place here offers the ways to get to it, takes the
 * fare, spends the minutes and puts the raccoon down at the other end.
 */
export function MapScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const characterId = useProfile((s) => s.characterId);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const agents = useGameStore((s) => s.agents);
  const mates = useGameStore((s) => s.roommates);
  const live = agents.length > 0;

  const here = usePlace((s) => s.place);
  const levels = useMemo(() => worldGraphMapSource.levels(), []);
  const [level, setLevel] = useState<MapLevel>(() => levelFor(here, levels));
  const [parentId, setParentId] = useState<string | null>(
    () => parentForLevel(WORLD, levelFor(here, levels), here)?.id ?? null,
  );

  const destination = useTravel((s) => s.destination);
  const journey = useTravel((s) => s.journey);
  const arrival = useTravel((s) => s.arrival);
  const refusal = useTravel((s) => s.refusal);
  const choose = useTravel((s) => s.choose);
  const depart = useTravel((s) => s.depart);
  const clearDestination = useTravel((s) => s.clearDestination);
  const acknowledge = useTravel((s) => s.acknowledge);
  const choices = useChoices();
  const [notice, setNotice] = useState<string | null>(null);
  usePlayback();

  const view = useMemo(() => planViewAt(WORLD, level, parentId), [level, parentId]);
  const travelling = journey !== null && journey.phase === 'travelling';

  /*
   * Setting off and arriving both put a card at the top of the screen, and
   * the player is usually looking at the list further down when they do.
   * Carry them to it rather than leaving the news off screen.
   */
  const top = useRef<HTMLDivElement>(null);
  const plan = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const arrived = arrival !== null;
  useEffect(() => {
    if (!travelling && !arrived) return;
    top.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [travelling, arrived, reduced]);

  /*
   * Moving between views puts the new plan at the top of the screen. Without
   * it, opening a building from halfway down the list leaves the player
   * looking at the middle of a plan they have not seen yet.
   */
  const jumpToPlan = useCallback(() => {
    plan.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);

  /** Changing level keeps the player's own address, not the first city. */
  const pickLevel = useCallback(
    (next: MapLevel) => {
      setNotice(null);
      setLevel(next);
      setParentId(parentForLevel(WORLD, next, here)?.id ?? null);
      jumpToPlan();
    },
    [here, jumpToPlan],
  );

  /** Opening a place: the view moves inside it, at whatever level it is. */
  const lookInside = useCallback(
    (place: MapPlace) => {
      const node = nodeOf(place.id);
      if (node === null || node.children.length === 0) return;
      const inside = planViewAt(WORLD, insideLevel(node.kind), place.id);
      if (inside === null) return;
      setLevel(inside.level);
      setParentId(place.id);
      jumpToPlan();
    },
    [jumpToPlan],
  );

  const outOne = useCallback(() => {
    const parent = view?.parent?.parentId ?? null;
    if (parent === null) return;
    const node = nodeOf(parent);
    if (node === null) return;
    const up = planViewAt(WORLD, insideLevel(node.kind), parent);
    if (up === null) return;
    setLevel(up.level);
    setParentId(parent);
    jumpToPlan();
  }, [view, jumpToPlan]);

  const everybody = useMemo(
    () => flatPins(characterId, agents, mates),
    [characterId, agents, mates],
  );
  /* The roommates' positions are the flat's own metres, so they are only
     drawable on the flat's own plan. */
  const pins = useMemo(
    () =>
      view?.parent?.id === HOME_UNIT
        ? everybody.flatMap((pin) =>
            pin.at === null ? [] : [{ id: pin.id, x: pin.at.x, z: pin.at.z }],
          )
        : [],
    [view, everybody],
  );
  /*
   * The head-count, from what the game can actually see: the player, and the
   * flatmates the simulation is moving around the flat. While the flat is
   * not running their rooms are unknown but their address is not — they live
   * here — so they count towards the flat rather than towards a room nobody
   * could check. `docs/FEEL.md` section 10: the number is real or it is not
   * drawn.
   */
  const counts = useMemo(() => {
    const whereabouts = [here];
    for (const pin of everybody) {
      whereabouts.push(pin.place === null ? HOME_UNIT : `${HOME_UNIT}/${pin.place.id}`);
    }
    return countsByPlace(whereabouts);
  }, [here, everybody]);

  /*
   * What the cheapest way there costs, worked out once for the whole view.
   * A place states its price before the player commits to it, which is the
   * one mechanic worth taking from the live maps in `docs/refs/city`.
   */
  const ways = useMemo(() => {
    const out = new Map<string, ReturnType<typeof cheapestWay>>();
    for (const place of view?.places ?? []) {
      if (!place.reachable || place.id === here || !reachable(place.id)) continue;
      out.set(place.id, cheapestWay(here, place.id, coinsMinor));
    }
    return out;
  }, [view, here, coinsMinor]);

  /*
   * A building's floors stand on the same ground, so seen from above they
   * are one rectangle with three names fighting over it — which is the empty
   * box the map used to draw. A stack is drawn as a stack instead.
   */
  const stacked = isStack(view?.places ?? []);

  /*
   * Reading the list as a city rather than as a list.
   *
   * Every place is filed under what it is for, the filter offers only the
   * kinds that are actually on this view, and the rows are drawn in that
   * order — so the shops sit together, the things to do sit together, and
   * a player looking for food is not reading past four landings to find it.
   */
  const [filter, setFilter] = useState<PlaceCategory | 'all'>('all');
  const categories = useMemo(() => {
    const present = new Set<PlaceCategory>();
    for (const place of view?.places ?? []) present.add(purposeDefOf(place.id).category);
    return PLACE_CATEGORY_ORDER.filter((category) => present.has(category));
  }, [view]);
  /* A filter that no longer has anything under it is not left switched on. */
  useEffect(() => {
    if (filter !== 'all' && !categories.includes(filter)) setFilter('all');
  }, [filter, categories]);
  const listed = useMemo(() => {
    const places = view?.places ?? [];
    const order = (place: MapPlace): number =>
      PLACE_CATEGORY_ORDER.indexOf(purposeDefOf(place.id).category);
    return places
      .map((place, index) => ({ place, number: index + 1 }))
      .filter((row) => filter === 'all' || purposeDefOf(row.place.id).category === filter)
      .sort((left, right) => order(left.place) - order(right.place));
  }, [view, filter]);

  /* What has already been found, so a reward is only ever promised once. */
  const found = useDiscoveries((s) => s.record);

  const pickPlace = useCallback(
    (place: MapPlace) => {
      setNotice(null);
      if (place.reachable && place.id !== here && !travelling) {
        choose(place.id);
        return;
      }
      if (place.hasInside) {
        lookInside(place);
        return;
      }
      // Nothing to open and nowhere to go: say what the place is, which is
      // the only honest answer and never "coming soon".
      setNotice(place.id === here ? t('map.here') : place.line);
    },
    [here, choose, lookInside, travelling],
  );

  const destinationNode = destination === null ? null : nodeOf(destination);
  const journeyName = journey === null ? '' : (nodeOf(journey.plan.to)?.name ?? '');
  /* Both ends, so the card reads as a journey rather than a wait. */
  const journeyFrom = journey === null ? '' : (nodeOf(journey.from)?.name ?? '');
  const canGoUp = view?.parent?.parentId !== null && view?.parent?.parentId !== undefined;

  return (
    <Screen
      fill
      wide
      split
      testId="map-screen"
      header={
        <SubHeader
          title={t('destinations.title')}
          onBack={() => {
            back();
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      {/* The news: where you are going, or where you have arrived. Empty
          most of the time, and then it takes no room at all. */}
      <div ref={top} className={styles.top}>
        {arrival === null ? null : (
          <ArrivalCard
            arrival={arrival}
            onWalkIn={() => {
              acknowledge();
              go('play');
            }}
            onStay={acknowledge}
          />
        )}
        {travelling && journey !== null ? (
          <JourneyCard journey={journey} placeName={journeyName} fromName={journeyFrom} />
        ) : null}
      </div>

      {/*
        The instruction, once, across the top — and only where it is true.
        Inside the flat there is no fare to see, and mid-journey the screen
        refuses to open a place at all, so in both cases it says nothing
        rather than asking for something that will not happen.
      */}
      {travelling || view?.parent?.id === HOME_UNIT ? null : (
        <p className={styles.lead}>{t('map.lead')}</p>
      )}

      <div ref={plan} className={styles.planTop}>
        <Panel
          title={view?.parent?.name ?? t('map.plan.heading')}
          testId={`area-${level}`}
          action={
            canGoUp ? (
              <IconButton
                icon={<ArrowUp size={18} strokeWidth={2.6} />}
                label={t('map.up')}
                onClick={outOne}
                testId="map-up"
              />
            ) : undefined
          }
        >
          {levels.length > 1 ? (
            <div className={styles.levels}>
              <SegmentedControl
                label={t('map.level.label')}
                options={levels.map((one) => ({ id: one, label: MAP_LEVEL_LABEL[one] }))}
                value={level}
                onChange={pickLevel}
                block
                testId="map-levels"
              />
            </div>
          ) : null}
          {view === null ? (
            <p className={styles.note}>{t('map.none')}</p>
          ) : (
            <>
              <p className={styles.note}>
                {stacked ? t('map.stack.note') : (view.parent?.line ?? t('map.plan.note'))}
              </p>
              {stacked ? (
                <PlaceStack
                  places={view.places}
                  hereId={here}
                  pickedId={destination}
                  counts={counts}
                  onPick={pickPlace}
                />
              ) : (
                <MapPlan
                  view={view}
                  hereId={here}
                  pickedId={destination}
                  pins={pins}
                  counts={counts}
                  onPick={pickPlace}
                />
              )}
              {notice === null ? null : (
                <p className={styles.notice} role="status" data-testid="map-notice">
                  {notice}
                </p>
              )}
              {/* The roommates only move inside the flat, so the line about
                them only belongs on the flat's own plan. */}
              {view.parent?.id === HOME_UNIT ? (
                <p className={styles.note} data-testid="map-live">
                  {live ? t('map.live.on') : t('map.live.off')}
                </p>
              ) : null}
            </>
          )}
        </Panel>
      </div>

      {view === null ? null : (
        <Panel title={t('map.open.heading')} testId="map-places">
          {categories.length > 1 ? (
            <div className={styles.filter}>
              <SegmentedControl
                label={t('map.filter.label')}
                options={[
                  { id: 'all', label: t('map.filter.all') },
                  ...categories.map((category) => ({
                    id: category,
                    label: PLACE_CATEGORY_LABEL[category],
                  })),
                ]}
                value={filter}
                onChange={setFilter}
                block
                testId="map-filter"
              />
            </div>
          ) : null}
          <ol className={styles.legend}>
            {listed.map(({ place, number }) => {
              const standing = everybody.filter((pin) => pin.place?.id === place.id);
              const yours = place.id === here;
              const canGo = place.reachable && !yours && reachable(place.id);
              const way = ways.get(place.id) ?? null;
              const purpose = purposeDefOf(place.id);
              /*
               * What finding it pays, promised only where it is still
               * true: a place already paid for says so instead, and a
               * place worth nothing says nothing at all.
               */
              const reward = discoveryRewardOf(place.id);
              const paid = wasRewarded(found, place.id);
              return (
                <li
                  key={place.id}
                  className={cx(styles.legendRow, yours && styles.legendYou)}
                  data-testid={`place-${place.id}`}
                >
                  <PlaceMark
                    placeId={place.id}
                    number={formatNumber(number)}
                    testId={`mark-${place.id}`}
                  />
                  <span className={styles.legendText}>
                    <span className={styles.legendName}>
                      {place.name}
                      {/* An area is a part of the map rather than a place
                          with a purpose, and its own line already says so:
                          a chip reading "Area" on every block would be the
                          filler §6 bans, nine rows deep. */}
                      {purpose.category === 'area' ? null : (
                        <span className={styles.purpose} data-testid={`purpose-${place.id}`}>
                          {purpose.label}
                        </span>
                      )}
                    </span>
                    <span className={styles.note}>{place.line}</span>
                    {/* What the place is for, before a fare is paid for it. */}
                    {purpose.category === 'area' ? null : (
                      <span className={styles.doingFor} data-testid={`for-${place.id}`}>
                        {purpose.doing}
                      </span>
                    )}
                    {reward <= 0 ? null : paid ? (
                      <span className={styles.seen} data-testid={`seen-${place.id}`}>
                        {t('map.discovery.seen')}
                      </span>
                    ) : (
                      <span className={styles.newHere} data-testid={`new-${place.id}`}>
                        {t('map.discovery.pays', { coins: formatCoinsFull(reward) })}
                      </span>
                    )}
                    {standing.length > 0 ? (
                      <span className={styles.legendWho}>
                        {formatList(standing.map((pin) => pin.name))}
                      </span>
                    ) : null}
                    {/* What getting there costs, said before the player
                        commits to it rather than after. */}
                    {canGo ? (
                      <span className={styles.way} data-testid={`way-${place.id}`}>
                        {way === null
                          ? t('map.way.none')
                          : way.option.coins === 0
                            ? t('map.way.free', {
                                mode: way.option.mode.label,
                                minutes: minutesLabel(way.option.minutes),
                              })
                            : t('map.way.fare', {
                                mode: way.option.mode.label,
                                minutes: minutesLabel(way.option.minutes),
                                coins: formatCoins(way.option.coins),
                              })}
                      </span>
                    ) : null}
                  </span>
                  <span className={styles.legendMarks}>
                    <HeadCount count={counts.get(place.id) ?? 0} testId={`heads-${place.id}`} />
                    {yours ? (
                      <Badge tone="gold" label={t('map.here')}>
                        {t('map.here')}
                      </Badge>
                    ) : null}
                    {place.reachable ? null : (
                      <span className={styles.shut} data-testid={`shut-${place.id}`}>
                        {place.kind === 'city' || place.kind === 'district'
                          ? t('map.listed')
                          : t('map.shut')}
                      </span>
                    )}
                  </span>
                  <span className={styles.legendActions}>
                    {place.hasInside ? (
                      <Button
                        size="s"
                        variant="ghost"
                        onClick={() => {
                          lookInside(place);
                        }}
                        testId={`inside-${place.id}`}
                      >
                        {t('map.inside')}
                      </Button>
                    ) : null}
                    {canGo ? (
                      <Button
                        size="s"
                        onClick={() => {
                          choose(place.id);
                        }}
                        disabled={travelling || way === null}
                        testId={`go-${place.id}`}
                      >
                        {way === null || way.option.coins === 0
                          ? t('map.go.free')
                          : t('map.go.fare', { coins: formatCoins(way.option.coins) })}
                      </Button>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
          {listed.length === 0 ? (
            <p className={styles.note} data-testid="map-filter-none">
              {t('map.none.here')}
            </p>
          ) : null}
        </Panel>
      )}

      <Panel title={t('map.where.heading')}>
        <ul className={styles.who}>
          {everybody.map((pin) => (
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

      {view?.parent?.id === HOME_UNIT ? (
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
      ) : null}

      <TravelSheet
        open={destination !== null && !travelling && arrival === null}
        placeName={destinationNode?.name ?? ''}
        line={destinationNode?.line ?? ''}
        brief={
          destination === null || purposeDefOf(destination).category === 'area'
            ? null
            : {
                label: purposeDefOf(destination).label,
                doing: purposeDefOf(destination).doing,
                paysMinor: wasRewarded(found, destination) ? 0 : discoveryRewardOf(destination),
              }
        }
        choices={choices}
        refusal={refusal}
        onDepart={depart}
        onClose={clearDestination}
      />
    </Screen>
  );
}

/** Which level a place's own inside belongs to. */
function insideLevel(kind: string): MapLevel {
  if (kind === 'country') return 'world';
  if (kind === 'city') return 'city';
  if (kind === 'district' || kind === 'block') return 'district';
  return 'building';
}

/** The level that shows where the player actually is, when there is one. */
function levelFor(place: string, levels: readonly MapLevel[]): MapLevel {
  const node = nodeOf(place);
  const wanted = node === null ? 'building' : insideLevel(parentKindOf(node.parent));
  return levels.includes(wanted) ? wanted : (levels[0] ?? 'building');
}

function parentKindOf(parent: string | null): string {
  return parent === null ? 'country' : (nodeOf(parent)?.kind ?? 'building');
}

/**
 * Spends real seconds of a journey's playback.
 *
 * One frame loop, only while a journey is in flight, and it stops dead when
 * the tab is hidden: `requestAnimationFrame` does not run in a hidden tab,
 * so a journey waits where it is rather than finishing in the background.
 */
function usePlayback(): void {
  const travelling = useTravel((s) => s.journey?.phase === 'travelling');
  const tick = useTravel((s) => s.tick);
  /*
   * Leaving the map does not cancel a journey — the fare is already gone and
   * the raccoon is already on its way — so the journey is settled on the way
   * out and the arrival is waiting when the map is opened again.
   */
  useEffect(
    () => () => {
      useTravel.getState().settle();
    },
    [],
  );
  useEffect(() => {
    if (!travelling) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      tick(Math.min(0.25, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [travelling, tick]);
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

/**
 * The flat's raccoons, with wherever each of them honestly is: their spot on
 * the plan while the simulation is running, their own bed when it is not.
 */
function flatPins(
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
      place: agent === undefined || area === undefined ? null : placeAt(area, agent.x, agent.z),
      doing: seen?.doing ?? '',
      at: agent === undefined ? null : { x: agent.x, z: agent.z },
      bed: placeOfObject(mate.bedObjectId),
    });
  }
  return pins;
}
