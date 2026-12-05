/**
 * Everybody else in the flat.
 *
 * Each remote raccoon is drawn a fixed delay behind the newest snapshot and
 * interpolated between the two either side of that moment, so ten updates a
 * second read as smooth movement. A raccoon that joins appears where the
 * server put it; one that leaves is removed on the next frame.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { NET } from '@roomate/shared';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { useNet, type RemoteRaccoon } from './NetProvider.tsx';
import { Nameplate } from './Nameplate.tsx';
import { getCharacter } from '@roomate/content';

function RemoteRaccoonView({ raccoon }: { readonly raccoon: RemoteRaccoon }): React.JSX.Element {
  const latest = raccoon.buffer.latest();
  const motion = useRef<Motion>({
    x: latest?.x ?? 0,
    z: latest?.z ?? 0,
    facing: latest?.facing ?? 0,
    speed: 0,
  });

  useFrame(() => {
    const sample = raccoon.buffer.sampleAt(performance.now() - NET.interpolationDelayMs);
    if (!sample) return;
    motion.current.x = sample.x;
    motion.current.z = sample.z;
    motion.current.facing = sample.facing;
    motion.current.speed = sample.speed;
  });

  return (
    <>
      <CharacterRig characterId={raccoon.characterId} motion={motion} />
      <Nameplate
        motion={motion}
        name={raccoon.name}
        role={getCharacter(raccoon.characterId).name}
      />
    </>
  );
}

export function RemoteRaccoons(): React.JSX.Element {
  const net = useNet();
  const [ids, setIds] = useState<readonly string[]>([]);

  // The set of players changes rarely; polling it a few times a second keeps
  // every position change out of React.
  useEffect(() => {
    const tick = (): void => {
      const current = [...net.remotes.current.keys()].sort();
      setIds((previous) =>
        previous.length === current.length && previous.every((id, i) => id === current[i])
          ? previous
          : current,
      );
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [net]);

  return (
    <>
      {ids.map((id) => {
        const raccoon = net.remotes.current.get(id);
        return raccoon ? <RemoteRaccoonView key={id} raccoon={raccoon} /> : null;
      })}
    </>
  );
}
