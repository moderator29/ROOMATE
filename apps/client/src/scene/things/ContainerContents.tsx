/**
 * What is actually inside a container, standing on its shelves.
 *
 * The founder, in his own words: *"open fridge it's like it didn't open
 * fridge the fridge don't feel real you get it open fridge supposed to show
 * little things inside the fridge like groceries take food etc"*. The door
 * swung and behind it was a solid white box with a glowing rectangle stuck
 * on the front of it. This is the half that was missing.
 *
 * It draws the **real stored lines**: the Chiller's own contents for the
 * fridge, the bag's put-away clothes for the wardrobe. Three jars in the
 * kitchen are three jars on the shelf; an empty chiller is an empty chiller;
 * take one and it leaves the shelf, because the shelf is only ever a view of
 * what is owned. `docs/FEEL.md` §2 and §10 together: a container that cannot
 * really show what is in it does not get a door that implies it can.
 *
 * Where each thing stands is `shelve()` in `packages/sim` — pure, so every
 * client lays the same shelf out the same way without a byte on the wire.
 * What each thing looks like is `thingParts`, the same six silhouettes the
 * raccoon carries in his paw, so a jar does not become a different object
 * the moment it is lifted off the board.
 *
 * **Cost.** The whole inside of a container merges by colour, the way the
 * flat's own furniture does, so a full fridge is a handful of draw calls
 * rather than one per tin. Nothing is drawn at all while the door is shut.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  CONTAINERS,
  PROPS,
  THING_SIZE,
  shapeFor,
  catalogueItem,
  type CavityDef,
  type ContainerDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { isKitchenItem, shelve, type Cavity, type ShelvableThing } from '@roomate/sim';
import { doorOpen } from '../../game/doorSwing.ts';
import { useThings } from '../../state/things.ts';
import { useCupboard } from '../../screens/larder/larderStore.ts';
import { box, composeMatrix, mergeParts, placeParts, type Part } from '../props/shapes.tsx';
import { materialFor } from '../props/materials.ts';
import { thingParts } from './thingParts.ts';

const DEG = Math.PI / 180;

/** How far open the leaf has to be before what is behind it is drawn. */
const AJAR = 0.02;

/**
 * The hollow inside an object, in metres, from the fractions the content
 * states. The opening is the whole front face: `inset` eats into the sides
 * and the back, which is where the carcass walls are.
 */
function cavityOf(object: InteriorObjectDef, def: CavityDef): Cavity {
  return {
    width: object.width * (1 - def.inset * 2),
    depth: object.depth * (1 - def.inset),
    floorY: object.height * def.floor,
    ceilingY: object.height * def.ceiling,
    shelves: def.shelves,
    boardThickness: def.boardThickness,
  };
}

/**
 * The lines a container holds, as things that can be stood on a board.
 *
 * Order is the caller's: the kitchen hands its lines over oldest first, so
 * what the game would have you eat first is what is at the front of the
 * shelf.
 */
function shelvableOf(lines: readonly { itemId: string; id: number; count: number }[]) {
  return lines.map<ShelvableThing>((line) => ({
    lineId: line.id,
    itemId: line.itemId,
    count: line.count,
    size: THING_SIZE[shapeFor(catalogueItem(line.itemId)?.category ?? 'oddment')],
  }));
}

export function ContainerContents({
  objects,
  chillerStock,
}: {
  /** The interior's own objects, so this draws nothing in a room with none. */
  readonly objects: readonly InteriorObjectDef[];
  /**
   * What is in the fridge, by catalogue id, in place of the player's own
   * larder: a staged scene stocks its fridge for the story it tells.
   */
  readonly chillerStock?: readonly string[];
}): React.JSX.Element {
  const larder = useCupboard('chiller');
  const chiller = useMemo(
    () =>
      chillerStock === undefined
        ? larder.map((entry) => entry.line)
        : chillerStock.map((itemId, index) => ({ itemId, id: -1 - index, count: 1 })),
    [chillerStock, larder],
  );
  const stored = useThings((s) => s.items);

  const wardrobe = useMemo(
    () =>
      stored
        .filter((line) => line.place === 'stored' && !isKitchenItem(line.itemId))
        .sort((a, b) => a.id - b.id),
    [stored],
  );

  const open = useMemo(
    () =>
      CONTAINERS.flatMap((container) => {
        const object = objects.find((entry) => entry.id === container.objectId);
        return object === undefined ? [] : [{ container, object }];
      }),
    [objects],
  );

  return (
    <group>
      {open.map(({ container, object }) => (
        <Inside
          key={container.objectId}
          container={container}
          object={object}
          lines={shelvableOf(container.stock === 'chiller' ? chiller : wardrobe)}
        />
      ))}
    </group>
  );
}

function Inside({
  container,
  object,
  lines,
}: {
  readonly container: ContainerDef;
  readonly object: InteriorObjectDef;
  readonly lines: readonly ShelvableThing[];
}): React.JSX.Element {
  const group = useRef<Group>(null);

  const merged = useMemo(() => {
    const cavity = cavityOf(object, container.cavity);
    const plan = shelve(lines, cavity);
    /*
     * The shelf lays itself out with its own +Z at the back of the bay; the
     * object's +Z is the face the door is on. So the two run opposite ways,
     * and the middle of the hollow sits half the back wall's thickness
     * behind the object's own middle.
     */
    const backWall = object.depth * container.cavity.inset;
    const parts: Part[] = plan.boards.map((board) =>
      box(
        PROPS.applianceShade,
        [0, board.y, backWall / 2],
        [board.width, board.thickness, board.depth],
      ),
    );
    if (container.lit) {
      // The cold glow, inside the hollow and against its back wall, where it
      // is seen only once the leaf has swung away from it.
      parts.push(
        box(
          PROPS.glowWarm,
          [0, (cavity.floorY + cavity.ceilingY) / 2, backWall - object.depth / 2 + 0.02],
          [cavity.width, cavity.ceilingY - cavity.floorY - 0.02, 0.02],
          { surface: 'glow' },
        ),
      );
    }

    const placed = placeParts(parts, composeMatrix([0, 0, 0], [0, 0, 0]));
    for (const thing of plan.things) {
      placed.push(
        ...placeParts(
          thingParts(thing.itemId),
          composeMatrix([thing.x, thing.y, backWall / 2 - thing.z], [0, thing.turn, 0]),
        ),
      );
    }
    return mergeParts(placed);
  }, [container, object, lines]);

  useEffect(() => () => merged.forEach((mesh) => mesh.geometry.dispose()), [merged]);

  useFrame(() => {
    const root = group.current;
    if (root) root.visible = doorOpen(container.objectId) > AJAR;
  });

  return (
    <group
      ref={group}
      visible={false}
      position={[object.x, object.elevation ?? 0, object.z]}
      rotation={[0, object.rotation * DEG, 0]}
    >
      {merged.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
          castShadow={mesh.surface === 'solid'}
          receiveShadow={mesh.surface === 'solid'}
        />
      ))}
    </group>
  );
}
