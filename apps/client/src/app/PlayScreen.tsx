/**
 * The playable screen: the flat, your raccoon, and the controls.
 *
 * The camera follows the predicted position rather than the server's, so the
 * view never lags the thumb. Networking lands on top of this: the same
 * `onMove` that drives the camera is what sends the intent.
 */

import { useCallback, useMemo, useRef } from 'react';
import { FLAT_3B, type CharacterId } from '@roomate/content';

/** How far up the raccoon the camera aims, in metres. */
const CAMERA_AIM_HEIGHT = 0.6;
import { buildObstacles, type MoverState } from '@roomate/sim';
import { HouseScene } from '../scene/HouseScene.tsx';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import { Joystick } from '../input/Joystick.tsx';
import { useInput } from '../input/useInput.ts';

export interface PlayScreenProps {
  readonly characterId: CharacterId;
}

export function PlayScreen({ characterId }: PlayScreenProps): React.JSX.Element {
  const input = useInput();
  const obstacles = useMemo(() => buildObstacles(FLAT_3B), []);

  const spawn = FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 };
  const start: MoverState = { x: spawn.x, z: spawn.z, facing: 0, speed: 0 };

  // The camera reads this every frame; it must not go through React state.
  // Aim at the raccoon's chest, not its feet: looking at the floor leaves a
  // third of a phone screen as empty backdrop above the room.
  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  const onMove = useCallback((state: MoverState): void => {
    focus.current[0] = state.x;
    focus.current[2] = state.z;
  }, []);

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
      </HouseScene>
      <Joystick onChange={input.setStick} />
    </div>
  );
}
