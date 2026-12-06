/**
 * The game screen: wherever the player is standing, playable.
 *
 * It was the flat and only the flat. It is now the composition root for the
 * whole journey — Flat 3B, the landings of Number 14, and Market Row outside
 * the street door — because the simulation has to keep running across all of
 * them. `useGame` is mounted here and stays mounted: the clock, the needs,
 * the rent and the roommates carry on while the player is out of the flat,
 * which is what `docs/world/WORLD-DIRECTIVE.md` §8 means by one simulation
 * with more rooms rather than a city bolted on beside it.
 *
 * What changes with the place:
 * - the scene: an interior through `HouseScene`, or the district through
 *   `StreetScene`, both keyed off the place id;
 * - the flat's own systems — roommates, prop animation, the focus ring, the
 *   world tags and the HUD — which are only mounted in the flat, because
 *   that is the only place that has chores to do in it;
 * - the ways out, which come from the portal data for the place.
 *
 * The HUD never reaches into the scene and the scene never reaches into the
 * HUD; that still holds.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  APPROACH,
  FLAT_3B,
  HOME_UNIT,
  SEED_DISTRICT,
  interiorAt,
  type CharacterId,
  type PortalDef,
} from '@roomate/content';
import { buildObstacles, type MoverState } from '@roomate/sim';
import { HouseScene } from '../scene/HouseScene.tsx';
import type { Motion } from '../scene/CharacterRig.tsx';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import { Roommates } from '../scene/Roommates.tsx';
import { Joystick } from '../input/Joystick.tsx';
import { useInput, type InputSource } from '../input/useInput.ts';
import { Hud } from '../hud/Hud.tsx';
import { Footsteps } from '../audio/Footsteps.tsx';
import { RoomTone } from '../audio/RoomTone.tsx';
import { playSound } from '../audio/index.ts';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { StreetScene } from '../world/StreetScene.tsx';
import { streetDoorstep } from '../world/marketRow.ts';
import { PlaceTitle } from '../world/place/PlaceTitle.tsx';
import { PlaceTransition } from '../world/place/PlaceTransition.tsx';
import { PortalPrompt } from '../world/place/PortalPrompt.tsx';
import { usePlace } from '../world/place/placeStore.ts';
import { usePortals } from '../world/place/usePortals.ts';
import { landingFor } from '../world/place/arrive.ts';
import { ActionFeedback } from './ActionFeedback.tsx';
import { FocusRing } from './FocusRing.tsx';
import { PropAnimator } from './PropAnimator.tsx';
import { TagProjector } from './TagProjector.tsx';
import { WorldTagLayer } from './WorldTagLayer.tsx';
import { GameApiProvider } from './GameApiContext.tsx';
import { useGame } from './useGame.ts';
import { useGameStore } from './store.ts';
import { useProfile } from '../state/profile.ts';
import { outfitFrom, placedInFlat, useThings } from '../state/things.ts';

/** How far up the raccoon the camera aims, in metres. */
const CAMERA_AIM_HEIGHT = 0.6;

export interface FlatGameProps {
  readonly characterId: CharacterId;
  /** Anything stable. The same seed lives the same week of events. */
  readonly seed?: string;
  readonly onSettings?: () => void;
  /**
   * The screen's own overlays: the pause button, the sheet, the recap. They
   * sit inside the game's box and inside its provider, so a menu can send an
   * intent without the game being drilled through every one of them.
   */
  readonly children?: React.ReactNode;
}

export function FlatGame({
  characterId,
  seed,
  onSettings,
  children,
}: FlatGameProps): React.JSX.Element {
  const input = useInput();
  // Which thumb steers, from the player's own settings.
  const stickSide = useProfile((s) => s.settings.stickSide);

  const place = usePlace((s) => s.place);
  const landing = usePlace((s) => s.landing);
  const arrivals = usePlace((s) => s.arrivals);
  const crossing = usePlace((s) => s.crossing);
  const take = usePlace((s) => s.take);
  const clearRefusal = usePlace((s) => s.clearRefusal);

  const inFlat = place === HOME_UNIT;
  const outside = place === SEED_DISTRICT;
  const interior = interiorAt(place) ?? FLAT_3B;

  /*
   * What the player bought and put down, and what they have on.
   *
   * Both are derived from the one register of owned things, so a lamp that is
   * standing in the corner and a cap that is on the raccoon's head are the
   * same fact as the line in the bag — there is no second list for the scene
   * to fall out of step with. The placed things go through the flat's own
   * merged prop path, so a corner full of them costs no extra draw call.
   */
  const items = useThings((s) => s.items);
  const placements = useThings((s) => s.placements);
  const placed = useMemo(
    () => placedInFlat({ items, placements, nextId: 1 }),
    [items, placements],
  );
  const outfit = useMemo(() => outfitFrom({ items, placements, nextId: 1 }), [items, placements]);

  const obstacles = useMemo(() => buildObstacles(interior), [interior]);

  const spawn = useMemo(() => FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 }, []);
  /*
   * Where the raccoon stands in the place being drawn: the landing whoever
   * put them here worked out.
   *
   * Outside, that is still the generated building's own doorstep rather than
   * anything a place file declares — the crossing passes `streetDoorstep()`
   * in when it takes the street portal. It is no longer forced here, because
   * travelling from the map arrives at a different door on the same street,
   * and forcing it sent every street arrival to Number 14. (Lane J.)
   */
  const here = landing;
  const start: MoverState = { x: here.x, z: here.z, facing: here.facing, speed: 0 };

  const game = useGame({ spawn, playerId: characterId, ...(seed === undefined ? {} : { seed }) });

  /*
   * The stick, with the flat's own hand over it.
   *
   * An action is a whole beat now — approach, turn, do, finish — and the
   * first two of those are a walk the flat steers. It steers it by feeding
   * the same mover the joystick feeds, because that is the one thing on the
   * client that is allowed to predict movement: the flat decides where the
   * walk goes and when it has arrived, this only drives the legs.
   *
   * A real push on the stick always wins and drops the walk. Steering away
   * mid-approach is a player changing their mind, not a fight with the
   * controls. Outside the flat there is nothing steering, so the stick is the
   * stick, and a crossing freezes it: a raccoon cannot walk while it is in
   * a lift.
   */
  const driver = useMemo<InputSource>(
    () => ({
      read: () => {
        const own = input.read();
        if (!inFlat) return own;
        const auto = game.autoWalk();
        if (auto === null) return own;
        if (Math.hypot(own.x, own.z) >= APPROACH.cancelTilt) {
          game.cancelApproach();
          return own;
        }
        return auto;
      },
      setStick: input.setStick,
    }),
    [input, game, inFlat],
  );

  // The camera and the world tags read this every frame; it must not go
  // through React state.
  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  /*
   * Where the raccoon is and how fast, for everything that listens rather
   * than draws: the footsteps, the room tone, and the reach test that offers
   * the ways out.
   */
  const motion = useRef<Motion>({ ...start, action: null });
  /*
   * The clip the player's own rig holds while a chore runs. Subscribing to
   * the hint alone keeps this to one re-render when an action starts and one
   * when it ends, rather than one per progress tick.
   */
  const playerAction = useGameStore((s) => s.action?.anim ?? null);
  const onMove = useCallback(
    (state: MoverState): void => {
      focus.current[0] = state.x;
      focus.current[2] = state.z;
      motion.current.x = state.x;
      motion.current.z = state.z;
      motion.current.facing = state.facing;
      motion.current.speed = state.speed;
      game.onMove(state);
    },
    [game],
  );

  const portals = usePortals({ place, at: motion, enabled: crossing === null });

  /** Taking a portal: the sound, then the store, which mounts the far side. */
  const onTake = useCallback(
    (portal: PortalDef): void => {
      if (portal.to === null) {
        playSound('cancel');
        take(portal, performance.now());
        return;
      }
      playSound('confirm');
      take(
        portal,
        performance.now(),
        portal.to === SEED_DISTRICT ? streetDoorstep() : landingFor(portal),
      );
    },
    [take],
  );

  /** A refusal is read and then gone; it does not sit on screen. */
  useEffect(() => {
    if (portals.length > 0) return;
    clearRefusal();
  }, [portals, clearRefusal]);

  return (
    <div
      style={{ position: 'relative', height: '100%' }}
      data-testid="play-screen"
      /*
       * Which place is on screen, for the walk-through test to assert on. It
       * is an attribute rather than a line of text because a player must
       * never read debug output (CLAUDE.md §6): the place names itself in
       * the title above, in the game's own words.
       */
      data-place={place}
    >
      {outside ? (
        <StreetScene
          characterId={characterId}
          start={start}
          arrivals={arrivals}
          input={driver}
          focusRef={focus}
          motionRef={motion}
        />
      ) : (
        <HouseScene focusRef={focus} interior={interior} extras={placed}>
          <LocalPlayer
            characterId={characterId}
            start={start}
            arrivals={arrivals}
            obstacles={obstacles}
            input={driver}
            onMove={onMove}
            action={playerAction}
            worn={outfit}
          />
          {inFlat ? (
            <>
              <Roommates />
              <TagProjector />
              <PropAnimator />
              <FocusRing />
            </>
          ) : null}
          {/*
            The pixel-ratio ladder and the hidden-tab pause. It only ran inside
            the multiplayer harness before, so in the flat — which is the game
            — nothing stepped the quality down on a struggling phone, nothing
            stopped rendering when the tab went away, and the graphics choice in
            Settings moved nothing. The ratio was capped at 2 by the canvas's
            own static `dpr`, which is the one part of §3 that was holding.
          */}
          <AdaptiveQuality />
          {/*
            The ear. Both of these only ever ran in the multiplayer harness, so
            the flat — which is the game the founder tests — had silent floors
            and no change in the air between the kitchen and the bathroom.
          */}
          <Footsteps motion={motion} />
          <RoomTone motion={motion} />
        </HouseScene>
      )}
      {inFlat ? (
        <>
          <ActionFeedback />
          <WorldTagLayer game={game} focusRef={focus} />
        </>
      ) : (
        <PlaceTitle place={place} />
      )}
      <PortalPrompt portals={portals} raised={inFlat} onTake={onTake} />
      <Joystick onChange={input.setStick} side={stickSide} />
      {inFlat ? <Hud game={game} {...(onSettings === undefined ? {} : { onSettings })} /> : null}
      <GameApiProvider value={game}>{children}</GameApiProvider>
      <PlaceTransition />
    </div>
  );
}
