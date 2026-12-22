/**
 * Dev only: every food the cooking game can cut, one to a square. `?cuts`
 * draws all of them, `?cuts=carrot-bunch,white-onion` only those named.
 *
 * Behind, the load as it lies on the board with two slices off it. In front,
 * the thing as the shop sells it where it has a model, then a slice raw, one
 * golden, and one never turned: black below and raw on top.
 */

import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Group, Mesh, MeshStandardMaterial, OrthographicCamera } from 'three';
import { COOK_CUTS, buyable } from '@roomate/content';
import { cutMaterial, cutPicture } from '../games/cooking/cutLook.ts';
import { crownShape, cutShape, thickOf } from '../games/cooking/cutShapes.ts';
import { shopThing } from '../games/cooking/Shopping.tsx';
import { KITCHEN } from '../games/cooking/look.ts';

const CELL = { wide: 0.46, deep: 0.34 } as const;
const PITCH = 0.95;
/** Slices in a load, and where the two cuts come. */
const LONG = 5;
const CUTS = [0, 1, 2] as const;

/** One food, its square's middle at the origin. */
function square(itemId: string): Group {
  const group = new Group();
  const look = COOK_CUTS[itemId];
  if (look === undefined) return group;
  const picture = cutPicture(look);
  const thick = thickOf(look.form);
  const put = (from: number, to: number, below: number, above: number): Mesh => {
    const { material, heat } = cutMaterial(picture);
    [heat.below, heat.above, heat.oil] = [below, above, below > 0 ? 1 : 0];
    const mesh = new Mesh(cutShape(look.form, from, to, LONG), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const along = (middle: number): number => (LONG / 2 - middle) * KITCHEN.slice + 0.02;
  CUTS.forEach((from) => {
    const to = from === 2 ? LONG : from + 1;
    const lies = put(from, to, 0, 0);
    lies.position.set(along((from + to) / 2) + (2 - from) * 0.012, thick, -0.075);
    lies.rotation.z = from === 2 ? 0 : -0.18;
  });
  const crown = crownShape(itemId, look.form);
  if (crown !== null) {
    const top = new Mesh(crown, new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
    top.position.set(along(LONG), thick, -0.075);
    group.add(top);
  }
  const sold = shopThing(itemId, 0.13, 0.3);
  if (sold !== null) {
    sold.position.set(-0.145, 0, 0.065);
    group.add(sold);
  }
  [
    [0, 0, 0],
    [1, 0.95, 0.95],
    [2, 2.4, 0.1],
  ].forEach(([place = 0, below = 0, above = 0]) => {
    const stands = put(1, 2, below, above);
    stands.rotation.set(0, 0.5, Math.PI / 2, 'YXZ');
    stands.position.set(-0.02 + place * 0.098, KITCHEN.slice / 2, 0.075);
  });
  return group;
}

function Squares({
  ids,
  across,
  down,
}: {
  readonly ids: readonly string[];
  readonly across: number;
  readonly down: number;
}): React.JSX.Element {
  const all = useMemo(() => ids.map((id) => square(id)), [ids]);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const [w, h] = [(across * CELL.wide) / 2, (down * CELL.deep * Math.sin(PITCH)) / 2];
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h, near: 0.1, far: 20, zoom: 1 });
    camera.position.set(0, Math.sin(PITCH) * 8, Math.cos(PITCH) * 8);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, across, down]);
  return (
    <>
      {all.map((group, i) => (
        <group
          key={group.uuid}
          position={[
            ((i % across) - (across - 1) / 2) * CELL.wide,
            0,
            (Math.floor(i / across) - (down - 1) / 2) * CELL.deep,
          ]}
        >
          <primitive object={group} />
        </group>
      ))}
    </>
  );
}

export function CutSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const ids = useMemo(() => {
    const asked = (query.get('cuts') ?? '').split(',').filter((id) => id !== '');
    return asked.length > 0 ? asked : Object.keys(COOK_CUTS);
  }, [query]);
  const across = Number(query.get('across') ?? 6);
  const down = Math.ceil(ids.length / across);
  return (
    <div
      data-testid="cut-sheet"
      style={{
        position: 'relative',
        width: '100vw',
        aspectRatio: `${String(across * CELL.wide)} / ${String(down * CELL.deep * Math.sin(PITCH))}`,
        background: '#b9854f',
      }}
    >
      <Canvas orthographic shadows gl={{ antialias: true }}>
        <hemisphereLight args={['#fff3e4', '#8a8078', 1.3]} />
        <directionalLight
          position={[-2, 5, 2.5]}
          intensity={2.6}
          color="#ffeccd"
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-2}
          shadow-camera-right={2}
          shadow-camera-top={2}
          shadow-camera-bottom={-2}
          shadow-normalBias={0.004}
        />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#c9a274" roughness={0.9} />
        </mesh>
        <Squares ids={ids} across={across} down={down} />
      </Canvas>
      <ol
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${String(across)}, 1fr)`,
          gridAutoRows: '1fr',
          margin: 0,
          padding: 0,
          listStyle: 'none',
          color: '#1a1410',
          font: '600 15px system-ui',
        }}
      >
        {ids.map((id) => (
          <li key={id} style={{ padding: '4px 8px', outline: '1px solid #0002' }}>
            {buyable(id)?.name ?? id}
          </li>
        ))}
      </ol>
    </div>
  );
}
