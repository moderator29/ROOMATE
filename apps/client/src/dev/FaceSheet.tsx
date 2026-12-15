/**
 * Dev only: one raccoon in every expression, heads in a grid
 * (`?faces=<character>`), or the whole cast in one expression
 * (`?faces=all&expression=<name>`). The contact sheets in
 * `docs/screens/style-frames/` are photographs of this page.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EXPRESSIONS, FACE_RIGS, type CharacterId, type Expression } from '@roomate/content';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';

interface Cell {
  readonly characterId: CharacterId;
  readonly expression: Expression;
  readonly label: string;
}

const SPACING = 0.66;
const ROW_GAP = 0.62;

function Head({
  cell,
  x,
  y,
}: {
  readonly cell: Cell;
  readonly x: number;
  readonly y: number;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x,
    z: 0,
    facing: 0,
    speed: 0,
    action: null,
    expression: cell.expression,
  });
  return (
    <group position={[0, y, 0]}>
      <CharacterRig characterId={cell.characterId} motion={motion} />
    </group>
  );
}

function Framing({ cols, rows }: { readonly cols: number; readonly rows: number }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const headY = CHARACTER_HEIGHT_M * 0.8;
    const wide = cols * SPACING;
    const tall = rows * ROW_GAP;
    const aspect = size.width / Math.max(1, size.height);
    const fov = (24 * Math.PI) / 180;
    const fit = Math.max(tall, wide / aspect) * 0.5;
    const distance = fit / Math.tan(fov / 2) + 0.3;
    const midY = headY - ((rows - 1) * ROW_GAP) / 2;
    camera.position.set(0, midY + 0.05, distance);
    camera.lookAt(0, midY, 0);
  }, [camera, size, cols, rows]);
  useFrame(() => undefined);
  return null;
}

export function FaceSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const who = query.get('faces') ?? 'boss';
  const asked = query.get('expression');
  const cells = useMemo<Cell[]>(() => {
    if (who === 'all') {
      const expression = EXPRESSIONS.find((e) => e === asked) ?? 'neutral';
      return (Object.keys(FACE_RIGS) as CharacterId[]).map((id) => ({
        characterId: id,
        expression,
        label: id,
      }));
    }
    const id = (Object.keys(FACE_RIGS) as CharacterId[]).find((c) => c === who) ?? 'boss';
    const only = query.get('only');
    const list =
      only === null ? EXPRESSIONS : EXPRESSIONS.filter((e) => only.split(',').includes(e));
    return list.map((expression) => ({ characterId: id, expression, label: expression }));
  }, [who, asked, query]);
  const cols = Number(query.get('cols') ?? '') || Math.min(cells.length, 6);
  const rows = Math.ceil(cells.length / cols);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas camera={{ fov: 24, near: 0.1, far: 80 }} dpr={[1, 2]}>
        <color attach="background" args={['#efe6da']} />
        <StudioLights />
        <Framing cols={cols} rows={rows} />
        <Suspense fallback={null}>
          {cells.map((cell, i) => (
            <Head
              key={`${cell.characterId}-${cell.expression}-${String(i)}`}
              cell={cell}
              x={((i % cols) - (cols - 1) / 2) * SPACING}
              y={-Math.floor(i / cols) * ROW_GAP}
            />
          ))}
        </Suspense>
      </Canvas>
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
    </div>
  );
}
