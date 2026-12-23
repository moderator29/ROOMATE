/**
 * Everything static in the flat, drawn in as few calls as a phone can afford.
 *
 * Props, walls and floor all describe themselves as `Part`s. Those that never
 * move are baked into world space and merged by material, so a room of four
 * hundred boxes becomes about twenty draw calls. The few parts that do move —
 * a fridge door, a washing machine door, a television picture, a lamp — are
 * left out of the merge and given their own named group, so another system
 * can find and animate them:
 *
 *     scene.getObjectByName('fridge')?.getObjectByName('door')
 */

import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, type Camera, Matrix4 } from 'three';
import { ModelBoundary } from '../ModelBoundary.tsx';

import {
  isGoodsBay,
  isGoodsKind,
  LATE_DRESSING,
  PALETTE,
  swapColour,
  type FurnitureModel,
  type InteriorObjectDef,
  type MaterialSwap,
} from '@roomate/content';
import { laptopMoves } from '@roomate/sim';
import {
  composeMatrix,
  decal,
  geometryFor,
  paintParts,
  placeParts,
  type Part,
  type PlacedPart,
  type Surface,
  type Vec3,
} from './shapes.tsx';
import { materialFor, paintedMaterialFor, pieceDepthMaterial } from './materials.ts';
import { carriedBy, cutWithItsWall } from './wallMounts.ts';
import { PIECE_ATTRIBUTE, pieceSlot } from '../camera/pieceTable.ts';
import { BUILDERS } from './registry.ts';
import { standsHere, useWaiting, type BuiltPiece } from './waitsForItsTable.ts';
import { nextFor } from './nextFor.ts';
import { playerBody, playerFacing } from '../cameraView.ts';
import { shelvingParts } from './goodsShelving.ts';
import { GoodsComing } from './GoodsComing.tsx';
import { LateGoods } from './LateGoods.tsx';
import type { GoodsObject } from './goods/ShopGoods.tsx';
import { isAnimatable, modelInRoom } from './drawnAs.ts';
import { SlidingLaptop } from './SlidingLaptop.tsx';
import { FurnitureModelView } from './FurnitureModel.tsx';
import { DressLate, useDressingHere } from '../../perf/arriveLate.ts';
import { shareLeft } from '../../perf/arrivalShare.ts';
import { perfStats } from '../../perf/stats.ts';
import { expectPieces, pieceShown } from '../seatDrawn.ts';
import { stillCaster } from '../../render/stillCasters.ts';

const DEG = Math.PI / 180;
/** Footprint area, in square metres, that earns a prop a contact shadow. */
const SHADOW_AREA = 0.11;
/**
 * How tall a thing has to be before it is standing on the floor rather than
 * painted on it. A rug has plenty of footprint and casts nothing.
 */
const SHADOW_HEIGHT = 0.22;
/** Contact shadows are tinted with the shadow colour and never pure black. */
const SHADOW_OPACITY = 0.3;
/**
 * The contact shadow, as the founder's own living-room shot asks for it.
 *
 * It used to be the prop's own footprint, a hand's breadth wider, centred
 * underneath it — so for every solid thing in the flat the whole patch was
 * hidden by the thing casting it, and the sofa, the table and the plant all
 * read as floating a finger's width over the floor. A shadow is only ever
 * seen because it is *beside* what casts it.
 *
 * `LIGHTING.sun.position` puts the sun to the south-east, so the shade falls
 * to the north-west: minus X and minus Z. How far it reaches is a fraction
 * of the prop's own height, which is what a low sun does, and it is widened
 * rather than only moved so that a tall thin thing still has something under
 * it as well as behind it.
 */
const SHADOW_SPREAD = 1.3;
const SHADOW_REACH = 0.28;

/** Translucent patches on the floor: contact shadows and painted light. */
const isDecal = (surface: Surface): boolean => surface === 'soft' || surface === 'pool';

/**
 * Whether a surface takes shadows onto itself.
 *
 * Decals never do — they are painted light. Nor do leaves and curtain hems:
 * they are thin plates, tilted every which way, and their vertices are moved
 * by the sway in the shader, so the shadow map and the surface never quite
 * agree about where they are. The result is shadow acne — a regular grid of
 * dark pinpricks across every leaf in the flat, which is what the plants in
 * the first camera screenshots of this lane were covered in. They still cast
 * their own shadows; they only stop catching them.
 */
const takesShadow = (surface: Surface): boolean =>
  !isDecal(surface) && surface !== 'leaf' && surface !== 'glass' && surface !== 'pane';

/** What blocks the light. In a closed home that is everything but light itself, glass and the floor. */
const casts = (surface: Surface, closed: boolean): boolean =>
  surface === 'solid' ||
  /* A closed home's plants are many small leaves: their shade is `ObjectShades`' work. */
  (surface === 'leaf' && !closed) ||
  surface === 'gloss' ||
  (closed &&
    (surface === 'plaster' ||
      surface === 'old-brick' ||
      surface === 'timber' ||
      surface === 'cloth' ||
      surface === 'leather'));

const ORIGIN: Vec3 = [0, 0, 0];
const UNIT: Vec3 = [1, 1, 1];

const objectMatrix = (object: InteriorObjectDef) =>
  composeMatrix([object.x, object.elevation ?? 0, object.z], [0, object.rotation * DEG, 0]);

/** The soft patch of shade a prop standing on the floor drops beside itself. */
function contactShadow(object: InteriorObjectDef): Part | null {
  if ((object.elevation ?? 0) > 0.01) return null;
  if (object.height < SHADOW_HEIGHT) return null;
  if (object.width * object.depth < SHADOW_AREA) return null;

  /*
   * The offset is a world direction, and the part is placed in the object's
   * own space, so it is turned back through the object's rotation: a sofa
   * laid along the north wall and a sofa laid along the east wall both throw
   * their shade the same way across the room.
   */
  const reach = Math.min(object.height, 1.4) * SHADOW_REACH;
  const turn = -object.rotation * DEG;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // `objectMatrix` rotates local to world; this is that rotation run
  // backwards on the world offset (-reach, -reach).
  const x = -reach * (cos + sin);
  const z = reach * (sin - cos);
  return decal(
    PALETTE.shadow,
    [x, 0.011, z],
    [object.width * SHADOW_SPREAD, object.depth * SHADOW_SPREAD],
    { surface: 'soft', opacity: SHADOW_OPACITY },
  );
}

/** One animatable child group: a door, a screen, a lamp head. */
interface MovingNode {
  readonly node: string;
  readonly pivot: Vec3;
  readonly parts: readonly Part[];
}

/** An object that has at least one animatable child group. */
interface MovingObject {
  readonly objectId: string;
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly nodes: readonly MovingNode[];
  /** A laptop that comes to whoever sits down to it. */
  readonly slides: boolean;
  /** Its slot in the piece table, so its moving parts are cleared with it. */
  readonly piece: number;
}

/** An object drawn from its approved model, and what it stands on. */
interface Modelled {
  readonly object: InteriorObjectDef;
  readonly model: FurnitureModel;
}

export interface SceneryProps {
  readonly objects: readonly InteriorObjectDef[];
  /** Everything in the room, when `objects` is only some of it: what they may be standing on. */
  readonly among?: readonly InteriorObjectDef[];
  /** Parts already in world space: the floor slab and the ceilings. */
  readonly structure: readonly PlacedPart[];
  /**
   * Walls, already in world space: merged apart from the props, because they
   * are built again when one is cut for a directed camera.
   */
  readonly walls?: readonly PlacedPart[];
  /** The interior's recolouring (`swap.ts`). Every part goes through it. */
  readonly swap?: MaterialSwap;
  /**
   * Set where no camera cuts a way through the props, so their shadow never
   * changes and is kept between frames (`render/stillCasters.ts`).
   */
  readonly still?: boolean;
  /**
   * Every surface that has substance casts, walls and ceilings included: a
   * home on the home kit is lit through its windows and nowhere else.
   */
  readonly closed?: boolean;
  /**
   * The place lays its own feathered shades (`home/ObjectShades.tsx`), so none
   * here: this one is a plain square in one unlit colour, and by lamplight it
   * lay on the boards paler than they are.
   */
  readonly shaded?: boolean;
  /** Casts nothing: scenery beyond a window whose shade would never be seen, only drawn. */
  readonly lightless?: boolean;
  /**
   * Set for props seen from far off: each is drawn from its built parts,
   * merged with the rest, instead of from its own model.
   */
  readonly plain?: boolean;
  /**
   * The pieces he cannot see from where he comes in: on the first load their
   * models come a moment after him. Everything else is there when his door opens.
   */
  readonly behindDoors?: BehindDoors | undefined;
}

interface BehindDoors {
  readonly ids: ReadonlySet<string>;
  /** Whether he would see a piece come in, from where he is by then. */
  readonly inSight: (object: InteriorObjectDef, camera: Camera) => boolean;
}

const NO_SWAP: MaterialSwap = {};

/** A part in the interior's own colours. */
function swapped(part: Part, swap: MaterialSwap): Part {
  const colour = swapColour(swap, part.colour);
  return colour === part.colour ? part : { ...part, colour };
}

const NO_WALLS: readonly PlacedPart[] = [];

/** Whether a piece is drawn from a model that lands after the player is in. */
const comesLate = (object: InteriorObjectDef, behindDoors: BehindDoors | undefined): boolean =>
  behindDoors?.ids.has(object.id) === true &&
  !isGoodsKind(object.kind) &&
  modelInRoom(object, BUILDERS[object.kind](object)) !== undefined;

export function Scenery({
  objects,
  among = objects,
  structure,
  walls = NO_WALLS,
  swap = NO_SWAP,
  still = false,
  closed = false,
  shaded = closed,
  lightless = false,
  plain = false,
  behindDoors,
}: SceneryProps): React.JSX.Element {
  const goods = useMemo(
    () => objects.filter((object): object is GoodsObject => isGoodsKind(object.kind)),
    [objects],
  );
  const { merged, wallMeshes, moving, modelled, standing } = useMemo(() => {
    const placed: PlacedPart[] = structure.map((p) => ({ ...p, part: swapped(p.part, swap) }));
    /* A window or a door goes with its wall where one is cut, so it is merged with the walls. */
    const onWalls: PlacedPart[] = walls.map((p) => ({ ...p, part: swapped(p.part, swap) }));
    const byObject = new Map<string, MovingObject>();
    const under = carriedBy(among);
    /* The merged pieces, which wait for what they stand on (`waitsForItsTable.ts`). */
    const pieces: BuiltPiece[] = [];
    const real: Modelled[] = [];

    for (const object of objects) {
      const world = objectMatrix(object);
      const shadow = shaded ? null : contactShadow(object);
      if (isGoodsKind(object.kind)) {
        /* The shop's goods come after (`LateGoods`): their shelves and the shade under them are here. */
        const bare = isGoodsBay(object.kind) ? shelvingParts() : [];
        const parts = shadow === null ? bare : [...bare, shadow];
        placed.push(
          ...placeParts(
            parts.map((part) => swapped(part, swap)),
            world,
          ),
        );
        continue;
      }
      const build = BUILDERS[object.kind];
      const slides = laptopMoves({ objects: among }, object);
      const animatable = slides || isAnimatable(object);
      const built = build(object);
      /*
       * A kind with an approved model is drawn from it (`drawnAs.ts`), keeping
       * only its contact shadow and any light pool from the build.
       */
      const model = plain ? undefined : modelInRoom(object, built);
      if (model !== undefined) {
        real.push({ object, model });
        /* The model is the fitting; the warm pool it throws on the floor stays built. */
        const kept = built.filter((part) => part.surface === 'pool');
        for (const part of shadow ? [...kept, shadow] : kept) {
          placed.push({
            part: swapped(part, swap),
            piece: pieceSlot(object.id),
            matrix: world
              .clone()
              .multiply(composeMatrix(part.at, part.turn ?? ORIGIN, part.scale ?? UNIT)),
          });
        }
        continue;
      }
      const parts = (shadow ? [...built, shadow] : built).map((part) => swapped(part, swap));

      const hung = cutWithItsWall(object);
      const into = hung ? onWalls : placed;
      const piece = hung ? 0 : pieceSlot(object.id);
      if (piece > 0) pieces.push({ slot: piece, id: object.id, on: under.get(object.id) });
      for (const part of parts) {
        if (!part.node || !animatable) {
          into.push({
            part,
            piece,
            matrix: world
              .clone()
              .multiply(composeMatrix(part.at, part.turn ?? ORIGIN, part.scale ?? UNIT)),
          });
          continue;
        }
        const owner = byObject.get(object.id) ?? {
          objectId: object.id,
          position: [object.x, object.elevation ?? 0, object.z] as Vec3,
          rotation: [0, object.rotation * DEG, 0] as Vec3,
          nodes: [],
          slides,
          piece,
        };
        const found = owner.nodes.find((n) => n.node === part.node);
        const nodes = found
          ? owner.nodes.map((n) => (n.node === part.node ? { ...n, parts: [...n.parts, part] } : n))
          : [...owner.nodes, { node: part.node, pivot: part.pivot ?? ORIGIN, parts: [part] }];
        byObject.set(object.id, { ...owner, nodes });
      }
    }

    return {
      merged: paintParts(placed),
      wallMeshes: paintParts(onWalls),
      moving: [...byObject.values()],
      modelled: real,
      standing: pieces,
    };
  }, [objects, among, plain, structure, swap, walls, shaded]);

  const [atOnce, late] = useMemo(() => {
    const waits = ({ object }: Modelled): boolean => behindDoors?.ids.has(object.id) === true;
    return [modelled.filter((one) => !waits(one)), modelled.filter(waits)] as const;
  }, [modelled, behindDoors]);
  const waiting = useWaiting();
  useEffect(() => {
    const comes = plain ? [] : among.filter((object) => comesLate(object, behindDoors));
    return waiting.stand(standing, new Set(comes.map(({ id }) => id)));
  }, [waiting, standing, among, plain, behindDoors]);

  /* Nobody sits on one of these until it can be seen. */
  useLayoutEffect(() => expectPieces(modelled.map(({ object }) => object.id)), [modelled]);

  useEffect(() => () => merged.forEach((m) => m.geometry.dispose()), [merged]);
  useEffect(() => () => wallMeshes.forEach((m) => m.geometry.dispose()), [wallMeshes]);

  return (
    <group>
      {[
        ...merged.map((mesh) => ({ mesh, wall: false })),
        ...wallMeshes.map((mesh) => ({ mesh, wall: true })),
      ].map(({ mesh, wall }) => (
        <mesh
          key={`${wall ? 'wall|' : ''}${mesh.key}`}
          ref={still ? stillCaster : null}
          geometry={mesh.geometry}
          material={paintedMaterialFor(mesh.surface, mesh.opacity)}
          castShadow={!lightless && casts(mesh.surface, closed)}
          // The shadow waits, with the prop, for the table it stands on.
          customDepthMaterial={pieceDepthMaterial(mesh.surface === 'leaf')}
          receiveShadow={takesShadow(mesh.surface)}
          renderOrder={
            isDecal(mesh.surface) ? 2 : mesh.surface === 'glass' || mesh.surface === 'pane' ? 1 : 0
          }
        />
      ))}
      {/* Each model waits on its own file, so one slow download hides nothing else. */}
      {atOnce.map(({ object, model }) => (
        <ModelBoundary
          key={object.id}
          name={object.id}
          fade="once open"
          unseen
          onShown={() => pieceShown(object.id)}
        >
          <FurnitureModelView object={object} model={model} level={closed ? 1 : 0} />
        </ModelBoundary>
      ))}
      {goods.length > 0 && (
        <ModelBoundary name="the shop goods" fallback={<GoodsComing />} fade="once open">
          <LateGoods objects={goods} swap={swap} still={still} />
        </ModelBoundary>
      )}
      <LateDressing modelled={late} level={closed ? 1 : 0} inSight={behindDoors?.inSight} />
      {moving.map((object) => {
        const { objectId, position, rotation } = object;
        const nodes = (
          <>
            {object.nodes.map((node) => (
              <group key={node.node} name={node.node} position={node.pivot}>
                {OWN_MATERIAL_NODES.has(node.node) ? (
                  node.parts.map((part, index) => (
                    <PartMesh
                      key={`${node.node}-${index}`}
                      part={part}
                      pivot={node.pivot}
                      piece={object.piece}
                    />
                  ))
                ) : (
                  <NodeMeshes node={node} piece={object.piece} casts={!shaded} />
                )}
              </group>
            ))}
          </>
        );
        return object.slides ? (
          <SlidingLaptop key={objectId} id={objectId} position={position} rotation={rotation}>
            {nodes}
          </SlidingLaptop>
        ) : (
          <group key={objectId} name={objectId} position={position} rotation={rotation}>
            {nodes}
          </group>
        );
      })}
    </group>
  );
}

/** Nodes something lights part by part (`SceneLife` flickers the television's picture). */
const OWN_MATERIAL_NODES: ReadonlySet<string> = new Set(['screen']);

/**
 * Everything on one moving node, a mesh for each surface. The node moves as
 * a whole, so its parts need not be meshes of their own: the flat's 59 parts
 * were a draw call each in the picture and another in the shadow map.
 */
function NodeMeshes({
  node,
  piece,
  casts,
}: {
  readonly node: MovingNode;
  readonly piece: number;
  /** Not where the place lays shades of its own: a lid's shadow is inside its body's, and was a draw. */
  readonly casts: boolean;
}): React.JSX.Element {
  const meshes = useMemo(() => {
    const [x, y, z] = node.pivot;
    return paintParts(
      placeParts(node.parts, new Matrix4().makeTranslation(-x, -y, -z)).map((part) => ({
        ...part,
        piece,
      })),
    );
  }, [node, piece]);
  useEffect(() => () => meshes.forEach((m) => m.geometry.dispose()), [meshes]);
  return (
    <>
      {meshes.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={paintedMaterialFor(mesh.surface, mesh.opacity)}
          castShadow={casts && mesh.surface === 'solid'}
          customDepthMaterial={pieceDepthMaterial(mesh.surface === 'leaf')}
          receiveShadow={takesShadow(mesh.surface)}
          renderOrder={isDecal(mesh.surface) ? 2 : mesh.surface === 'glass' ? 1 : 0}
        />
      ))}
    </>
  );
}

function PartMesh({
  part,
  pivot,
  piece,
}: {
  readonly part: Part;
  readonly pivot: Vec3;
  readonly piece: number;
}): React.JSX.Element {
  const geometry = useMemo(() => {
    const shape = geometryFor(part.shape);
    const count = shape.getAttribute('position').count;
    shape.setAttribute(
      PIECE_ATTRIBUTE,
      new BufferAttribute(new Float32Array(count).fill(piece), 1),
    );
    return shape;
  }, [part.shape, piece]);
  const surface = part.surface ?? 'solid';
  // A moving part gets its own copy of the material: a flickering television
  // must not take every other painted light in the flat with it.
  const material = useMemo(() => {
    const shared = materialFor(surface, part.colour, part.opacity ?? 1);
    /* A clone leaves the shader hooks behind, and without them a cleared set keeps its picture. */
    const own = shared.clone();
    own.onBeforeCompile = shared.onBeforeCompile.bind(shared);
    own.customProgramCacheKey = shared.customProgramCacheKey.bind(shared);
    return own;
  }, [surface, part.colour, part.opacity]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[part.at[0] - pivot[0], part.at[1] - pivot[1], part.at[2] - pivot[2]]}
      rotation={part.turn ?? ORIGIN}
      scale={part.scale ?? UNIT}
      castShadow={surface === 'solid'}
      customDepthMaterial={pieceDepthMaterial(surface === 'leaf')}
      receiveShadow={takesShadow(surface)}
    />
  );
}

const landed = (): void => {
  perfStats.dressingIn += 1;
};

/** How many pieces are begun together: a file each, unpacked and mounted. */
const BEGUN_TOGETHER = 2;
const NONE: ReadonlySet<string> = new Set();

/**
 * What he could not see from where he came in, asked for once the door is
 * open (`LATE_DRESSING`). A couple at a time, the next one always the nearest
 * to him the way he is heading, and each is there the first moment he would
 * not see it come: all seventy-eight mounted at once were half a second in
 * which nothing moved.
 */
function LateDressing({
  modelled,
  level,
  inSight,
}: {
  readonly inSight: BehindDoors['inSight'] | undefined;
  readonly level: 0 | 1;
  readonly modelled: readonly Modelled[];
}): React.JSX.Element | null {
  const here = useDressingHere(LATE_DRESSING.afterSeconds);
  const arriving = useContext(DressLate);
  /* For the stills, which wait for the home to be dressed (`perf/stats.ts`). */
  useEffect(() => {
    perfStats.dressingDue = modelled.length;
    perfStats.dressingIn = 0;
  }, [modelled.length]);
  const [begun, setBegun] = useState<ReadonlySet<string>>(NONE);
  useFrame(({ gl }) => {
    if (!here || !arriving || !shareLeft(gl.info.render.frame)) return;
    const left = modelled.filter(({ object }) => !begun.has(object.id));
    if (left.length === 0) return;
    const next = nextFor(left, playerBody, playerFacing.radians).slice(0, BEGUN_TOGETHER);
    setBegun(new Set([...begun, ...next.map(({ object }) => object.id)]));
  });
  const drawn = arriving ? modelled.filter(({ object }) => begun.has(object.id)) : modelled;
  if (!here) return null;
  return (
    <>
      {drawn.map(({ object, model }) => (
        <LatePiece
          key={object.id}
          object={object}
          model={model}
          level={level}

          inSight={inSight}
        />
      ))}
    </>
  );
}

/** Kept as it is while the pieces after it are begun. */
const LatePiece = memo(function LatePiece({
  object,
  model,
  level,
  inSight,
}: Modelled & {
  readonly level: 0 | 1;
  readonly inSight: BehindDoors['inSight'] | undefined;
}): React.JSX.Element {
  const { id } = object;
  const sees = useCallback(
    (camera: Camera) => inSight?.(object, camera) === true,
    [inSight, object],
  );
  const cameIn = useRef<(() => void) | null>(null);
  const shown = useCallback(() => {
    landed();
    pieceShown(id);
    cameIn.current ??= standsHere(id);
  }, [id]);
  useEffect(
    () => () => {
      cameIn.current?.();
      cameIn.current = null;
    },
    [],
  );
  return (
    <ModelBoundary name={id} late unseen inSight={sees} onShown={shown}>
      <FurnitureModelView object={object} model={model} level={level} />
    </ModelBoundary>
  );
});
