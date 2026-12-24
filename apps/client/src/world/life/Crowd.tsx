/**
 * The crowd, drawn: every person on the street is a real model, posed by
 * the same clips the player's raccoon plays.
 *
 * The founder, 9 December, looking at a street of figures built from boxes:
 * *"they are not raccoons"*, and the motion was *stiff*. So the crowd is
 * drawn in two tiers off the same kind of model the player's raccoon comes
 * from. The founder, 10 December: *"I want the street to be filled with
 * raccoons dogs Townsend people etc"* — so those models are no longer all
 * raccoons. A quarter of the pavement is the cast and the rest are
 * townsfolk, both built through the one pipeline at the one fidelity
 * (`crowdCasting.ts`, `CROWD_KINDS`). The dogs he asked for in the same
 * breath are held back until there is an upright one to build from:
 * `docs/DECISIONS.md`, 11 December.
 *
 * - **Near.** The nearest `crowdNear` people (`GRAPHICS_TIERS`) within
 *   `nearRadiusMetres` of the camera, on screen, are the full skinned model
 *   (`CrowdNear.tsx`): the player's own clips, stabiliser and life layer.
 *   One draw call each.
 * - **Far.** Everybody else is the far copy, baked on load into a walk
 *   flipbook with the arm swing and bounce in it (`crowdBake.ts`), and
 *   drawn in **one** call for the whole street.
 *
 * Plus the patch of shade under every pair of feet, one call: the street
 * has no shadow map, and without it every figure floats.
 *
 * Who is drawn as what is `crowdCasting.ts`: by role,
 * by counter and by id, so a person is the same figure every time they
 * pass. Their coat colour tints the model, and their build scales it, so no
 * two shopkeepers on the Row are the same shopkeeper.
 *
 * Nothing loads on the title screen: the files are fetched when a district
 * mounts its life, the far copies first and each full model only once
 * somebody wearing it comes near.
 */

import {
  Suspense,
  use,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Color,
  DefaultLoadingManager,
  Euler,
  Frustum,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type InstancedMesh,
  type Texture,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  CROWD_LOD,
  STRAINED_CROWD_NEAR,
  CYCLING,
  CROWD_MODEL_IDS,
  GROUND_SHADOW,
  MOTION_LIFE,
  MOVEMENT,
  FIGURE_HEIGHT_M,
  CONVERSATION,
  SLEET,
  type CrowdModelId,
} from '@roomate/content';
import { conversationBeat, pastimeOf, type CrowdPerson, type TalkAct } from '@roomate/sim';
import { useGround } from '../../scene/walk/ground.ts';
import { shadowGeometry, shadowMaterial } from './GroundShadow.tsx';
import { farSolid, leaveOut, lensIn } from './farCopy.ts';
import { localFrustum } from './localFrustum.ts';
import { FRAME, bakeFar, packed, poseInTurn, type FarBake, type RideFit } from './crowdBake.ts';
import { sendSome } from '../../perf/sendTextures.ts';
import { CameLate } from '../../perf/AfterDoor.tsx';
import { inTurn } from '../../perf/inTurn.ts';
import type { RideLink } from './rideLink.ts';
import { drawnAs, firstFew, type Casting, type Drawn, type FirstFew } from './castCrowd.ts';
import { farUrl, hashUnit, modelIndex, nearUrl } from './crowdCasting.ts';
import { usePlayerFirst } from '../../perf/playerFirst.ts';
import { CrowdNear, type NearCrowd, type NearSlot } from './CrowdNear.tsx';
import { chooseNear, type NearBands } from './nearTier.ts';
import { perfStats } from '../../perf/stats.ts';
import { useProfile } from '../../state/profile.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { useRelief } from '../../perf/relief.ts';
import { NO_LEGS, perchM } from './perch.ts';
import { footingM } from './seatFooting.ts';
import { umbrellaFor, umbrellaGeometry, umbrellaMaterial } from './umbrella.ts';
import { TalkBubbles, type SaidNow } from './TalkBubbles.tsx';
import { PROP_KINDS, placeProp, propGeometry, propMaterial } from './crowdProps.ts';
import { kindBatch } from '../../render/kindBatch.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { drawFront, sendFront } from '../../render/sendUsed.ts';

interface CrowdProps {
  /** Rewritten in place every frame by the simulation. Never a React prop. */
  readonly peopleRef: { readonly current: readonly CrowdPerson[] };
  /** The most people this district can ever put on the street at once. */
  readonly capacity: number;
  /**
   * Where the player stands: the near tier is measured from here. `floorY`,
   * where a place has storeys, is the floor the player is on: people on
   * another floor neither step aside for him nor take the near tier.
   */
  readonly viewerRef: { readonly current: Viewer };
  /** Each citizen's role, by id, for casting. Keepers are cast by counter. */
  readonly rolesRef: { readonly current: ReadonlyMap<string, string> };
  /** Who a place has cast itself, by id, because who fits where matters there (a cabin's seats). */
  readonly castRef?: { readonly current: ReadonlyMap<string, CrowdModelId> };
  /**
   * Draw people this far from the camera, and further, as the thinned far
   * figure (`crowdBake.ts`, `FarLite`): a few hundred triangles each. Off
   * unless a place asks for it, so every other place draws as it did. Past
   * `untilMetres` they are not drawn at all.
   */
  readonly lite?: { readonly fromMetres: number; readonly untilMetres?: number } | undefined;
  /**
   * The share of people under an umbrella, in the wet (`SLEET.umbrellaShare`);
   * left out or 0, nobody. One instanced mesh, one draw call (`umbrella.ts`).
   */
  readonly umbrellas?: number;
  /** Raccoons on bikes, posed and drawn in the same far draw (`rideLink.ts`). */
  readonly ride?: RideLink | undefined;
}

/**
 * Keeps a place that is being got ready (`perf/WorldWarmUp.tsx`) waiting for
 * the full models of the people beside the lens, as one more file still on
 * its way: they are then there when the door opens, and nobody is seen to
 * arrive. It holds from the moment the crowd mounts, before a file of it has
 * been asked for. Calling what it returns says they are in; if they
 * never are, the door goes by its own rule for a file that does not come.
 */
function useDoorHeld(): { current: (() => void) | null } {
  const settled = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const item = 'crowd: beside the lens';
    DefaultLoadingManager.itemStart(item);
    const done = (): void => {
      if (settled.current !== done) return;
      settled.current = null;
      DefaultLoadingManager.itemEnd(item);
    };
    settled.current = done;
    return done;
  }, []);
  return settled;
}

export function Crowd(props: CrowdProps): React.JSX.Element | null {
  // The player's own model is fetched first; see `perf/playerFirst.ts`.
  const go = usePlayerFirst();
  const late = useContext(CameLate);
  const settled = useDoorHeld();
  /* Settled once: once everybody is posed, this crowd is still the one that began with a few. */
  const [byTurns] = useState(() => late && !allPosed);
  if (!go) return null;
  return (
    <ModelBoundary name="crowd" fade="once open" late={late}>
      {byTurns ? (
        <NearestFirst {...props} settled={settled} />
      ) : (
        <CrowdDrawn {...props} settled={settled} first={null} />
      )}
    </ModelBoundary>
  );
}

type Settled = { readonly settled: { readonly current: (() => void) | null } };

/** Gives everybody their part before a file is asked for, so that the nearest can be asked for first. */
function NearestFirst(props: CrowdProps & Settled): React.JSX.Element {
  const { peopleRef, viewerRef, rolesRef, castRef } = props;
  const camera = useThree((state) => state.camera);
  const characterId = useProfile((state) => state.characterId);
  const [first] = useState(() => {
    const picture = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const at = new Vector3();
    return firstFew(
      {
        people: peopleRef.current,
        roles: rolesRef.current,
        cast: castRef?.current,
        playerModel: crowdModelOf(characterId),
      },
      viewerRef.current,
      ({ x, z, floorY = 0 }) => picture.containsPoint(at.set(x, floorY + FIGURE_HEIGHT_M / 2, z)),
    );
  });
  return (
    <Suspense fallback={null}>
      <CrowdDrawn {...props} first={first} />
    </Suspense>
  );
}

/**
 * What goes with the crowd and has nobody to belong to before they are in: its
 * breath, and the bicycles, which ease in as their riders do (`fade`).
 */
export function WithCrowd({
  children,
  fade = false,
}: {
  readonly children: ReactNode;
  readonly fade?: boolean;
}): React.JSX.Element {
  return (
    <ModelBoundary name="crowd's own" fade={fade}>
      <OnceIn>{children}</OnceIn>
    </ModelBoundary>
  );
}

function OnceIn({ children }: { readonly children: ReactNode }): ReactNode {
  /* Late, it asks for nothing itself: the nearest few are fetched before the rest. */
  if (useContext(CameLate)) use(everybody);
  else useGLTF(FAR_URLS);
  return children;
}

const FAR_URLS = CROWD_MODEL_IDS.map(farUrl);

/** Everybody's poses, worked out: once a session. */
let allPosed = false;
let sayEverybody: () => void = () => undefined;
const everybody = new Promise<void>((done) => {
  sayEverybody = done;
});
const posing = new Map<string, Promise<void>>();

/** These models' poses, worked out a few at a time between frames. */
function posed(gltfs: readonly GLTF[], ids: readonly CrowdModelId[]): Promise<void> {
  const key = ids.join();
  const known = posing.get(key);
  if (known !== undefined) return known;
  const made = inTurn(poseInTurn(gltfs, ids));
  posing.set(key, made);
  return made;
}

type LaterModels = ReadonlyMap<CrowdModelId, GLTF | undefined>;

/** The rest of the crowd, fetched and posed while the nearest few are already there. */
function TheRest({
  first,
  onIn,
}: {
  /** Who is in already. */
  readonly first: readonly CrowdModelId[];
  readonly onIn: (gltfs: LaterModels) => void;
}): null {
  const ids = useMemo(() => CROWD_MODEL_IDS.filter((id) => !first.includes(id)), [first]);
  const gltfs = useGLTF(ids.map(farUrl)) as unknown as GLTF[];
  use(posed(gltfs, ids));
  useEffect(() => {
    allPosed = true;
    sayEverybody();
    onIn(new Map(ids.map((id, i) => [id, gltfs[i]])));
  }, [ids, gltfs, onIn]);
  return null;
}

interface Viewer {
  readonly x: number;
  readonly z: number;
  readonly floorY?: number;
}

/** The far copies are people: the winter's cover knows a body by its skin, and these have none. */
const BODIES = { roomateNoSnow: true };

/** A floor gap above this is another storey. */
const STOREY_GAP_M = 2;

const NEAR_BANDS: NearBands = {
  radius: CROWD_LOD.nearRadiusMetres,
  release: CROWD_LOD.nearReleaseMetres,
  swapMargin: CROWD_LOD.nearSwapMarginMetres,
  close: CROWD_LOD.farFromLens.leaveM,
  closeMargin: CROWD_LOD.nearSwapCloseMetres,
};
const STRAINED_BANDS: NearBands = { ...NEAR_BANDS, ...STRAINED_CROWD_NEAR };

/** How far up or down a person's floor is from the viewer's; zero where a place has one floor. */
function floorGap(person: CrowdPerson, viewer: Viewer): number {
  if (viewer.floorY === undefined) return 0;
  return Math.abs((person.floorY ?? 0) - viewer.floorY);
}

/**
 * Where a person is drawn: where the sim put them, unless that is inside the
 * player, in which case on the edge of `CROWD_LOD.giveWayMetres` round him.
 * The push fades out smoothly, so somebody walking past bends round him
 * rather than jumping. Written into `out` so a frame allocates nothing.
 */
function giveWay(
  x: number,
  z: number,
  viewer: Viewer,
  gap: number,
  out: { x: number; z: number },
): void {
  const dx = x - viewer.x;
  const dz = z - viewer.z;
  const d = Math.hypot(dx, dz);
  const room = CROWD_LOD.giveWayMetres;
  if (d >= room || gap > STOREY_GAP_M) {
    out.x = x;
    out.z = z;
    return;
  }
  /* Straight in front of him, step to one side rather than divide by nothing. */
  const ux = d > 1e-4 ? dx / d : 1;
  const uz = d > 1e-4 ? dz / d : 0;
  out.x = viewer.x + ux * room;
  out.z = viewer.z + uz * room;
}

/** Below this a person is blended from standing into the walk, m/s. */
const WALK_BLEND = 0.35;

/** Where in the baked pedal stroke a crank angle is, in frames from the top. */
function rideStep(crank: number): number {
  const turn = crank / (Math.PI * 2);
  return (turn - Math.floor(turn)) * CYCLING.rideFrames;
}

/** The crowd's model for a character id, or null when the street has no such model. */
export function crowdModelOf(id: string): CrowdModelId | null {
  return CROWD_MODEL_IDS.find((model) => model === id) ?? null;
}

function shortestTurn(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

interface Said {
  readonly act: TalkAct;
  /** The way to look, as a world heading: at the speaker, or the speaker at a listener. */
  readonly look: number;
  readonly speaking: boolean;
  readonly text: string;
  readonly murmur: boolean;
  readonly key: string;
}

/** Every conversation in sight, read at this moment of each (`conversationBeat`), by person. */
function readConversations(
  people: readonly CrowdPerson[],
  began: Map<string, number>,
  now: number,
): ReadonlyMap<string, Said> {
  const out = new Map<string, Said>();
  const byId = new Map(people.map((person) => [person.id, person]));
  const seen = new Set<string>();
  for (const person of people) {
    const talk = person.talk;
    if (talk === undefined) continue;
    seen.add(talk.id);
    if (!began.has(talk.id)) began.set(talk.id, now);
    const beat = conversationBeat(talk.id, talk.members.length, now - (began.get(talk.id) ?? now));
    const place = talk.members.indexOf(person.id);
    const speakerId = talk.members[beat.speaker];
    const speaking = speakerId === person.id;
    /* The speaker looks round the listeners, one a turn; everybody else at the speaker. */
    const listeners = talk.members.filter((id) => id !== person.id);
    const lookId = speaking ? listeners[beat.turn % Math.max(1, listeners.length)] : speakerId;
    const target = lookId === undefined ? undefined : byId.get(lookId);
    const look =
      target === undefined ? person.facing : Math.atan2(target.x - person.x, target.z - person.z);
    if (talk.line !== undefined) {
      /* An outburst: one line, said throughout, nobody to turn to. */
      out.set(person.id, {
        act: 'speak',
        look: person.facing,
        speaking: true,
        text: talk.line,
        murmur: false,
        key: talk.id,
      });
      continue;
    }
    const murmur = beat.line === null;
    out.set(person.id, {
      act: beat.acts[place] ?? 'listen',
      look,
      speaking,
      text: murmur
        ? (CONVERSATION.murmurs[beat.murmur] ?? '')
        : (CONVERSATION.lines[beat.line] ?? ''),
      murmur,
      key: `${talk.id}:${String(beat.turn)}`,
    });
  }
  for (const id of [...began.keys()]) if (!seen.has(id)) began.delete(id);
  return out;
}

/** The bubbles to show: the speakers nearest the player, never more than the cap. */
function bubblesFor(
  visible: readonly { readonly person: CrowdPerson; readonly d: number }[],
  talking: ReadonlyMap<string, Said>,
  viewer: Viewer,
): readonly SaidNow[] {
  const out: (SaidNow & { d: number })[] = [];
  for (const { person, d } of visible) {
    const said = talking.get(person.id);
    if (said === undefined || !said.speaking || said.text === '') continue;
    if (d > CONVERSATION.bubbleNearM || floorGap(person, viewer) > STOREY_GAP_M) continue;
    out.push({
      key: said.key,
      x: person.x,
      y: (person.floorY ?? 0) + FIGURE_HEIGHT_M * person.look.height + 0.25,
      z: person.z,
      text: said.text,
      murmur: said.murmur,
      d,
    });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, CONVERSATION.bubbleMax);
}

function CrowdDrawn({
  peopleRef,
  capacity,
  viewerRef,
  rolesRef,
  castRef,
  lite,
  umbrellas = 0,
  ride,
  settled,
  first,
}: CrowdProps &
  Settled & {
    /** Who comes before the rest where he is playing already; null for everybody at once. */
    readonly first: FirstFew | null;
  }): React.JSX.Element {
  const ids = first?.models ?? CROWD_MODEL_IDS;
  const here = useGLTF(ids.map(farUrl)) as unknown as GLTF[];
  /* He is playing already: nobody in the crowd may cost him a frame. */
  if (first !== null) use(posed(here, ids));
  const [rest, setRest] = useState<LaterModels | null>(null);
  const gltfs = useMemo(
    () => CROWD_MODEL_IDS.map((id) => here[ids.indexOf(id)] ?? rest?.get(id)),
    [rest, here, ids],
  );
  const thinned = lite !== undefined;
  const liteFrom = lite?.fromMetres ?? Infinity;
  const drawnTo = lite?.untilMetres ?? Infinity;
  /* The far draw keeps a slot for every rider the bikes can put out. */
  const farCapacity = capacity + (ride?.capacity ?? 0);
  const made = useMemo(
    () => bakeFar(gltfs, CROWD_MODEL_IDS, farCapacity, thinned),
    [gltfs, farCapacity, thinned],
  );
  /* While he plays, a flipbook is drawn from once the card has it: until then the one before it. */
  const [ready, setReady] = useState(made);
  const bake = first === null ? made : ready;
  const sending = useRef<{ readonly made: FarBake; readonly left: Texture[] } | null>(null);
  const onCard = useRef<FarBake | null>(null);
  useEffect(() => () => bake.dispose(), [bake]);
  useEffect(() => {
    if (ride === undefined) return undefined;
    const fits = new Map<CrowdModelId, RideFit>();
    CROWD_MODEL_IDS.forEach((id, m) => {
      const fit = bake.ride[m];
      if (fit !== null && fit !== undefined) fits.set(id, fit);
    });
    ride.fits = fits;
    return () => {
      ride.fits = null;
    };
  }, [bake, ride]);
  const camera = useThree((state) => state.camera);
  const far = useRef<InstancedMesh>(null);
  const farLite = useRef<InstancedMesh>(null);
  const shade = useRef<InstancedMesh>(null);
  const brolly = useRef<InstancedMesh>(null);
  /* When each conversation in sight began, on this device's clock: its turns run from there. */
  const talkBegan = useRef(new Map<string, number>());
  const saidRef = useRef<readonly SaidNow[]>([]);
  /* What is in people's hands, every kind of prop in one draw (`crowdProps.ts`). */
  const hands = useMemo(() => {
    const material = propMaterial();
    const shapes = PROP_KINDS.map((kind) => [kind, propGeometry(kind)] as const);
    const batch = kindBatch(shapes, material, capacity);
    for (const [, geometry] of shapes) geometry.dispose();
    return { batch, material };
  }, [capacity]);
  useReleased(hands, (gone) => {
    gone.batch.dispose();
    gone.material.dispose();
  });
  const brollyParts = useMemo(
    () => ({
      geometry: umbrellaGeometry(),
      material: umbrellaMaterial(),
      colours: SLEET.umbrellaColours.map((hex) => new Color(hex)),
    }),
    [],
  );
  useEffect(
    () => () => {
      brollyParts.geometry.dispose();
      brollyParts.material.dispose();
    },
    [brollyParts],
  );
  const groundAt = useGround();
  const [parts] = useState(() => first?.drawn ?? new Map<string, Drawn>());
  const drawn = useRef(parts);
  useEffect(() => {
    const people = drawn.current;
    return () => {
      for (const id of people.keys()) leaveOut(id, false);
    };
  }, []);
  const fetched = useRef(new Set<CrowdModelId>());
  /* Nobody in the street is drawn as the raccoon the player is. */
  const characterId = useProfile((state) => state.characterId);
  const playerModelRef = useRef<CrowdModelId | null>(null);
  playerModelRef.current = crowdModelOf(characterId);
  /* The scene's own number for as long as it is up: slots hold people, and never move under them. */
  const { crowdNear: forTier } = useGraphicsTier().settings;
  const [crowdNear] = useState(forTier);
  const near = useMemo<NearCrowd>(
    () => ({
      slots: Array.from({ length: crowdNear }, () => null),
      ready: Array.from({ length: crowdNear }, () => null),
    }),
    [crowdNear],
  );
  const [models, setModels] = useState<readonly (CrowdModelId | null)[]>(() =>
    Array.from({ length: crowdNear }, () => null),
  );
  const shown = useRef(models);

  useEffect(() => {
    perfStats.crowdFarTriangles = bake.trianglesPerFigure;
    perfStats.crowdTextureBytes = bake.textureBytes;
  }, [bake]);

  const scratch = useMemo(
    () => ({
      frustum: new Frustum(),
      view: new Matrix4(),
      sphere: new Sphere(new Vector3(), 1),
      matrix: new Matrix4(),
      position: new Vector3(),
      scale: new Vector3(),
      rotation: new Quaternion(),
      up: new Vector3(0, 1, 0),
      colour: new Color(),
      white: new Color('#ffffff'),
      coat: new Color(),
      lens: new Vector3(),
      chest: new Vector3(),
      tilt: new Euler(0, 0, 0, 'YXZ'),
    }),
    [],
  );

  useFrame((state, delta) => {
    const farMesh = far.current;
    const shadeMesh = shade.current;
    if (farMesh === null || shadeMesh === null) return;
    if (first !== null && onCard.current !== made) {
      if (sending.current?.made !== made) sending.current = { made, left: [...made.textures] };
      if (sendSome(state.gl, sending.current.left, performance.now(), false)) {
        onCard.current = made;
        setReady(made);
      }
      if (onCard.current === null) return;
    }
    const s = scratch;
    localFrustum(camera, farMesh, s.frustum, s.view);
    const viewer = viewerRef.current;
    const people = peopleRef.current;
    const casting: Casting = {
      people,
      roles: rolesRef.current,
      cast: castRef?.current,
      playerModel: playerModelRef.current,
    };
    const seen = new Set<string>();
    const visible: { person: CrowdPerson; d: number; fromLens: number; info: Drawn }[] = [];
    lensIn(camera, farMesh, s.lens);

    for (const person of people) {
      if (visible.length >= capacity) break;
      seen.add(person.id);
      const info = drawnAs(person, casting, drawn.current);
      /* His model is still on its way: he comes in with it, and is nobody until then. */
      if (bake.here[modelIndex(info.model)] !== true) {
        leaveOut(person.id, true);
        continue;
      }
      info.facing +=
        shortestTurn(info.facing, person.facing) * (1 - Math.exp(-MOTION_LIFE.turnRate * delta));
      const height = FIGURE_HEIGHT_M * person.look.height;
      const gap = floorGap(person, viewer);
      giveWay(person.x, person.z, viewer, gap, info.at);
      s.sphere.center.set(info.at.x, (person.floorY ?? 0) + height / 2, info.at.z);
      s.sphere.radius = height / 2 + CROWD_LOD.cullMarginMetres;
      if (!s.frustum.intersectsSphere(s.sphere)) continue;
      const fromLens = s.lens.distanceTo(
        s.chest.set(info.at.x, (person.floorY ?? 0) + height / 2, info.at.z),
      );
      if (fromLens > drawnTo) continue;
      visible.push({
        person,
        d: Math.hypot(person.x - viewer.x, person.z - viewer.z, gap),
        fromLens,
        info,
      });
    }

    /* Conversations in sight: who has the floor, and what everybody else is doing. */
    const talking = readConversations(
      visible.map((entry) => entry.person),
      talkBegan.current,
      state.clock.elapsedTime,
    );

    /* The near tier, measured from the camera (`nearTier.ts`). */
    const byId = new Map(visible.map((entry) => [entry.person.id, entry]));
    const holders = chooseNear(
      near.slots.map((slot) => slot?.id ?? null),
      visible.map(({ person, fromLens }) => ({ id: person.id, d: fromLens })),
      useRelief.getState().strained ? STRAINED_BANDS : NEAR_BANDS,
    );
    /* All taken: his model is fetched now, so that he has it the moment one is free. */
    for (const { info, fromLens } of visible) {
      if (fromLens > CROWD_LOD.nearFetchMetres || fetched.current.has(info.model)) continue;
      fetched.current.add(info.model);
      useGLTF.preload(nearUrl(info.model));
    }

    const wanted = near.slots.map((_, i) => byId.get(holders[i] ?? '')?.info.model ?? null);
    if (wanted.some((model, i) => model !== null && model !== shown.current[i])) {
      const next = wanted.map((model, i) => model ?? shown.current[i] ?? null);
      shown.current = next;
      setModels(next);
    }

    let farCount = 0;
    let liteCount = 0;
    let shadeCount = 0;
    let brollyCount = 0;
    hands.batch.begin();
    const brollyMesh = brolly.current;
    const bakeData = bake.bakeAttribute.array as Float32Array;
    const liteMesh = farLite.current;
    const liteData = bake.lite === null ? null : (bake.lite.bakeAttribute.array as Float32Array);
    const walkFrames = CROWD_LOD.walkFrames;
    const holderOf = new Map<string, number>();
    holders.forEach((id, i) => {
      if (id !== null) holderOf.set(id, i);
    });

    const shownNow: typeof visible = [];
    let farNearestM = Infinity;
    for (const entry of visible) {
      const { person, info, fromLens } = entry;
      const m = modelIndex(info.model);
      const height = FIGURE_HEIGHT_M * person.look.height;
      const seat = bake.seat[m] ?? 0.4;
      const ground = person.floorY ?? 0;
      /* With no seat of his own he is drawn on his feet: nobody sits on the pavement (`scene/poseGuard.ts`). */
      const sits = person.activity === 'sitting' && person.seatY !== null;
      /*
       * The spot a sitter is given is the seat, and his hips go on it: as high
       * as its top, back by as much as the pose brings them forward, and over by
       * as much as a tail out to one side has pushed his body off the middle. On
       * something low his legs go out along the ground in front (`CrowdNear`).
       */
      const y = ground + (sits ? person.seatY - seat * height : 0);
      /* What his feet come down to: the floor, a high stool's rail, or the lounger he has them up on. */
      const feet = !sits
        ? 0
        : person.legsAlong === true
          ? person.seatY
          : footingM(
              person.seatY,
              person.floorY === undefined ? groundAt(info.at.x, info.at.z) : 0,
            );
      /* Short legs sit nearer the edge; legs out along a seat have none to be near. */
      const perch =
        sits && person.legsAlong !== true
          ? perchM(bake.leg[m] ?? NO_LEGS, height, person.seatY - feet)
          : 0;
      const back = sits ? (bake.ahead[m] ?? 0) * height - perch : 0;
      const aside = sits ? (bake.aside[m] ?? 0) * height : 0;
      const [sin, cos] = [Math.sin(info.facing), Math.cos(info.facing)];
      const x = info.at.x - sin * back - cos * aside;
      const z = info.at.z - cos * back + sin * aside;
      s.coat.set(person.look.coat);
      s.colour.copy(s.white).lerp(s.coat, CROWD_LOD.tint);

      /* The flipbook runs on the clip's own clock, at the walker's pace. */
      const pace = person.speed / MOVEMENT.walkClipSpeed;
      const seconds = bake.walkSeconds[m] ?? 1;
      info.phase = (info.phase + (delta * pace * walkFrames) / seconds) % walkFrames;

      const slotIndex = holderOf.get(person.id);
      if (slotIndex !== undefined) {
        const slot: NearSlot = near.slots[slotIndex] ?? {
          id: person.id,
          model: info.model,
          x: 0,
          y: 0,
          floorY: 0,
          z: 0,
          facing: 0,
          speed: 0,
          activity: 'standing',
          height: 1,
          young: false,
          tint: new Color(),
          talk: null,
          lookYaw: null,
          pastime: null,
        };
        slot.id = person.id;
        slot.model = info.model;
        slot.x = x;
        slot.y = y;
        slot.floorY = ground + feet;
        slot.z = z;
        slot.facing = info.facing;
        slot.speed = person.speed;
        slot.activity = person.activity === 'sitting' && !sits ? 'standing' : person.activity;
        slot.height = height;
        slot.young = person.look.kind.young === true;
        slot.tint.copy(s.colour);
        const said = talking.get(person.id);
        slot.talk = said?.act ?? null;
        slot.lookYaw = said === undefined ? null : shortestTurn(info.facing, said.look);
        slot.pastime = pastimeOf(person);
        near.slots[slotIndex] = slot;
      }
      const drawnNear = slotIndex !== undefined && near.ready[slotIndex] === person.id;
      /* Never a far copy beside the lens: he is left out, with his shadow and all he holds. */
      info.solid = farSolid(drawnNear ? 1 : info.solid, fromLens, delta);
      const out = !drawnNear && info.solid === 0;
      leaveOut(person.id, out);
      if (out) continue;
      shownNow.push(entry);

      if (!drawnNear) {
        farNearestM = Math.min(farNearestM, fromLens);
        let a: number = FRAME.idle;
        let b: number = FRAME.idle;
        let blend = 0;
        if (sits) {
          a = FRAME.sit;
          b = FRAME.sit;
        } else if (person.speed > 0.02) {
          const step = Math.floor(info.phase);
          const walkA = FRAME.walk + (step % walkFrames);
          const walkB = FRAME.walk + ((step + 1) % walkFrames);
          if (person.speed < WALK_BLEND) {
            a = FRAME.idle;
            b = walkA;
            blend = person.speed / WALK_BLEND;
          } else {
            a = walkA;
            b = walkB;
            blend = info.phase - step;
          }
        }
        /* Standing still is never frozen: a slow sway and a breath. */
        const t = state.clock.elapsedTime + hashUnit(person.id) * 10;
        const idle = person.speed > 0.02 ? 0 : 1;
        const sway = Math.sin(t * 0.9) * 0.05 * idle;
        const breath = 1 + Math.sin(t * 1.7) * 0.012 * idle;
        s.rotation.setFromAxisAngle(s.up, info.facing + sway);
        s.position.set(x, y, z);
        s.scale.set(height, height * breath, height);
        s.matrix.compose(s.position, s.rotation, s.scale);
        const w = packed(blend, info.solid);
        info.thin = fromLens >= liteFrom - (info.thin ? CROWD_LOD.liteBackM : 0);
        if (liteMesh !== null && liteData !== null && info.thin) {
          liteMesh.setMatrixAt(liteCount, s.matrix);
          liteMesh.setColorAt(liteCount, s.colour);
          liteData.set([m, a, b, w], liteCount * 4);
          liteCount += 1;
        } else {
          farMesh.setMatrixAt(farCount, s.matrix);
          farMesh.setColorAt(farCount, s.colour);
          bakeData[farCount * 4] = m;
          bakeData[farCount * 4 + 1] = a;
          bakeData[farCount * 4 + 2] = b;
          bakeData[farCount * 4 + 3] = w;
          farCount += 1;
        }
      }

      s.rotation.identity();
      s.position.set(
        info.at.x - GROUND_SHADOW.offsetMetres,
        /* On the ground he stands on; the place knows it where he has not been told. */
        (person.floorY ?? groundAt(info.at.x, info.at.z)) + GROUND_SHADOW.heightMetres,
        info.at.z - GROUND_SHADOW.offsetMetres,
      );
      const patch = GROUND_SHADOW.radiusMetres * (height / FIGURE_HEIGHT_M / 1.3);
      s.scale.set(patch, 1, patch);
      s.matrix.compose(s.position, s.rotation, s.scale);
      shadeMesh.setMatrixAt(shadeCount, s.matrix);
      shadeCount += 1;

      /* Something in their hands: a phone, a coffee, the shopping, a broom. Too small to see on the thinned figure. */
      const pastime = info.thin && !drawnNear ? null : pastimeOf(person);
      if (pastime !== null) {
        placeProp(
          pastime,
          { x, y, z, facing: info.facing },
          height / FIGURE_HEIGHT_M,
          drawnNear,
          state.clock.elapsedTime + hashUnit(person.id) * 3,
          s.matrix,
        );
        hands.batch.put(pastime, s.matrix);
      }

      /* Under an umbrella in the wet: held a little forward, tipped into the walk. */
      const canopy = person.activity === 'sitting' ? null : umbrellaFor(person.id, umbrellas);
      if (brollyMesh !== null && canopy !== null) {
        const walking = Math.min(1, person.speed / MOVEMENT.walkSpeed);
        s.tilt.set(0.08 + 0.1 * walking, info.facing, 0);
        s.rotation.setFromEuler(s.tilt);
        s.position.set(info.at.x, y, info.at.z);
        const size = height / FIGURE_HEIGHT_M;
        s.scale.set(size, size, size);
        s.matrix.compose(s.position, s.rotation, s.scale);
        brollyMesh.setMatrixAt(brollyCount, s.matrix);
        brollyMesh.setColorAt(brollyCount, brollyParts.colours[canopy] ?? s.white);
        brollyCount += 1;
      }
    }

    saidRef.current = bubblesFor(shownNow, talking, viewer);
    /* Everybody close with a slot is in his full model: the door may open. */
    if (
      settled.current !== null &&
      visible.every(({ person, fromLens }) => {
        const slot = holderOf.get(person.id);
        return (
          fromLens >= CROWD_LOD.farFromLens.backM ||
          slot === undefined ||
          near.ready[slot] === person.id
        );
      })
    )
      settled.current();

    near.slots.forEach((_, i) => {
      if ((holders[i] ?? null) === null) near.slots[i] = null;
    });
    if (drawn.current.size > capacity * 2) {
      for (const id of [...drawn.current.keys()]) {
        if (seen.has(id)) continue;
        drawn.current.delete(id);
        leaveOut(id, false);
      }
    }

    /* The riders: always the full far figure, hips on the saddle. */
    const riders = ride?.count ?? 0;
    for (let r = 0; r < riders && ride !== undefined; r += 1) {
      const rider = ride.riders[r];
      if (rider === undefined || farCount >= farCapacity) break;
      const m = modelIndex(rider.model);
      const fit = bake.ride[m];
      if (fit === null || fit === undefined) continue;
      const step = Math.floor(rideStep(rider.crank));
      const a = FRAME.ride + (step % CYCLING.rideFrames);
      const b =
        rider.footDown > 0.001 ? FRAME.footDown : FRAME.ride + ((step + 1) % CYCLING.rideFrames);
      const blend = rider.footDown > 0.001 ? rider.footDown : rideStep(rider.crank) - step;
      const h = rider.height;
      const sin = Math.sin(rider.facing);
      const cos = Math.cos(rider.facing);
      s.rotation.setFromAxisAngle(s.up, rider.facing);
      s.position.set(
        rider.x - sin * fit.hipForward * h,
        rider.y - fit.hipUp * h,
        rider.z - cos * fit.hipForward * h,
      );
      s.scale.set(h, h, h);
      s.matrix.compose(s.position, s.rotation, s.scale);
      s.coat.set(rider.coat);
      s.colour.copy(s.white).lerp(s.coat, CROWD_LOD.tint);
      farMesh.setMatrixAt(farCount, s.matrix);
      farMesh.setColorAt(farCount, s.colour);
      bakeData[farCount * 4] = m;
      bakeData[farCount * 4 + 1] = a;
      bakeData[farCount * 4 + 2] = b;
      bakeData[farCount * 4 + 3] = blend;
      farCount += 1;
    }

    drawFront(farMesh, farCount);
    sendFront(bake.bakeAttribute, farCount);
    if (liteMesh !== null && bake.lite !== null) {
      drawFront(liteMesh, liteCount);
      sendFront(bake.lite.bakeAttribute, liteCount);
    }
    drawFront(shadeMesh, shadeCount);
    hands.batch.end();
    if (brollyMesh !== null) drawFront(brollyMesh, brollyCount);
    perfStats.crowdNear = near.ready.filter((id) => id !== null).length;
    perfStats.crowdFar = farCount;
    perfStats.crowdFarNearestM = farNearestM;
    perfStats.crowdLeftOut = visible.length - shownNow.length;
    perfStats.crowdUmbrellas = brollyCount;
  });

  return (
    <group>
      <instancedMesh
        ref={far}
        args={[bake.geometry, bake.material, farCapacity]}
        frustumCulled={false}
        userData={BODIES}
        onUpdate={(mesh) => {
          mesh.setColorAt(0, new Color('#ffffff'));
          mesh.count = 0;
        }}
      />
      {bake.lite !== null && (
        <instancedMesh
          ref={farLite}
          args={[bake.lite.geometry, bake.lite.material, capacity]}
          frustumCulled={false}
          userData={BODIES}
          onUpdate={(mesh) => {
            mesh.setColorAt(0, new Color('#ffffff'));
            mesh.count = 0;
          }}
        />
      )}
      <instancedMesh
        ref={shade}
        args={[shadowGeometry(), shadowMaterial(), capacity]}
        renderOrder={1}
        frustumCulled={false}
        onUpdate={(mesh) => {
          mesh.count = 0;
        }}
      />
      {umbrellas > 0 ? (
        <instancedMesh
          ref={brolly}
          args={[brollyParts.geometry, brollyParts.material, capacity]}
          frustumCulled={false}
          onUpdate={(mesh) => {
            mesh.setColorAt(0, new Color('#ffffff'));
            mesh.count = 0;
          }}
        />
      ) : null}
      {first !== null && rest === null ? (
        <ModelBoundary name="crowd's rest" fade={false}>
          <TheRest first={first.models} onIn={setRest} />
        </ModelBoundary>
      ) : null}
      <TalkBubbles talkRef={saidRef} />
      <primitive object={hands.batch.mesh} />
      {models.map((model, index) =>
        model === null ? null : (
          /*
           * No arrival fade: a near slot's materials are its own (`CrowdNear`), and a
           * fade cloned over them left seated people half see-through under a still
           * camera (the founder's Long Pull counter, 16 December). A body is solid.
           */
          <ModelBoundary key={`${index}-${model}`} name={model} fade={false}>
            <CrowdNear model={model} index={index} near={near} />
          </ModelBoundary>
        ),
      )}
    </group>
  );
}
