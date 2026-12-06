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

import { useEffect, useMemo } from 'react';

import { PALETTE, type InteriorObjectDef } from '@roomate/content';
import {
  composeMatrix,
  decal,
  geometryFor,
  mergeParts,
  type Part,
  type PlacedPart,
  type Surface,
  type Vec3,
} from './shapes.tsx';
import { cutDepthMaterial, materialFor } from './materials.ts';
import { BUILDERS } from './registry.ts';

const DEG = Math.PI / 180;
/** Footprint area, in square metres, that earns a prop a contact shadow. */
const SHADOW_AREA = 0.16;
/** Contact shadows are tinted with the shadow colour and never pure black. */
const SHADOW_OPACITY = 0.26;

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
const takesShadow = (surface: Surface): boolean => !isDecal(surface) && surface !== 'leaf';

const ORIGIN: Vec3 = [0, 0, 0];
const UNIT: Vec3 = [1, 1, 1];

const objectMatrix = (object: InteriorObjectDef) =>
  composeMatrix([object.x, object.elevation ?? 0, object.z], [0, object.rotation * DEG, 0]);

/** The soft patch of shade a solid prop drops on the floor it stands on. */
function contactShadow(object: InteriorObjectDef): Part | null {
  if (!object.solid || (object.elevation ?? 0) > 0.01) return null;
  const area = object.width * object.depth;
  if (area < SHADOW_AREA) return null;
  return decal(PALETTE.shadow, [0, 0.011, 0.04], [object.width * 1.12, object.depth * 1.12], {
    surface: 'soft',
    opacity: SHADOW_OPACITY,
  });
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
}

export interface SceneryProps {
  readonly objects: readonly InteriorObjectDef[];
  /** Parts already in world space: the floor slab and the walls. */
  readonly structure: readonly PlacedPart[];
}

export function Scenery({ objects, structure }: SceneryProps): React.JSX.Element {
  const { merged, moving } = useMemo(() => {
    const placed: PlacedPart[] = [...structure];
    const byObject = new Map<string, MovingObject>();

    for (const object of objects) {
      const build = BUILDERS[object.kind];
      const world = objectMatrix(object);
      const shadow = contactShadow(object);
      const parts = shadow ? [...build(object), shadow] : build(object);

      // Only a prop a player can act on keeps its moving parts out of the
      // merge. A bedside lamp nobody can switch on is a mesh like any other.
      const animatable = (object.verbs?.length ?? 0) > 0;
      for (const part of parts) {
        if (!part.node || !animatable) {
          placed.push({
            part,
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
        };
        const found = owner.nodes.find((n) => n.node === part.node);
        const nodes = found
          ? owner.nodes.map((n) => (n.node === part.node ? { ...n, parts: [...n.parts, part] } : n))
          : [...owner.nodes, { node: part.node, pivot: part.pivot ?? ORIGIN, parts: [part] }];
        byObject.set(object.id, { ...owner, nodes });
      }
    }

    return { merged: mergeParts(placed), moving: [...byObject.values()] };
  }, [objects, structure]);

  useEffect(() => () => merged.forEach((m) => m.geometry.dispose()), [merged]);

  return (
    <group>
      {merged.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
          castShadow={mesh.surface === 'solid' || mesh.surface === 'leaf'}
          // The shadow has to dissolve with the prop, or the player stands
          // in the shade of a wardrobe the camera has cleared away.
          customDepthMaterial={cutDepthMaterial(mesh.surface === 'leaf')}
          receiveShadow={takesShadow(mesh.surface)}
          renderOrder={isDecal(mesh.surface) ? 2 : 0}
        />
      ))}
      {moving.map((object) => (
        <group
          key={object.objectId}
          name={object.objectId}
          position={object.position}
          rotation={object.rotation}
        >
          {object.nodes.map((node) => (
            <group key={node.node} name={node.node} position={node.pivot}>
              {node.parts.map((part, index) => (
                <PartMesh key={`${node.node}-${index}`} part={part} pivot={node.pivot} />
              ))}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function PartMesh({
  part,
  pivot,
}: {
  readonly part: Part;
  readonly pivot: Vec3;
}): React.JSX.Element {
  const geometry = useMemo(() => geometryFor(part.shape), [part.shape]);
  const surface = part.surface ?? 'solid';
  // A moving part gets its own copy of the material: a flickering television
  // must not take every other painted light in the flat with it.
  const material = useMemo(
    () => materialFor(surface, part.colour, part.opacity ?? 1).clone(),
    [surface, part.colour, part.opacity],
  );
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
      customDepthMaterial={cutDepthMaterial(surface === 'leaf')}
      receiveShadow={takesShadow(surface)}
    />
  );
}
