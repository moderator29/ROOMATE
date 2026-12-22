/**
 * The flatmates, met on the street: the one who is out, on the pavement where
 * the timetable has him, with what he went for in his paws on the way home.
 *
 * Which of them is out is looked at twice a second; where he is, every frame.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { INTERIORS, carriedItem, type CharacterId } from '@roomate/content';
import { rotaMinute } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { followStep } from '../../scene/drawnFollow.ts';
import { outingWorld, whereIsMate } from '../../state/outings.ts';
import { onStreet } from './matePath.ts';

const LOOK_MS = 500;

const hasRoom = (place: string): boolean => place in INTERIORS;
const whereNow = (who: CharacterId) => whereIsMate(who, rotaMinute(useGameStore.getState().clock));

interface Out {
  readonly who: CharacterId;
  readonly carrying: string | null;
}

/** Whoever is out of doors now, as one string, so that nothing renders until that changes. */
function whoIsOut(): string {
  return outingWorld()
    .cast.flatMap((who) => {
      const where = whereNow(who);
      if (onStreet(where, hasRoom) === null || where.at === 'home') return [];
      const { brings } = where.outing;
      const item = where.at === 'way' && where.back && brings !== null ? carriedItem(brings) : null;
      return [`${who}:${item ?? ''}`];
    })
    .join(' ');
}

function Mate({ who, carrying }: Out): React.JSX.Element {
  const start = useMemo(() => onStreet(whereNow(who), hasRoom), [who]);
  const motion = useRef<Motion>({
    x: start?.x ?? 0,
    z: start?.z ?? 0,
    facing: start?.facing ?? 0,
    speed: 0,
    action: null,
  });
  useFrame((_, delta) => {
    const at = onStreet(whereNow(who), hasRoom);
    if (at === null) return;
    const here = motion.current;
    const drawn = followStep(here, at, delta);
    here.x = drawn.x;
    here.z = drawn.z;
    here.facing = drawn.facing;
    here.speed = drawn.speed;
  });
  const paws = useMemo(() => (carrying === null ? undefined : [carrying]), [carrying]);
  return <CharacterRig characterId={who} motion={motion} carrying={paws} makesWay />;
}

export function MatesOnStreet(): React.JSX.Element {
  const [out, setOut] = useState(whoIsOut);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setOut(whoIsOut());
    }, LOOK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const mates = useMemo(
    () =>
      out === ''
        ? []
        : out.split(' ').map((entry): Out => {
            const [who, item = ''] = entry.split(':');
            return { who: who as CharacterId, carrying: item === '' ? null : item };
          }),
    [out],
  );
  return (
    <>
      {mates.map(({ who, carrying }) => (
        <Mate key={who} who={who} carrying={carrying} />
      ))}
    </>
  );
}
