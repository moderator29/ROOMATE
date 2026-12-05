/**
 * Development-only model viewer.
 *
 * Shows one raccoon turning slowly, with a button per animation clip and a
 * fixed camera angle, so a Meshy result can be checked against its approved
 * T-pose image. It is never part of a production build.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF, ContactShadows } from '@react-three/drei';
import { type Group } from 'three';
import {
  applyNormalisation,
  measureNormalisation,
  CHARACTER_HEIGHT_M,
} from '../scene/normaliseCharacter.ts';
import { DEMO_CHARACTERS, type CharacterId } from '@roomate/content';

const CLIPS = ['idle', 'walk', 'run'] as const;
type Clip = (typeof CLIPS)[number];

type Angle = 'front' | 'side' | 'back';
const ANGLES: Record<Angle, number> = { front: 0, side: Math.PI / 2, back: Math.PI };

interface RaccoonProps {
  readonly url: string;
  readonly clip: Clip;
  readonly spin: boolean;
  readonly angle: Angle;
}

function Raccoon({ url, clip, spin, angle }: RaccoonProps): React.JSX.Element {
  const turntable = useRef<Group>(null);
  const fitted = useRef<Group>(null);
  const gltf = useGLTF(url);
  const { actions, names } = useAnimations(gltf.animations, turntable);

  useEffect(() => {
    const action = actions[clip];
    if (!action) {
      console.warn(`Clip "${clip}" is missing. The file has: ${names.join(', ')}`);
      return;
    }
    action.reset().fadeIn(0.15).play();
    return () => {
      action.fadeOut(0.15);
    };
  }, [actions, clip, names]);

  // Seat the model on the floor at the contract height. One pass once the
  // skeleton has been posed is enough; re-measuring every frame makes the
  // character twitch as a clip moves the hips.
  const seated = useRef(false);
  useFrame((_state, delta) => {
    if (fitted.current && !seated.current) {
      applyNormalisation(fitted.current, measureNormalisation(fitted.current, CHARACTER_HEIGHT_M));
      seated.current = true;
    }
    if (!turntable.current) return;
    turntable.current.rotation.y = spin
      ? turntable.current.rotation.y + delta * 0.5
      : ANGLES[angle];
  });

  useEffect(() => {
    seated.current = false;
  }, [url]);

  return (
    <group ref={turntable} dispose={null}>
      <group ref={fitted}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  );
}

export function ModelViewer(): React.JSX.Element {
  const [characterId, setCharacterId] = useState<CharacterId>(
    (new URLSearchParams(window.location.search).get('character') as CharacterId | null) ?? 'boss',
  );
  const [clip, setClip] = useState<Clip>('idle');
  const [spin, setSpin] = useState(true);
  const [angle, setAngle] = useState<Angle>('front');

  const character = useMemo(
    () => DEMO_CHARACTERS.find((c) => c.id === characterId) ?? DEMO_CHARACTERS[0],
    [characterId],
  );

  if (!character?.model) {
    return <p style={panelStyle}>No model file for this character yet.</p>;
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--c-wall-upper)',
      }}
    >
      <div style={{ flex: 1, minHeight: 0 }}>
        <Canvas
          shadows
          camera={{ position: [0, 0.72, 2.6], fov: 35 }}
          gl={{ antialias: true }}
          dpr={[1, 2]}
          onCreated={({ camera }) => camera.lookAt(0, CHARACTER_HEIGHT_M * 0.5, 0)}
        >
          <color attach="background" args={['#e8ead9']} />
          <hemisphereLight args={['#ffffff', '#b8b49a', 1.6]} />
          <directionalLight position={[3, 6, 4]} intensity={1.8} castShadow />
          <Suspense fallback={null}>
            <Raccoon url={character.model} clip={clip} spin={spin} angle={angle} />
            <ContactShadows position={[0, 0.001, 0]} opacity={0.4} scale={3} blur={2.4} far={2} />
          </Suspense>
        </Canvas>
      </div>

      <div style={barStyle} data-testid="viewer-controls">
        <div style={rowStyle}>
          {DEMO_CHARACTERS.map((c) => (
            <button
              key={c.id}
              onClick={() => setCharacterId(c.id)}
              style={buttonStyle(c.id === characterId)}
              data-testid={`character-${c.id}`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div style={rowStyle}>
          {CLIPS.map((c) => (
            <button
              key={c}
              onClick={() => setClip(c)}
              style={buttonStyle(c === clip)}
              data-testid={`clip-${c}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div style={rowStyle}>
          <button
            onClick={() => setSpin((s) => !s)}
            style={buttonStyle(spin)}
            data-testid="toggle-spin"
          >
            {spin ? 'Turning' : 'Still'}
          </button>
          {(Object.keys(ANGLES) as Angle[]).map((a) => (
            <button
              key={a}
              onClick={() => {
                setSpin(false);
                setAngle(a);
              }}
              style={buttonStyle(!spin && a === angle)}
              data-testid={`angle-${a}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  height: '100%',
  fontFamily: 'var(--font-text)',
};

const barStyle: React.CSSProperties = {
  flexShrink: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--s-2)',
  padding: 'var(--s-3)',
  paddingBottom: 'calc(var(--s-3) + env(safe-area-inset-bottom))',
  background: 'rgb(255 253 246 / 92%)',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--s-2)',
  justifyContent: 'center',
  flexWrap: 'wrap',
};

function buttonStyle(active: boolean): React.CSSProperties {
  return {
    padding: '0 var(--s-4)',
    borderRadius: 'var(--radius-pill)',
    background: active ? 'var(--c-brand)' : 'var(--c-panel)',
    border: '2px solid var(--c-panel-edge)',
    fontWeight: 700,
    fontSize: 'var(--t-small)',
    textTransform: 'capitalize',
  };
}
