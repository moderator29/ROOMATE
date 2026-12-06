/**
 * Flat 3B, playable: the room, your raccoon, the stick, and the HUD over it.
 *
 * This is the composition root for the in-flat screen. The shell routes to
 * it; everything it needs is wired here, so the HUD never reaches into the
 * scene and the scene never reaches into the HUD.
 */

import { useCallback, useMemo, useRef } from 'react';
import { APPROACH, FLAT_3B, type CharacterId } from '@roomate/content';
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
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { ActionFeedback } from './ActionFeedback.tsx';
import { FocusRing } from './FocusRing.tsx';
import { PropAnimator } from './PropAnimator.tsx';
import { TagProjector } from './TagProjector.tsx';
import { WorldTagLayer } from './WorldTagLayer.tsx';
import { GameApiProvider } from './GameApiContext.tsx';
import { useGame } from './useGame.ts';
import { useGameStore } from './store.ts';
import { useProfile } from '../state/profile.ts';

/** How far up the raccoon the camera aims, in metres. */
const CAMERA_AIM_HEIGHT = 0.6;

export interface FlatGameProps {
  readonly characterId: CharacterId;
  /** Anything stable. The same seed lives the same week of events. */
  readonly seed?: string;
  readonly onSettings?: () => void;
  /**
   * The screen's own overlays: the pause button, the sheet, the recap. They
   * sit inside the flat's box and inside its provider, so a menu can send an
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
  const obstacles = useMemo(() => buildObstacles(FLAT_3B), []);

  const spawn = useMemo(() => FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 }, []);
  const start: MoverState = { x: spawn.x, z: spawn.z, facing: 0, speed: 0 };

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
   * controls.
   */
  const driver = useMemo<InputSource>(
    () => ({
      read: () => {
        const own = input.read();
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
    [input, game],
  );

  // The camera and the world tags read this every frame; it must not go
  // through React state.
  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  /*
   * Where the raccoon is and how fast, for everything that listens rather
   * than draws: the footsteps and the room tone. `LocalPlayer` keeps a ref
   * like this for its own rig, and the net harness keeps one here, so the
   * flat was the only screen with nowhere for the ear to read from — which
   * is why it had no footsteps and no room tone at all.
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

  return (
    <div style={{ position: 'relative', height: '100%' }} data-testid="play-screen">
      <HouseScene focusRef={focus}>
        <LocalPlayer
          characterId={characterId}
          start={start}
          obstacles={obstacles}
          input={driver}
          onMove={onMove}
          action={playerAction}
        />
        <Roommates />
        <TagProjector />
        <PropAnimator />
        <FocusRing />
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
      <ActionFeedback />
      <WorldTagLayer game={game} focusRef={focus} />
      <Joystick onChange={input.setStick} side={stickSide} />
      <Hud game={game} {...(onSettings === undefined ? {} : { onSettings })} />
      <GameApiProvider value={game}>{children}</GameApiProvider>
    </div>
  );
}
