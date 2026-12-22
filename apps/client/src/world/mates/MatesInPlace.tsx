/** The flatmate the timetable has in this shop, in it: for a place with a room of its own. */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { interiorAt, type CharacterId } from '@roomate/content';
import { buildObstacles, rotaMinute } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { followStep } from '../../scene/drawnFollow.ts';
import { outingWorld, whereIsMate } from '../../state/outings.ts';
import { visitPlan, visitPose, type VisitPlan } from './visit.ts';

function poseNow(who: CharacterId, plan: VisitPlan) {
  const minute = rotaMinute(useGameStore.getState().clock);
  const where = whereIsMate(who, minute);
  if (where.at !== 'place') return null;
  return visitPose(plan, minute - where.outing.arrives, where.outing.departs - minute);
}

function Visiting({
  who,
  plan,
}: {
  readonly who: CharacterId;
  readonly plan: VisitPlan;
}): React.JSX.Element {
  const start = useMemo(() => poseNow(who, plan), [who, plan]);
  const motion = useRef<Motion>({
    x: start?.x ?? 0,
    z: start?.z ?? 0,
    facing: start?.facing ?? 0,
    speed: 0,
    action: null,
  });
  useFrame((_, delta) => {
    const at = poseNow(who, plan);
    if (at === null) return;
    const here = motion.current;
    const drawn = followStep(here, at, delta);
    here.x = drawn.x;
    here.z = drawn.z;
    here.facing = drawn.facing;
    here.speed = drawn.speed;
    here.action = at.busy && drawn.speed < 0.1 ? 'stand-use' : null;
  });
  return <CharacterRig characterId={who} motion={motion} makesWay />;
}

export function MatesInPlace({ place }: { readonly place: string }): React.JSX.Element | null {
  const plan = useMemo(() => {
    const room = interiorAt(place);
    return room === null ? null : visitPlan(room, buildObstacles(room));
  }, [place]);
  const inside = useGameStore((state) => {
    const minute = rotaMinute(state.clock);
    return outingWorld()
      .cast.filter((who) => {
        const where = whereIsMate(who, minute);
        return where.at === 'place' && where.outing.place === place;
      })
      .join(' ');
  });
  if (plan === null || inside === '') return null;
  return (
    <>
      {inside.split(' ').map((who) => (
        <Visiting key={who} who={who as CharacterId} plan={plan} />
      ))}
    </>
  );
}
