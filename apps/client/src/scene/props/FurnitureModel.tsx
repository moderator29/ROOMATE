/**
 * One piece of real furniture, drawn from its approved model in place of the
 * code-built parts (`furnitureModelFor`).
 *
 * The object's box in the content is the truth: the model is measured once,
 * then fitted to the footprint and height (or, for a plant or a lamp, scaled
 * evenly to the height and centred), stood on the object's elevation and
 * turned with it. So collision, anchors and verbs are untouched, and moving
 * a sofa in the content moves the model with it. The model's materials take
 * part in the cutaway, like every painted prop.
 */

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Group, type Material, Mesh, type Object3D, Vector3 } from 'three';
import { furnitureModelUrl, type FurnitureModel, type InteriorObjectDef } from '@roomate/content';
import { takeCutaway } from './materials.ts';

const DEG = Math.PI / 180;

/** Every material of a model, made cutaway-aware once, however many copies are drawn. */
const prepared = new WeakSet<Object3D>();

/**
 * Only a piece taller than this joins the cutaway. A sofa or a chair cut by
 * the camera's tube showed its hollow inside as dark broken folds; anything
 * this low never hides the player anyway.
 */
const CUT_ABOVE = 1.2;

function prepare(scene: Object3D, tall: boolean): void {
  if (prepared.has(scene)) return;
  prepared.add(scene);
  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const material: Material | Material[] = (child as Mesh).material;
    const list = Array.isArray(material) ? material : [material];
    if (tall) for (const material of list) takeCutaway(material);
  });
}

interface FurnitureModelProps {
  readonly object: InteriorObjectDef;
  readonly model: FurnitureModel;
}

export function FurnitureModelView({ object, model }: FurnitureModelProps): React.JSX.Element {
  const { scene } = useGLTF(furnitureModelUrl(model.asset));
  const placed = useMemo(() => {
    prepare(scene, object.height > CUT_ABOVE);
    const source = model.part === undefined ? scene : scene.getObjectByName(model.part);
    const copy = new Group();
    if (source !== undefined) copy.add(source.clone(true));
    copy.rotation.y = model.turn * DEG;
    copy.updateMatrixWorld(true);
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const scale =
      model.fit === 'box'
        ? new Vector3(
            object.width / Math.max(size.x, 1e-3),
            object.height / Math.max(size.y, 1e-3),
            object.depth / Math.max(size.z, 1e-3),
          )
        : new Vector3().setScalar(object.height / Math.max(size.y, 1e-3));
    return {
      copy,
      scale,
      offset: new Vector3(-centre.x * scale.x, -box.min.y * scale.y, -centre.z * scale.z),
    };
  }, [
    scene,
    object.height,
    model.part,
    model.turn,
    model.fit,
    object.width,
    object.height,
    object.depth,
  ]);

  return (
    <group
      name={object.id}
      position={[object.x, object.elevation ?? 0, object.z]}
      rotation={[0, object.rotation * DEG, 0]}
    >
      <group position={placed.offset} scale={placed.scale}>
        <primitive object={placed.copy} />
      </group>
    </group>
  );
}
