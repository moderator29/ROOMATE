/**
 * The thrown arc and the ring it lands in (STORY-MODE.md §2).
 *
 * "A thin white arc springs from the raccoon to the target and lands in a
 * white ellipse on the ground. Not a line painted on the floor: a thrown
 * arc, so it reads over clutter and at any camera angle." It lives in the
 * world rather than the HUD, so nothing new lands in the middle of a
 * 390-pixel-tall screen.
 *
 * Drawn only while a journey's landing is on this street, which is exactly
 * when the director has somewhere to look. Points are rewritten every frame
 * from the mover's ref, so the arc follows the walk without a render.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { QuadraticBezierLine, type QuadraticBezierLineRef } from '@react-three/drei';
import { DoubleSide, type Mesh } from 'three';
import { STORY_ARC } from '@roomate/content';
import { useProfile } from '../../state/profile.ts';
import { arcPoints } from './arc.ts';
import { useStoryDirector, type StoryPoint } from './director.ts';

/**
 * The arc's colour: the interface cream (`--c-cream` in tokens.css), the
 * colour of readable content, never a brand accent. A material cannot read a
 * CSS variable, so the value is repeated here and nowhere else.
 */
const ARC_COLOUR = '#fff6e4';

interface StoryArcProps {
  readonly from: { readonly current: StoryPoint };
}

export function StoryArc({ from }: StoryArcProps): React.JSX.Element | null {
  const shot = useStoryDirector((s) => s.shot);
  const toward = useStoryDirector((s) => s.toward);
  if (shot !== 'walk' || toward === null) return null;
  return <Arc from={from} to={toward} />;
}

function Arc({
  from,
  to,
}: {
  readonly from: { readonly current: StoryPoint };
  readonly to: StoryPoint;
}): React.JSX.Element {
  const line = useRef<QuadraticBezierLineRef>(null);
  const ring = useRef<Mesh>(null);
  const reducedMotion = useProfile((s) => s.settings.reducedMotion);
  const first = arcPoints(from.current, to);

  useFrame(({ clock }) => {
    const [start, end, mid] = arcPoints(from.current, to);
    line.current?.setPoints(start, end, mid);
    if (ring.current !== null && !reducedMotion) {
      const beat = (clock.elapsedTime / STORY_ARC.pulseSeconds) * Math.PI * 2;
      const scale = 1 + Math.sin(beat) * 0.08;
      ring.current.scale.set(scale, scale, 1);
    }
  });

  return (
    <group name="story-arc">
      <QuadraticBezierLine
        ref={line}
        start={first[0]}
        end={first[1]}
        mid={first[2]}
        color={ARC_COLOUR}
        lineWidth={STORY_ARC.lineWidthPx}
        transparent
        opacity={STORY_ARC.opacity}
        depthWrite={false}
      />
      <mesh
        ref={ring}
        position={[to.x, STORY_ARC.liftM, to.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
      >
        <ringGeometry args={[STORY_ARC.ringInnerM, STORY_ARC.ringOuterM, 48]} />
        <meshBasicMaterial
          color={ARC_COLOUR}
          transparent
          opacity={STORY_ARC.opacity}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
