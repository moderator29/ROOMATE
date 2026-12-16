/**
 * The sign kit's sheet at `/rail.html?view=kit`: every pictogram, every tone
 * and every shape the kit builds, lit as they are in a place, so the kit can
 * be checked (and shown to the agents who sign the airport, the mall and the
 * street) in one still. A developer tool, not a screen in the game.
 */

import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping, Color } from 'three';
import { PICTOGRAMS, RIVERSIDE_CENTRAL, tailwayLine, type PlacedSign } from '@roomate/content';

const MOSS = tailwayLine('moss')?.colour ?? RIVERSIDE_CENTRAL.colours.trainStripe;
import { SignKit } from './SignKit.tsx';
import '../transit/harness.css';

const PICTO_ROW: PlacedSign[] = PICTOGRAMS.map((picto, i) => ({
  kind: 'wall',
  at: [-7.15 + (i % 12) * 1.3, 4.2 - Math.floor(i / 12) * 1.3, 0],
  size: [1.1, 1.1],
  face: { tone: 'platform', pictos: [picto] },
}));

const SHAPES: PlacedSign[] = [
  {
    kind: 'hanging',
    at: [-4.5, 1.6, 0],
    size: [3.2, 0.7],
    hangTo: 2.4,
    face: {
      tone: 'exit',
      badge: '2',
      pictos: ['exit'],
      label: 'Ring Road',
      sub: 'Way out',
      arrow: 'ahead',
    },
  },
  {
    kind: 'hanging',
    at: [-4.5, 0.6, 0],
    size: [3.2, 0.7],
    hangTo: 1.0,
    face: {
      tone: 'platform',
      badge: '3',
      badgeColour: MOSS,
      stripe: MOSS,
      label: 'Moss Line',
      sub: 'To Tower Quay and Harbour',
    },
  },
  {
    kind: 'blade',
    at: [-4.5, -0.4, 0],
    size: [3.2, 0.6],
    face: { tone: 'service', pictos: ['toilets', 'accessible'], label: 'Toilets', arrow: 'right' },
  },
  {
    kind: 'wall',
    at: [-4.5, -1.3, 0],
    size: [3.2, 0.6],
    face: { tone: 'street', label: 'Ring Road', sub: 'Riverside 1', pictos: ['walk'] },
  },
  {
    kind: 'totem',
    at: [0.3, -0.2, 0],
    size: [1.6, 2.9],
    face: {
      tone: 'exit',
      label: 'Way out',
      rows: [
        { badge: '1', label: 'Market Row', value: '160 m' },
        { badge: '2', label: 'Ring Road', value: '30 m' },
        { badge: '3', label: 'Taxis', value: '30 m' },
        { badge: '3', label: 'Bus station', value: '60 m' },
        { picto: 'lift', label: 'Lift', arrow: 'ahead' },
      ],
    },
  },
  {
    kind: 'wall',
    at: [4.6, 1.4, 0],
    size: [3.4, 0.7],
    face: {
      tone: 'platform',
      badge: 'B12',
      pictos: ['plane'],
      label: 'Gates B10 to B18',
      arrow: 'left',
    },
  },
  {
    kind: 'wall',
    at: [4.6, 0.5, 0],
    size: [3.4, 0.7],
    face: {
      tone: 'service',
      badge: 'C',
      pictos: ['checkIn'],
      label: 'Check-in 21 to 36',
      arrow: 'aheadRight',
    },
  },
  {
    kind: 'wall',
    at: [4.6, -0.4, 0],
    size: [3.4, 0.5],
    face: { tone: 'led', label: 'Next: Tower Quay', sub: 'Doors open this side' },
  },
  {
    kind: 'wall',
    at: [4.6, -1.3, 0],
    size: [3.4, 0.6],
    face: {
      tone: 'service',
      badge: 'L2',
      pictos: ['escalator', 'shop', 'coffee'],
      label: 'Level 2',
      sub: 'Food court',
    },
  },
];

export function KitSheet(): React.JSX.Element {
  return (
    <div className="harness">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.4, 11], fov: 50, near: 0.1, far: 100 }}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.9 }}
        onCreated={({ scene, camera }) => {
          scene.background = new Color(RIVERSIDE_CENTRAL.colours.stone);
          camera.lookAt(0, 1.4, 0);
        }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 6, 8]} intensity={1.6} />
        <SignKit signs={[...PICTO_ROW, ...SHAPES]} />
      </Canvas>
    </div>
  );
}
