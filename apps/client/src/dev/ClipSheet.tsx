/**
 * Dev only: raccoons playing authored clips side by side, full body.
 *
 * `?clips=<character>[&only=a,b][&cols=n]` puts one raccoon in a row of
 * clips; `?clips=all&clip=<name>` puts the cast in one clip. With `&step`
 * the clock is the page's, not the wall's: `window.roomateStep(seconds)`
 * advances every raccoon by that much in thirtieths of a second, so a
 * screenshot or a capture is the same frame every time.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AUTHORED_CLIPS, FACE_RIGS, type AuthoredClip, type CharacterId } from '@roomate/content';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';

interface Cell {
  readonly characterId: CharacterId;
  readonly clip: AuthoredClip;
  readonly label: string;
}

const SPACING = 1.05;
const ROW_GAP = 1.5;
const STEP = 1 / 30;

declare global {
  interface Window {
    roomateStep?: (seconds: number) => void;
  }
}

function Body({
  cell,
  x,
  z,
}: {
  readonly cell: Cell;
  readonly x: number;
  readonly z: number;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x, z, facing: 0, speed: 0, action: null, clip: cell.clip });
  return <CharacterRig characterId={cell.characterId} motion={motion} />;
}

function Framing({
  cols,
  rows,
  turn,
}: {
  readonly cols: number;
  readonly rows: number;
  readonly turn: number;
}): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const wide = cols * SPACING;
    const tall = rows * ROW_GAP;
    const aspect = size.width / Math.max(1, size.height);
    const fov = (26 * Math.PI) / 180;
    const fit = Math.max(tall, wide / aspect) * 0.55;
    const distance = fit / Math.tan(fov / 2) + 0.6;
    const midY = CHARACTER_HEIGHT_M * 0.5;
    const midZ = ((rows - 1) * ROW_GAP) / 2;
    camera.position.set(
      Math.sin(turn) * distance,
      midY + distance * 0.18,
      midZ + Math.cos(turn) * distance,
    );
    camera.lookAt(0, midY, midZ);
  }, [camera, size, cols, rows, turn]);
  return null;
}

/** Hands the page's clock to `window.roomateStep`. */
function Stepper(): null {
  const advance = useThree((state) => state.advance);
  useEffect(() => {
    let now = 0;
    window.roomateStep = (seconds: number): void => {
      const frames = Math.max(1, Math.round(seconds / STEP));
      for (let i = 0; i < frames; i += 1) {
        now += STEP;
        advance(now, true);
      }
    };
    advance(0, true);
    return () => {
      delete window.roomateStep;
    };
  }, [advance]);
  return null;
}

export function ClipSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const who = query.get('clips') ?? 'billpayer';
  const stepped = query.has('step');
  const turn = (Number(query.get('turn') ?? '0') * Math.PI) / 180;
  const cells = useMemo<Cell[]>(() => {
    const ids = Object.keys(FACE_RIGS) as CharacterId[];
    if (who === 'all') {
      const clip = AUTHORED_CLIPS.find((c) => c === query.get('clip')) ?? 'talk';
      return ids.map((id) => ({ characterId: id, clip, label: id }));
    }
    const id = ids.find((c) => c === who) ?? 'billpayer';
    const only = query.get('only');
    const list =
      only === null ? AUTHORED_CLIPS : AUTHORED_CLIPS.filter((c) => only.split(',').includes(c));
    return list.map((clip) => ({ characterId: id, clip, label: clip }));
  }, [who, query]);
  const cols = Number(query.get('cols') ?? '') || Math.min(cells.length, 6);
  const rows = Math.ceil(cells.length / cols);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas
        camera={{ fov: 26, near: 0.1, far: 80 }}
        dpr={[1, 2]}
        shadows
        frameloop={stepped ? 'never' : 'always'}
      >
        <color attach="background" args={['#efe6da']} />
        <StudioLights />
        <Framing cols={cols} rows={rows} turn={turn} />
        {stepped ? <Stepper /> : null}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#e4d6c4" roughness={0.9} />
        </mesh>
        <Suspense fallback={null}>
          {cells.map((cell, i) => (
            <Body
              key={`${cell.characterId}-${cell.clip}-${String(i)}`}
              cell={cell}
              x={((i % cols) - (cols - 1) / 2) * SPACING}
              z={Math.floor(i / cols) * ROW_GAP}
            />
          ))}
        </Suspense>
      </Canvas>
      {query.has('labels') ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: `repeat(${String(cols)}, 1fr)`,
            gridTemplateRows: `repeat(${String(rows)}, 1fr)`,
            pointerEvents: 'none',
            font: '600 13px system-ui',
            color: '#4a3a52',
          }}
        >
          {cells.map((cell, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: 4,
              }}
            >
              {cell.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
