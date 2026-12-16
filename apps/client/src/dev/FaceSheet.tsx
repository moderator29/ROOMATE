/**
 * Dev only: one raccoon in every expression (`?faces=<character>`), or the
 * whole cast in one expression (`?faces=all&expression=<name>`). Each cell
 * is its own head shot: the raccoons stand well apart and the canvas is
 * drawn once per cell, scissored, with a camera on that raccoon's head, so
 * no head overlaps another whatever the build. `&far` pulls every camera
 * back to the film's distance. With `&step` the clock is `window.roomateStep`
 * (`Stepper.tsx`), so every face has settled when the sheet is shot. `&peer=<seconds>`
 * adds a last cell that lands a punchline at that time: a raccoon in shades
 * peers over them for half a second. `&talk` has every raccoon saying a line
 * of babble on a loop, so a stepped shot catches his mouth mid-word. The contact sheets in
 * `docs/screens/style-frames/faces/` are photographs of this page.
 */

import { Suspense, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3, type Group, type Object3D } from 'three';
import { EXPRESSIONS, FACE_RIGS, type CharacterId, type Expression } from '@roomate/content';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { LOOK_HEIGHT_M } from '../scene/motion.ts';
import { LIP_RATE, babbleEnvelope, levelAt } from '../scene/face/lipFlap.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

interface Cell {
  readonly characterId: CharacterId;
  readonly expression: Expression;
  readonly label: string;
  /** Seconds in when a punchline lands on this cell, or undefined for none. */
  readonly punchAt?: number;
  /** Talking a line of babble on a loop. */
  readonly talk?: boolean;
}

/** The line a talking cell says: plain words, a good spread of syllables. */
const TALK_LINE = 'That is the staff gate. Your bag is in. You are not.';

/** Metres between raccoons: far enough that a head shot never takes in a neighbour. */
const APART = 2.4;
const FOV = 22;

function Raccoon({
  cell,
  x,
  z,
  holder,
}: {
  readonly cell: Cell;
  readonly x: number;
  readonly z: number;
  readonly holder: RefObject<Group | null>;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x,
    z,
    facing: 0,
    speed: 0,
    action: null,
    expression: cell.expression,
    burst: 0,
    /* Eyes front: the life layer would otherwise glance about, and a sheet is for faces. */
    lookAt: { x, y: LOOK_HEIGHT_M, z: z + 6 },
  });
  const clock = useRef(0);
  const voice = useMemo(
    () =>
      cell.talk === true
        ? babbleEnvelope({
            who: cell.characterId,
            text: TALK_LINE,
            tone: 'say',
            mood: 'neutral',
            maxSeconds: 4,
          })
        : null,
    [cell.talk, cell.characterId],
  );
  useFrame((_, delta) => {
    clock.current += delta;
    if (cell.punchAt !== undefined && clock.current >= cell.punchAt) motion.current.burst = 1;
    if (voice !== null) {
      const length = Math.max(1, voice.levels.length) / LIP_RATE;
      motion.current.talk = levelAt(voice, clock.current % (length + 0.4));
    }
  });
  return (
    <group ref={holder}>
      <CharacterRig characterId={cell.characterId} motion={motion} />
    </group>
  );
}

interface HeadBones {
  readonly head: Object3D;
  readonly top: Object3D;
}

function findHead(root: Object3D): HeadBones | null {
  let head: Object3D | null = null;
  let top: Object3D | null = null;
  root.traverse((child) => {
    const name = child.name.replace(/:/g, '');
    if (head === null && name === 'mixamorigHead') head = child;
    if (top === null && name === 'mixamorigHeadTop_End') top = child;
  });
  return head !== null && top !== null ? { head, top } : null;
}

/** Draws every cell into its own rectangle, framed on that raccoon's head. */
function Cells({
  holders,
  cols,
  rows,
  far,
}: {
  readonly holders: readonly RefObject<Group | null>[];
  readonly cols: number;
  readonly rows: number;
  readonly far: boolean;
}): null {
  const camera = useMemo(() => new PerspectiveCamera(FOV, 1, 0.05, 80), []);
  const heads = useRef<(HeadBones | null)[]>([]);
  const tip = useMemo(() => new Vector3(), []);
  const at = useMemo(() => new Vector3(), []);
  useFrame((state) => {
    const { gl, scene, size } = state;
    const w = Math.floor(size.width / cols);
    const h = Math.floor(size.height / rows);
    gl.setScissorTest(true);
    gl.setClearColor('#efe6da');
    holders.forEach((holder, i) => {
      const root = holder.current;
      if (root === null) return;
      if ((heads.current[i] ?? null) === null) {
        heads.current[i] = findHead(root);
        /* Each raccoon on a layer of his own, so a far shot never takes in a neighbour. */
        if (heads.current[i] !== null) root.traverse((child) => child.layers.set(i + 1));
      }
      const head = heads.current[i];
      if (head === null || head === undefined) return;
      head.head.getWorldPosition(at);
      head.top.getWorldPosition(tip);
      /* The face sits between the neck joint and the crown; frame about twice that. */
      const span = Math.max(0.05, at.distanceTo(tip));
      at.lerp(tip, 0.35);
      const distance = (span * (far ? 3.2 : 1.25)) / Math.tan((FOV * Math.PI) / 360);
      camera.aspect = w / h;
      camera.position.set(at.x, at.y + span * 0.1, at.z + distance);
      camera.lookAt(at);
      camera.layers.set(0);
      camera.layers.enable(i + 1);
      camera.updateProjectionMatrix();
      const left = (i % cols) * w;
      const bottom = size.height - (Math.floor(i / cols) + 1) * h;
      gl.setViewport(left, bottom, w, h);
      gl.setScissor(left, bottom, w, h);
      gl.clear();
      gl.render(scene, camera);
    });
    gl.setScissorTest(false);
  }, 1);
  return null;
}

export function FaceSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const who = query.get('faces') ?? 'boss';
  const asked = query.get('expression');
  const far = query.has('far');
  const stepped = query.has('step');
  const talk = query.has('talk');
  const cells = useMemo<Cell[]>(() => {
    if (who === 'all') {
      const expression = EXPRESSIONS.find((e) => e === asked) ?? 'neutral';
      return (Object.keys(FACE_RIGS) as CharacterId[]).map((id) => ({
        characterId: id,
        expression,
        label: id,
        talk,
      }));
    }
    const id = (Object.keys(FACE_RIGS) as CharacterId[]).find((c) => c === who) ?? 'boss';
    const only = query.get('only');
    const list =
      only === null ? EXPRESSIONS : EXPRESSIONS.filter((e) => only.split(',').includes(e));
    const shown: Cell[] = list.map((expression) => ({
      characterId: id,
      expression,
      label: expression,
      talk,
    }));
    const punchAt = Number(query.get('peer'));
    return punchAt > 0
      ? [...shown, { characterId: id, expression: 'smug', label: 'punchline', punchAt }]
      : shown;
  }, [who, asked, query, talk]);
  const cols = Number(query.get('cols') ?? '') || Math.min(cells.length, 6);
  const rows = Math.ceil(cells.length / cols);
  const holders = useMemo(() => cells.map(() => ({ current: null })), [cells]);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      {/*
       * The default camera only decides each raccoon's level of detail:
       * mid-grid keeps every one at full detail. With no play camera nobody
       * fades (`nearFade.ts`).
       */}
      <Canvas
        dpr={[1, 2]}
        frameloop={stepped ? 'never' : 'always'}
        camera={{ position: [((cols - 0.5) * APART) / 2, 2.2, -((rows - 1) * APART) / 2] }}
      >
        <StudioLights />
        {stepped ? <Stepper /> : null}
        <Cells holders={holders} cols={cols} rows={rows} far={far} />
        <Suspense fallback={null}>
          {cells.map((cell, i) => (
            <Raccoon
              key={`${cell.characterId}-${cell.expression}-${String(i)}`}
              cell={cell}
              x={((i % cols) + (Math.floor(i / cols) % 2) * 0.5) * APART}
              z={-Math.floor(i / cols) * APART}
              holder={holders[i] ?? { current: null }}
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
          font: '600 12px system-ui',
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
              paddingBottom: 3,
              borderRight: '1px solid #d9cdbd',
              borderBottom: '1px solid #d9cdbd',
            }}
          >
            {cell.label}
          </div>
        ))}
      </div>
    </div>
  );
}
