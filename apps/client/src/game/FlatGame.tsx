/**
 * Flat 3B, playable: the room, your raccoon, the stick, and the HUD over it.
 *
 * This is the composition root for the in-flat screen. The shell routes to
 * it; everything it needs is wired here, so the HUD never reaches into the
 * scene and the scene never reaches into the HUD.
 */

import { useCallback, useMemo, useRef } from 'react';
import { FLAT_3B, type CharacterId } from '@roomate/content';
import { buildObstacles, type MoverState } from '@roomate/sim';
import { HouseScene } from '../scene/HouseScene.tsx';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import { Roommates } from '../scene/Roommates.tsx';
import { Joystick } from '../input/Joystick.tsx';
import { useInput } from '../input/useInput.ts';
import { Hud } from '../hud/Hud.tsx';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { FocusRing } from './FocusRing.tsx';
import { PropAnimator } from './PropAnimator.tsx';
import { TagProjector } from './TagProjector.tsx';
import { WorldTagLayer } from './WorldTagLayer.tsx';
import { GameApiProvider } from './GameApiContext.tsx';
import { useGame } from './useGame.ts';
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

  // The camera and the world tags read this every frame; it must not go
  // through React state.
  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  const onMove = useCallback(
    (state: MoverState): void => {
      focus.current[0] = state.x;
      focus.current[2] = state.z;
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
          input={input}
          onMove={onMove}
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
      </HouseScene>
      <WorldTagLayer game={game} focusRef={focus} />
      <Joystick onChange={input.setStick} side={stickSide} />
      <Hud game={game} {...(onSettings === undefined ? {} : { onSettings })} />
      <GameApiProvider value={game}>{children}</GameApiProvider>
    </div>
  );
}
