/**
 * The furniture on Gull Point's beach (`beachLayout`): hired umbrellas over
 * pairs of loungers, towels, windbreaks, cool boxes and the walkways down
 * from the steps. Each shape is one instanced mesh, so the whole beach is a
 * dozen draw calls however many umbrellas it has.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { COAST_BEACH } from '@roomate/content';
import {
  canopyGeometry,
  coolerGeometry,
  loungerCushionGeometry,
  loungerFrameGeometry,
  poleGeometry,
  towelGeometry,
  walkwayGeometry,
  windbreakGeometry,
} from './beachGeometry.ts';
import { sandY, type BeachLayout, type Placed } from './beachLayout.ts';

const B = COAST_BEACH;
const COOLERS = ['#e0533f', '#2f6f8f', '#f2f0eb'] as const;

interface Batch {
  readonly key: string;
  readonly geometry: BufferGeometry;
  readonly material: MeshStandardMaterial;
  readonly items: readonly Placed[];
  /** Each item's colour, or none for the material's own. */
  readonly colours?: readonly string[];
  readonly castShadow?: boolean;
}

const M = new Matrix4();
const Q = new Quaternion();
const UP = new Vector3(0, 1, 0);
const P = new Vector3();
const S = new Vector3(1, 1, 1);
const C = new Color();

function Instanced({ batch }: { readonly batch: Batch }): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    batch.items.forEach((item, i) => {
      Q.setFromAxisAngle(UP, item.turn);
      M.compose(P.set(item.x, item.y, item.z), Q, S);
      mesh.setMatrixAt(i, M);
      const colours = batch.colours;
      if (colours !== undefined)
        mesh.setColorAt(i, C.set(colours[item.colour % colours.length] ?? '#ffffff'));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [batch]);
  if (batch.items.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[batch.geometry, batch.material, batch.items.length]}
      castShadow={batch.castShadow ?? true}
      receiveShadow
      frustumCulled={false}
    />
  );
}

function fabric(colour = '#ffffff'): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: colour,
    roughness: 0.86,
    metalness: 0,
    side: DoubleSide,
  });
}

/** Walkway runs follow the sand down from the steps in short sections. */
function walkwaySections(walkways: readonly Placed[]): Placed[] {
  const out: Placed[] = [];
  for (const w of walkways) {
    for (let d = 1; d < B.walkwayLength; d += 2) {
      const z = w.z + B.walkwayLength / 2 - d;
      out.push({ x: w.x, y: sandY(w.x, z) + 0.01, z, turn: 0, colour: 0 });
    }
  }
  return out;
}

export function BeachFurniture({
  layout,
  lean,
}: {
  readonly layout: BeachLayout;
  /** The phone's shapes (`COAST_DETAIL`): the same things in the same places. */
  readonly lean: boolean;
}): React.JSX.Element {
  const batches = useMemo<readonly Batch[]>(() => {
    const white = fabric('#f6f3ec');
    const wood = new MeshStandardMaterial({ color: '#b98e66', roughness: 0.72 });
    const pole = new MeshStandardMaterial({ color: '#e9e2d4', roughness: 0.55 });
    const deck = new MeshStandardMaterial({ color: '#a77d58', roughness: 0.8 });
    const plastic = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    const lifted = (items: readonly Placed[], dy: number): Placed[] =>
      items.map((i) => ({ ...i, y: i.y + dy }));
    return [
      {
        key: 'canopy-white',
        geometry: canopyGeometry(0, lean),
        material: white,
        items: layout.umbrellas,
      },
      {
        key: 'canopy-colour',
        geometry: canopyGeometry(1, lean),
        material: fabric(),
        items: layout.umbrellas,
        colours: B.umbrellas,
      },
      { key: 'pole', geometry: poleGeometry(lean), material: pole, items: layout.umbrellas },
      {
        key: 'lounger',
        geometry: loungerFrameGeometry(lean),
        material: wood,
        items: layout.loungers,
      },
      {
        key: 'cushion',
        geometry: loungerCushionGeometry(),
        material: fabric(),
        items: layout.loungers,
        colours: B.cushions,
      },
      {
        key: 'towel',
        geometry: towelGeometry(0),
        material: fabric(),
        items: lifted(layout.towels, 0.01),
        colours: B.towelColours,
        castShadow: false,
      },
      {
        key: 'towel-stripe',
        geometry: towelGeometry(1),
        material: white,
        items: lifted(layout.towels, 0.01),
        castShadow: false,
      },
      {
        key: 'windbreak',
        geometry: windbreakGeometry(0),
        material: fabric(),
        items: layout.windbreaks,
        colours: B.umbrellas,
      },
      {
        key: 'windbreak-poles',
        geometry: windbreakGeometry(1),
        material: wood,
        items: layout.windbreaks,
      },
      {
        key: 'cooler',
        geometry: coolerGeometry(),
        material: plastic,
        items: layout.coolers,
        colours: COOLERS,
      },
      {
        key: 'walkway',
        geometry: walkwayGeometry(2),
        material: deck,
        items: walkwaySections(layout.walkways),
        castShadow: false,
      },
    ];
  }, [layout, lean]);
  useEffect(
    () => () => {
      for (const b of batches) b.geometry.dispose();
      new Set(batches.map((b) => b.material)).forEach((m) => m.dispose());
    },
    [batches],
  );
  return (
    <group name="coast-beach-furniture">
      {batches.map((batch) => (
        <Instanced key={batch.key} batch={batch} />
      ))}
    </group>
  );
}
