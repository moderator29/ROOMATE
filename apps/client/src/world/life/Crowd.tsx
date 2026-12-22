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
 * Who is drawn as what is `crowdCasting.ts`: species first, then by role,
 * by counter and by id, so a person is the same figure every time they
 * pass. Their coat colour tints the model, and their build scales it, so no
 * two shopkeepers on the Row are the same shopkeeper.
 *
 * Nothing loads on the title screen: the files are fetched when a district
 * mounts its life, the far copies first and each full model only once
 * somebody wearing it comes near.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  type Camera,
  type InstancedMesh,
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
  RESIDENT_NEARER,
  RESIDENT_ROOM,
  SLEET,
  type CrowdModelId,
} from '@roomate/content';
import {
  conversationBeat,
  pastimeOf,
  scriptedBeat,
  type CrowdPerson,
  type Pastime,
  type TalkAct,
} from '@roomate/sim';
import type { GroundHeight } from '@roomate/world';
import { bodyY, easedGround } from './standing.ts';
import { broomGoing } from './residentAct.ts';
import { shadowGeometry, shadowMaterial } from './GroundShadow.tsx';
import { farSolid, leaveOut, lensIn } from './farCopy.ts';
import {
  GROUND_PROPS,
  groundGeometry,
  placePile,
  placeSwept,
  placeTrodden,
  type GroundProp,
} from './groundProps.ts';
import { localFrustum } from './localFrustum.ts';
import { FRAME, bakeFar, packed, type RideFit } from './crowdBake.ts';
import type { RideLink } from './rideLink.ts';
import {
  castAvoiding,
  farUrl,
  hashUnit,
  modelIndex,
  nearUrl,
  residentModel,
} from './crowdCasting.ts';
import { usePlayerFirst } from '../../perf/playerFirst.ts';
import { CrowdNear, type NearCrowd, type NearSlot } from './CrowdNear.tsx';
import { chooseNear, type NearBands } from './nearTier.ts';
import { debugEnabled, perfStats } from '../../perf/stats.ts';
import { useProfile } from '../../state/profile.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { useRelief } from '../../perf/relief.ts';
import { umbrellaFor, umbrellaGeometry, umbrellaMaterial } from './umbrella.ts';
import { TalkBubbles, type SaidNow } from './TalkBubbles.tsx';
import { PROP_KINDS, gripProp, placeProp, propGeometry, propMaterial } from './crowdProps.ts';
import { kindBatch } from '../../render/kindBatch.ts';
import { useReleased } from '../landscape/useReleased.ts';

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
   * Draw people this far from the camera, and further, as the welded far
   * figure (`crowdBake.ts`, `FarLite`): a few hundred triangles each. Off
   * unless a place asks for it, so every other place draws as it did.
   */
  readonly lite?: { readonly fromMetres: number; readonly cell: number } | undefined;
  /**
   * The share of people under an umbrella, in the wet (`SLEET.umbrellaShare`);
   * left out or 0, nobody. One instanced mesh, one draw call (`umbrella.ts`).
   */
  readonly umbrellas?: number;
  /**
   * How high the ground is drawn at a point, where a place has kerbs
   * (`streetHeight`): only the drawing is raised, and the crowd still walks
   * on the flat. Left out, everybody stands at nought.
   */
  readonly groundAt?: GroundHeight | undefined;
  /** What a street sweeper sweeps up here. */
  readonly swept?: 'snow' | 'leaf';
  /** Raccoons on bikes, posed and drawn in the same far draw (`rideLink.ts`). */
  readonly ride?: RideLink | undefined;
}

/** The longest a place's door is kept shut for the people beside it, milliseconds. */
const DOOR_MS = 4_000;

/**
 * Keeps a place that is being got ready (`perf/WorldWarmUp.tsx`) waiting for
 * the full models of the people beside the lens, as one more file still on
 * its way: they are then there when the door opens, and nobody is seen to
 * arrive. It holds from the moment the crowd mounts, before a file of it has
 * been asked for. Calling what it returns says they are in.
 */
function useDoorHeld(): { current: (() => void) | null } {
  const settled = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const item = 'crowd: beside the lens';
    DefaultLoadingManager.itemStart(item);
    const done = (): void => {
      if (settled.current !== done) return;
      settled.current = null;
      window.clearTimeout(timer);
      DefaultLoadingManager.itemEnd(item);
    };
    const timer = window.setTimeout(done, DOOR_MS);
    settled.current = done;
    return done;
  }, []);
  return settled;
}

export function Crowd(props: CrowdProps): React.JSX.Element | null {
  // The player's own model is fetched first; see `perf/playerFirst.ts`.
  const go = usePlayerFirst();
  const settled = useDoorHeld();
  if (!go) return null;
  return (
    <ModelBoundary name="crowd">
      <CrowdDrawn {...props} settled={settled} />
    </ModelBoundary>
  );
}

const FAR_URLS = CROWD_MODEL_IDS.map(farUrl);

interface Viewer {
  readonly x: number;
  readonly z: number;
  readonly floorY?: number;
}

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

/**
 * How far off somebody counts as, when the full models are given out: a
 * resident is nearer than they are (`RESIDENT_NEARER`), but never near enough
 * to keep one from somebody who cannot be drawn without it.
 */
function askedFrom(person: CrowdPerson, fromLens: number): number {
  const { resident } = person;
  if (resident === undefined || fromLens <= NEAR_BANDS.close) return fromLens;
  const by = resident.gesture === null ? RESIDENT_NEARER.byM : RESIDENT_NEARER.reactingByM;
  return Math.max(NEAR_BANDS.close, fromLens - by);
}

interface Drawn {
  facing: number;
  phase: number;
  model: CrowdModelId;
  /** Where they are drawn this frame: see `giveWay`. */
  readonly at: { x: number; z: number };
  /** The top of the ground under them, eased over a kerb; undefined until they are first seen. */
  ground: number | undefined;
  /** How solid their far copy is (`farCopy.ts`); undefined until their first frame. */
  solid: number | undefined;
}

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
    const { talk, resident } = person;
    /* A resident speaking to you, or to nobody: over any conversation they are in. */
    if (resident !== undefined && resident.say !== null) {
      const { lookAt } = resident;
      out.set(person.id, {
        act: 'speak',
        look:
          lookAt === null ? person.facing : Math.atan2(lookAt.x - person.x, lookAt.z - person.z),
        speaking: true,
        text: resident.say,
        murmur: false,
        key: resident.sayKey,
      });
      continue;
    }
    if (talk === undefined) continue;
    seen.add(talk.id);
    if (!began.has(talk.id)) began.set(talk.id, now);
    const into = now - (began.get(talk.id) ?? now);
    const beat =
      talk.lines === undefined
        ? conversationBeat(talk.id, talk.members.length, into)
        : scriptedBeat(talk.lines, talk.members.length, into);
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
        : ((talk.lines ?? CONVERSATION.lines)[beat.line] ?? ''),
      murmur,
      key: `${talk.id}:${String(beat.turn)}`,
    });
  }
  for (const id of [...began.keys()]) if (!seen.has(id)) began.delete(id);
  return out;
}

/** Two bubbles closer than this across the screen would cover each other, pixels. */
const BUBBLE_APART_PX = 200;
const bubbleAt = new Vector3();

/** The bubbles to show: the speakers nearest the player, never more than the cap. */
function bubblesFor(
  visible: readonly {
    readonly person: CrowdPerson;
    readonly d: number;
    readonly info: Pick<Drawn, 'ground'>;
  }[],
  talking: ReadonlyMap<string, Said>,
  viewer: Viewer,
  camera: Camera,
  screenPx: number,
): readonly SaidNow[] {
  const out: (SaidNow & { d: number })[] = [];
  for (const { person, d, info } of visible) {
    const said = talking.get(person.id);
    if (said === undefined || !said.speaking || said.text === '') continue;
    if (d > CONVERSATION.bubbleNearM || floorGap(person, viewer) > STOREY_GAP_M) continue;
    out.push({
      key: said.key,
      x: person.x,
      y: (info.ground ?? 0) + FIGURE_HEIGHT_M * person.look.height + 0.25,
      z: person.z,
      text: said.text,
      murmur: said.murmur,
      /* Somebody speaking to you is read before anybody else on the street. */
      d: (person.resident?.gesture ?? null) === null ? d : d - CONVERSATION.bubbleNearM,
    });
  }
  /* Nearest first, and never one over another: the second speaker waits their turn to be read. */
  const shown: (SaidNow & { across: number })[] = [];
  for (const one of out.sort((a, b) => a.d - b.d)) {
    if (shown.length >= CONVERSATION.bubbleMax) break;
    const across = (bubbleAt.set(one.x, one.y, one.z).project(camera).x * screenPx) / 2;
    if (shown.some((other) => Math.abs(other.across - across) < BUBBLE_APART_PX)) continue;
    shown.push({ ...one, across });
  }
  return shown;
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
  groundAt,
  swept = 'leaf',
  settled,
}: CrowdProps & {
  readonly settled: { readonly current: (() => void) | null };
}): React.JSX.Element {
  const gltfs = useGLTF(FAR_URLS) as unknown as GLTF[];
  const liteCell = lite?.cell;
  const liteFrom = lite?.fromMetres ?? Infinity;
  /* The far draw keeps a slot for every rider the bikes can put out. */
  const farCapacity = capacity + (ride?.capacity ?? 0);
  const bake = useMemo(
    () => bakeFar(gltfs, CROWD_MODEL_IDS, farCapacity, liteCell),
    [gltfs, farCapacity, liteCell],
  );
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
  const watched = useMemo(() => debugEnabled(), []);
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
    const shapes = [
      ...PROP_KINDS.map((kind) => [kind, propGeometry(kind)] as const),
      ...GROUND_PROPS.map((kind) => [kind, groundGeometry(kind)] as const),
    ];
    const batch = kindBatch<Pastime | GroundProp>(shapes, material, capacity);
    for (const [, geometry] of shapes) geometry.dispose();
    /* A pile is its own snow, and cleared paving has none (`snowCover.ts`). */
    batch.mesh.userData.roomateNoSnow = true;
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
  const drawn = useRef(new Map<string, Drawn>());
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
      paws: Array.from({ length: crowdNear }, () => ({
        left: new Vector3(),
        right: new Vector3(),
      })),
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
    const s = scratch;
    localFrustum(camera, farMesh, s.frustum, s.view);
    const viewer = viewerRef.current;
    const people = peopleRef.current;
    const playerModel = playerModelRef.current;
    const roles = rolesRef.current;
    const seen = new Set<string>();
    const visible: { person: CrowdPerson; d: number; fromLens: number; info: Drawn }[] = [];
    lensIn(camera, farMesh, s.lens);

    for (const person of people) {
      if (visible.length >= capacity) break;
      seen.add(person.id);
      let info = drawn.current.get(person.id);
      if (info === undefined) {
        /* Nobody is cast as the raccoon already standing next to them. */
        const nearby = new Set<CrowdModelId>(playerModel === null ? [] : [playerModel]);
        for (const other of people) {
          if (other.id === person.id) continue;
          /* A resident's raccoon is theirs while the player is anywhere near them. */
          const own = residentModel(other.id);
          if (
            own !== null &&
            Math.hypot(other.x - viewer.x, other.z - viewer.z) <= RESIDENT_ROOM.ownFaceM
          ) {
            nearby.add(own);
          }
          const cast = drawn.current.get(other.id);
          if (cast === undefined) continue;
          if (Math.hypot(other.x - person.x, other.z - person.z) <= CROWD_LOD.castApartMetres) {
            nearby.add(cast.model);
          }
        }
        info = {
          facing: person.facing,
          phase: hashUnit(person.id) * CROWD_LOD.walkFrames,
          model:
            castRef?.current.get(person.id) ??
            residentModel(person.id) ??
            castAvoiding(person.id, roles.get(person.id), nearby),
          at: { x: person.x, z: person.z },
          solid: undefined,
          ground: undefined,
        };
        drawn.current.set(person.id, info);
      }
      info.facing +=
        shortestTurn(info.facing, person.facing) * (1 - Math.exp(-MOTION_LIFE.turnRate * delta));
      const height = FIGURE_HEIGHT_M * person.look.height;
      const gap = floorGap(person, viewer);
      giveWay(person.x, person.z, viewer, gap, info.at);
      s.sphere.center.set(info.at.x, (person.floorY ?? 0) + height / 2, info.at.z);
      s.sphere.radius = height / 2 + CROWD_LOD.cullMarginMetres;
      if (!s.frustum.intersectsSphere(s.sphere)) continue;
      const top = (person.floorY ?? 0) + (groundAt?.(info.at.x, info.at.z) ?? 0);
      info.ground = easedGround(info.ground, top, delta);
      visible.push({
        person,
        d: Math.hypot(person.x - viewer.x, person.z - viewer.z, gap),
        fromLens: s.lens.distanceTo(
          s.chest.set(info.at.x, (person.floorY ?? 0) + height / 2, info.at.z),
        ),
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
      visible.map(({ person, fromLens }) => ({ id: person.id, d: askedFrom(person, fromLens) })),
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
      const girth = person.look.girth;
      const seat = bake.seat[m] ?? 0.4;
      const ground = info.ground ?? 0;
      const y = bodyY(person, ground, seat * height);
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
          z: 0,
          facing: 0,
          speed: 0,
          activity: 'standing',
          height: 1,
          girth: 1,
          young: false,
          tint: new Color(),
          talk: null,
          lookYaw: null,
          pastime: null,
          resident: null,
          propSeconds: 0,
        };
        slot.id = person.id;
        slot.model = info.model;
        slot.x = info.at.x;
        slot.y = y;
        slot.z = info.at.z;
        slot.facing = info.facing;
        slot.speed = person.speed;
        slot.activity = person.activity;
        slot.height = height;
        slot.girth = girth;
        slot.young = person.look.kind.young === true;
        slot.tint.copy(s.colour);
        const said = talking.get(person.id);
        slot.talk = said?.act ?? null;
        const eye = person.resident?.lookAt ?? null;
        slot.lookYaw =
          eye !== null
            ? shortestTurn(info.facing, Math.atan2(eye.x - info.at.x, eye.z - info.at.z))
            : said === undefined
              ? null
              : shortestTurn(info.facing, said.look);
        slot.pastime = pastimeOf(person);
        slot.resident = person.resident ?? null;
        slot.propSeconds = state.clock.elapsedTime + hashUnit(person.id) * 3;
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
        if (person.activity === 'sitting') {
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
        s.position.set(info.at.x, y, info.at.z);
        s.scale.set(height * girth, height * breath, height * girth);
        s.matrix.compose(s.position, s.rotation, s.scale);
        const w = packed(blend, info.solid);
        if (liteMesh !== null && liteData !== null && fromLens >= liteFrom) {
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
        ground + GROUND_SHADOW.heightMetres,
        info.at.z - GROUND_SHADOW.offsetMetres,
      );
      const patch = GROUND_SHADOW.radiusMetres * girth * (height / FIGURE_HEIGHT_M / 1.3);
      s.scale.set(patch, 1, patch);
      s.matrix.compose(s.position, s.rotation, s.scale);
      shadeMesh.setMatrixAt(shadeCount, s.matrix);
      shadeCount += 1;

      /* Something in their hands: a phone, a coffee, the shopping, a broom. */
      const pastime = pastimeOf(person);
      const resident = person.resident ?? null;
      const swinging = resident === null || broomGoing(resident);
      if (pastime !== null) {
        placeProp(
          pastime,
          { x: info.at.x, y, z: info.at.z, facing: info.facing },
          height / FIGURE_HEIGHT_M,
          drawnNear,
          swinging ? state.clock.elapsedTime + hashUnit(person.id) * 3 : 0,
          s.matrix,
        );
        const paws = slotIndex === undefined ? undefined : near.paws[slotIndex];
        if (drawnNear && paws !== undefined) {
          /* The right paw is waving, or pointing at the pile, so the left has whatever it was. */
          const spare =
            resident?.gesture === 'wave' ||
            (pastime === 'sweeping' &&
              (resident?.gesture === 'object' || resident?.gesture === 'startle'));
          gripProp(pastime, spare ? { left: paws.left, right: paws.left } : paws, s.matrix);
        }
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

    saidRef.current = bubblesFor(shownNow, talking, viewer, camera, state.size.width);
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

    farMesh.count = farCount;
    farMesh.instanceMatrix.needsUpdate = true;
    if (farMesh.instanceColor !== null) farMesh.instanceColor.needsUpdate = true;
    bake.bakeAttribute.needsUpdate = true;
    if (liteMesh !== null && bake.lite !== null) {
      liteMesh.count = liteCount;
      liteMesh.instanceMatrix.needsUpdate = true;
      if (liteMesh.instanceColor !== null) liteMesh.instanceColor.needsUpdate = true;
      bake.lite.bakeAttribute.needsUpdate = true;
    }
    shadeMesh.count = shadeCount;
    shadeMesh.instanceMatrix.needsUpdate = true;
    /* What has been swept up, lying where it was swept whether its sweeper is in view or not. */
    for (const { resident } of people) {
      const pile = resident?.pile ?? null;
      if (pile === null) continue;
      const top = groundAt?.(pile.x, pile.z) ?? 0;
      if (swept === 'snow') hands.batch.put('snow-swept', placeSwept(pile, top, s.matrix));
      hands.batch.put(`${swept}-pile`, placePile(pile, top, pile.whole, s.matrix));
      if (pile.whole < 0.99)
        hands.batch.put(`${swept}-trodden`, placeTrodden(pile, top, pile.whole, s.matrix));
    }
    hands.batch.end();
    if (brollyMesh !== null) {
      brollyMesh.count = brollyCount;
      brollyMesh.instanceMatrix.needsUpdate = true;
      if (brollyMesh.instanceColor !== null) brollyMesh.instanceColor.needsUpdate = true;
    }
    perfStats.crowdNear = near.ready.filter((id) => id !== null).length;
    perfStats.crowdFar = farCount;
    if (watched)
      perfStats.residents = people.flatMap((person) =>
        person.resident === undefined
          ? []
          : [
              `${person.resident.id}:${person.resident.doing}:${person.resident.gesture ?? '-'}:${Math.hypot(person.x - viewer.x, person.z - viewer.z).toFixed(1)}`,
            ],
      );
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
