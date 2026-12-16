/**
 * Dev only: the founder's lookbook (`?lookbook=<mode>&step`), photographs of
 * the cast as the game draws them, in a soft studio light on a warm sweep,
 * with no words on the picture.
 *
 * - `hero&who=<id>&mood=<expression>`: one raccoon, a three-quarter portrait
 *   from the knees up.
 * - `strip&who=<id>`: one raccoon's head in six feelings, side by side;
 *   `&moods=all` (or a list) and `&cols=N` make it a full face sheet.
 * - `reel&who=<id>&moods=<a,b,..>&hold=<s>`: one head close up, easing from
 *   feeling to feeling every `hold` seconds and talking on every third, for
 *   a clip of the face moving (step it a frame at a time).
 * - `lineup&who=<a,b,c,d>&mood=<expression>`: four raccoons full length,
 *   each in his own look.
 *
 * Everything is the game's own: `CharacterRig`, its face, its clothes and
 * its trimmings. With `&step` the clock is `window.roomateStep` (`Stepper.tsx`).
 */

import { Suspense, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3, type Group, type Object3D } from 'three';
import {
  EXPRESSIONS,
  slotFor,
  type CharacterId,
  type Expression,
  type Outfit,
  type WearSlot,
} from '@roomate/content';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { LOOK_HEIGHT_M } from '../scene/motion.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

/** The six feelings of a strip, in reading order. */
const STRIP: readonly Expression[] = ['happy', 'angry', 'surprised', 'smug', 'sad', 'laughing'];

/** The warm sweep behind every picture: a lit centre falling off to the corners. */
const SWEEP = 'radial-gradient(ellipse at 50% 42%, #fbf4ea 0%, #efe3d2 45%, #d9c8b3 100%)';

const APART = 2.4;
const FOV = 24;

interface Sitter {
  readonly id: CharacterId;
  readonly mood: Expression;
  /** Degrees he is turned from the lens: a three-quarter view. */
  readonly turn: number;
  /** Bought clothes over his own look, by shop id; none for his own. */
  readonly worn?: Outfit;
  /** For a reel: the feelings he moves through, and seconds on each. */
  readonly cycle?: { readonly moods: readonly Expression[]; readonly hold: number };
}

/** `all`, or a list of expression ids; the strip's six when none is given. */
function moodsFrom(text: string | null): readonly Expression[] {
  if (text === 'all') return EXPRESSIONS;
  if (text === null || text === '') return STRIP;
  const listed = text.split(',').flatMap((id) => EXPRESSIONS.filter((e) => e === id));
  return listed.length === 0 ? STRIP : listed;
}

/** `a,b|c` → one outfit per sitter, each a list of shop ids put in their slots. */
function outfitsFrom(text: string | null): readonly (Outfit | undefined)[] {
  if (text === null || text === '') return [];
  return text.split('|').map((list) => {
    const outfit: Partial<Record<WearSlot, string>> = {};
    for (const id of list.split(',')) {
      const slot = slotFor(id);
      if (slot !== undefined) outfit[slot] = id;
    }
    return Object.keys(outfit).length === 0 ? undefined : outfit;
  });
}

function asExpression(text: string | null, fallback: Expression): Expression {
  return EXPRESSIONS.find((e) => e === text) ?? fallback;
}

function Raccoon({
  sitter,
  x,
  z,
  holder,
}: {
  readonly sitter: Sitter;
  readonly x: number;
  readonly z: number;
  readonly holder: RefObject<Group | null>;
}): React.JSX.Element {
  const facing = (sitter.turn * Math.PI) / 180;
  const motion = useRef<Motion>({
    x,
    z,
    facing,
    speed: 0,
    action: null,
    expression: sitter.mood,
    burst: 0,
    lookAt: { x: x + Math.sin(facing * 0.4) * 6, y: LOOK_HEIGHT_M, z: z + 6 },
  });
  const clock = useRef(0);
  useFrame((_, delta) => {
    const cycle = sitter.cycle;
    if (cycle === undefined) return;
    clock.current += delta;
    const beat = Math.floor(clock.current / cycle.hold);
    motion.current.expression = cycle.moods[beat % cycle.moods.length] ?? sitter.mood;
    /* Every third feeling he says something: a voice of rising and falling syllables. */
    const into = clock.current - beat * cycle.hold;
    const talking = beat % 3 === 2 && into > 0.25 && into < cycle.hold - 0.2;
    motion.current.talk = talking
      ? Math.max(0, Math.sin(into * 21) * 0.5 + Math.sin(into * 7.3) * 0.4)
      : 0;
  });
  return (
    <group ref={holder}>
      <CharacterRig characterId={sitter.id} motion={motion} worn={sitter.worn} />
    </group>
  );
}

function bone(root: Object3D, name: string): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((child) => {
    if (found === null && child.name.replace(/:/g, '') === name) found = child;
  });
  return found;
}

/**
 * Draws each sitter into his own cell (one cell for a hero or a line-up),
 * framed on him: head shots for a strip, the whole line for a line-up.
 */
function Lens({
  holders,
  mode,
  columns,
}: {
  readonly holders: readonly RefObject<Group | null>[];
  readonly mode: 'hero' | 'strip' | 'lineup' | 'reel';
  readonly columns: number;
}): null {
  const camera = useMemo(() => new PerspectiveCamera(FOV, 1, 0.05, 80), []);
  const head = useMemo(() => new Vector3(), []);
  const top = useMemo(() => new Vector3(), []);
  const at = useMemo(() => new Vector3(), []);
  useFrame((state) => {
    const { gl, scene, size } = state;
    gl.setClearColor(0x000000, 0);
    gl.setScissorTest(true);
    const cells = mode === 'strip' ? holders.length : 1;
    /* A strip is three across and two down: each head gets a portrait-ish frame on a landscape screen. */
    const cols = mode === 'strip' ? Math.min(columns, cells) : 1;
    const rows = Math.ceil(cells / cols);
    const w = Math.floor(size.width / cols);
    const cellH = Math.floor(size.height / rows);
    for (let i = 0; i < cells; i += 1) {
      const root = holders[i]?.current ?? null;
      if (root === null) continue;
      const h = bone(root, 'mixamorigHead');
      const t = bone(root, 'mixamorigHeadTop_End');
      if (h === null || t === null) continue;
      h.getWorldPosition(head);
      t.getWorldPosition(top);
      const span = Math.max(0.05, head.distanceTo(top));
      camera.aspect = w / cellH;
      if (mode === 'strip' || mode === 'reel') {
        at.copy(head).lerp(top, 0.3);
        /* A wide cell is framed on the head's height, a tall one on its width. */
        const fit = Math.max(1, 1.1 / camera.aspect);
        const distance = (span * 1.3 * fit) / Math.tan((FOV * Math.PI) / 360);
        /* From a touch above, so a head thrown back still shows its face, not its chin. */
        camera.position.set(at.x, at.y + span * 0.45, at.z + distance);
        /* Three.js has 32 layers: past 31 sitters a layer is shared by heads far apart. */
        const layer = (i % 31) + 1;
        camera.layers.set(0);
        camera.layers.enable(layer);
        root.traverse((child) => child.layers.set(layer));
      } else if (mode === 'hero') {
        /* Knees up: frame from a little under the hips to over the ears. */
        at.set(head.x, top.y * 0.62, head.z);
        const tall = top.y * 0.78;
        const distance = tall / 2 / Math.tan((FOV * Math.PI) / 360);
        camera.position.set(at.x - distance * 0.12, at.y + tall * 0.08, at.z + distance);
        camera.layers.set(0);
      } else {
        /* The whole line, full length, a little room above and below. */
        const ends = [holders[0]?.current, holders[holders.length - 1]?.current].map((end) => {
          const found = end === null || end === undefined ? null : bone(end, 'mixamorigHead');
          return found === null ? head.x : found.getWorldPosition(new Vector3()).x;
        });
        const left = ends[0] ?? head.x;
        const right = ends[1] ?? head.x;
        const wide = right - left + APART * 0.9;
        const tall = top.y * 1.25;
        const fitTall = tall / 2 / Math.tan((FOV * Math.PI) / 360);
        const fitWide = wide / 2 / Math.tan((FOV * Math.PI) / 360) / camera.aspect;
        const distance = Math.max(fitTall, fitWide);
        at.set((left + right) / 2, top.y * 0.5, 0);
        camera.position.set(at.x, at.y + tall * 0.06, distance);
        camera.layers.set(0);
      }
      camera.lookAt(at);
      camera.updateProjectionMatrix();
      const left = (i % cols) * w;
      const bottom = size.height - (Math.floor(i / cols) + 1) * cellH;
      gl.setViewport(left, bottom, w, cellH);
      gl.setScissor(left, bottom, w, cellH);
      gl.clear();
      gl.render(scene, camera);
    }
    gl.setScissorTest(false);
  }, 1);
  return null;
}

export function Lookbook({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const asked = query.get('lookbook');
  const mode = asked === 'strip' || asked === 'lineup' || asked === 'reel' ? asked : 'hero';
  const columns = Number(query.get('cols') ?? '') || 3;
  const stepped = query.has('step');
  const sitters = useMemo<Sitter[]>(() => {
    const who = (query.get('who') ?? 'boss').split(',') as CharacterId[];
    const mood = asExpression(query.get('mood'), 'happy');
    const turn = Number(query.get('turn') ?? '') || (mode === 'lineup' ? 12 : 28);
    const moods = moodsFrom(query.get('moods'));
    if (mode === 'strip') {
      return moods.map((feeling) => ({ id: who[0] ?? 'boss', mood: feeling, turn }));
    }
    if (mode === 'reel') {
      const hold = Number(query.get('hold') ?? '') || 1.6;
      return [{ id: who[0] ?? 'boss', mood: moods[0] ?? 'neutral', turn, cycle: { moods, hold } }];
    }
    if (mode === 'hero') return [{ id: who[0] ?? 'boss', mood, turn }];
    const outfits = outfitsFrom(query.get('wear'));
    return who.map((id, i) => {
      const worn = outfits[i];
      const sitter = { id, mood, turn: i % 2 === 0 ? turn : -turn };
      return worn === undefined ? sitter : { ...sitter, worn };
    });
  }, [query, mode]);
  const holders = useMemo(() => sitters.map(() => ({ current: null })), [sitters]);
  /* A line-up stands shoulder to shoulder; a strip's sitters stand well apart. */
  const gap = mode === 'lineup' ? 0.62 : APART;
  /*
   * A sheet stands in rows, centred in front of the canvas's own camera: a
   * rig out of that camera's view stops animating its face, so a long single
   * file left the far sheet cells on their neutral face.
   */
  const spot = (i: number): { x: number; z: number } =>
    mode === 'strip'
      ? { x: ((i % columns) - (columns - 1) / 2) * APART, z: -Math.floor(i / columns) * APART }
      : { x: i * gap, z: 0 };
  return (
    <div style={{ position: 'fixed', inset: 0, background: SWEEP }}>
      <Canvas
        dpr={[1, 2]}
        frameloop={stepped ? 'never' : 'always'}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 1, 4] }}
      >
        <StudioLights />
        {stepped ? <Stepper /> : null}
        <Lens holders={holders} mode={mode} columns={columns} />
        <Suspense fallback={null}>
          {sitters.map((sitter, i) => (
            <Raccoon
              key={`${sitter.id}-${sitter.mood}-${String(i)}`}
              sitter={sitter}
              x={spot(i).x}
              z={spot(i).z}
              holder={holders[i] ?? { current: null }}
            />
          ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
