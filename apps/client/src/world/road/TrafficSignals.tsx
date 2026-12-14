/**
 * Traffic and pedestrian signals that work: every head shows `signalAt` for
 * its junction and approach group, the phase Lane 12's cars obey.
 *
 * Instanced: poles, mast arms, head housings with back plates, traffic
 * lenses and walking-figure lenses. A lens's colour is written only when its
 * junction changes phase, which is a few times a minute. Each lit lens is
 * also handed to the road as a small light (`signalRoadLights`), so a red
 * stands on the wet asphalt under it the way it does in the rain references.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { SIGNAL_HARDWARE as HW } from '@roomate/content';
import { signalAt, type Aspect, type WalkAspect } from '@roomate/sim';
import type { RoadLight } from './RoadKit.tsx';
import type { SignalPole } from './signalPoles.ts';

const POLE = new CylinderGeometry(1, 1, 1, 10);
POLE.translate(0, 0.5, 0);
const BOX = new BoxGeometry(1, 1, 1);
const LENS = new CylinderGeometry(1, 1, 1, 16);
LENS.rotateX(Math.PI / 2);
const STEEL = new MeshStandardMaterial({ color: '#3c4044', roughness: 0.45, metalness: 0.6 });
const HOUSING = new MeshStandardMaterial({ color: '#17191b', roughness: 0.6, metalness: 0.2 });

/** A walking or standing figure, white on clear, for the pedestrian lenses. */
function figure(walking: boolean): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineCap = 'round';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(32, 12, 6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(32, 20);
    g.lineTo(32, 38);
    if (walking) {
      g.moveTo(32, 38);
      g.lineTo(22, 56);
      g.moveTo(32, 38);
      g.lineTo(42, 54);
      g.moveTo(32, 24);
      g.lineTo(20, 34);
      g.moveTo(32, 24);
      g.lineTo(44, 32);
    } else {
      g.moveTo(29, 38);
      g.lineTo(29, 58);
      g.moveTo(35, 38);
      g.lineTo(35, 58);
      g.moveTo(32, 24);
      g.lineTo(25, 38);
      g.moveTo(32, 24);
      g.lineTo(39, 38);
    }
    g.stroke();
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const up = new Vector3(0, 1, 0);
const turn = (heading: number): Quaternion => new Quaternion().setFromAxisAngle(up, -heading);

/** Where a pole's traffic head hangs: on the pole, or at the end of its mast. */
function headAt(pole: SignalPole): Vector3 {
  if (pole.mastReach <= 0) return new Vector3(pole.at.x, 0.14 + HW.headY, pole.at.z);
  return new Vector3(
    pole.at.x + Math.cos(pole.across) * pole.mastReach,
    0.14 + HW.mast.height - HW.head.height / 2 - 0.1,
    pole.at.z + Math.sin(pole.across) * pole.mastReach,
  );
}

/** A point `forward` metres in front of a head and `rise` above its middle. */
function onFace(centre: Vector3, heading: number, forward: number, rise: number): Vector3 {
  return new Vector3(
    centre.x + Math.cos(heading) * forward,
    centre.y + rise,
    centre.z + Math.sin(heading) * forward,
  );
}

const ORDER: readonly Aspect[] = ['red', 'amber', 'green'];

export interface SignalState {
  readonly groups: readonly [Aspect, Aspect];
  readonly walk: WalkAspect;
}

/** The lit lenses of every pole as lights on the road. */
export function signalRoadLights(
  poles: readonly SignalPole[],
  states: ReadonlyMap<string, SignalState>,
  flashOn: boolean,
): readonly RoadLight[] {
  const out: RoadLight[] = [];
  for (const pole of poles) {
    const state = states.get(pole.nodeId);
    if (!state) continue;
    const aspect = state.groups[pole.group];
    const head = headAt(pole);
    const lens = onFace(
      head,
      pole.faces,
      HW.head.depth,
      (1 - ORDER.indexOf(aspect)) * HW.lens.step,
    );
    out.push({
      x: lens.x,
      y: lens.y,
      z: lens.z,
      colour: HW.colours[aspect],
      intensity: HW.glow.intensity,
      range: HW.glow.range,
      coneCos: null,
    });
    if (state.walk === 'walk' || (state.walk === 'flash' && flashOn)) {
      const w = onFace(
        new Vector3(pole.at.x, 0.14 + HW.walkY, pole.at.z),
        pole.across,
        HW.walkHead.depth,
        -0.1,
      );
      out.push({
        x: w.x,
        y: w.y,
        z: w.z,
        colour: HW.colours.walk,
        intensity: HW.glow.intensity * 0.5,
        range: HW.glow.range * 0.6,
        coneCos: null,
      });
    }
  }
  return out;
}

export function TrafficSignals({
  poles,
  seconds,
  lightsOut,
}: {
  readonly poles: readonly SignalPole[];
  /** Signal seconds now: `signalSeconds(clock)` in the game, a running count in a harness. */
  readonly seconds: () => number;
  /** Filled each frame with the lit lenses, for `useRoadLights`. */
  readonly lightsOut?: { current: readonly RoadLight[] };
}): React.JSX.Element {
  const poleMesh = useRef<InstancedMesh>(null);
  const armMesh = useRef<InstancedMesh>(null);
  const headMesh = useRef<InstancedMesh>(null);
  const plateMesh = useRef<InstancedMesh>(null);
  const lensMesh = useRef<InstancedMesh>(null);
  const walkMesh = useRef<InstancedMesh>(null);
  const waitMesh = useRef<InstancedMesh>(null);
  const lensMaterial = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const walkMaterial = useMemo(
    () => new MeshBasicMaterial({ map: figure(true), toneMapped: false }),
    [],
  );
  const waitMaterial = useMemo(
    () => new MeshBasicMaterial({ map: figure(false), toneMapped: false }),
    [],
  );
  const masts = useMemo(() => poles.filter((p) => p.mastReach > 0), [poles]);
  const nodes = useMemo(() => [...new Set(poles.map((p) => p.nodeId))], [poles]);
  const last = useRef('');

  useLayoutEffect(() => {
    const m = new Matrix4();
    const one = new Quaternion();
    poles.forEach((pole, i) => {
      const height = pole.mastReach > 0 ? HW.mast.height : HW.poleHeight;
      poleMesh.current?.setMatrixAt(
        i,
        m.compose(
          new Vector3(pole.at.x, 0.14, pole.at.z),
          one,
          new Vector3(HW.poleRadius, height, HW.poleRadius),
        ),
      );
      const head = headAt(pole);
      const q = turn(pole.faces);
      headMesh.current?.setMatrixAt(
        i,
        m.compose(head, q, new Vector3(HW.head.depth, HW.head.height, HW.head.width)),
      );
      plateMesh.current?.setMatrixAt(
        i,
        m.compose(
          onFace(head, pole.faces, -HW.head.depth / 2 - 0.01, 0),
          q,
          new Vector3(0.02, HW.backplate.height, HW.backplate.width),
        ),
      );
      ORDER.forEach((_, k) => {
        const lens = onFace(head, pole.faces, HW.head.depth / 2 + 0.01, (1 - k) * HW.lens.step);
        lensMesh.current?.setMatrixAt(
          i * 3 + k,
          m.compose(
            lens,
            turn(pole.faces + Math.PI / 2),
            new Vector3(HW.lens.radius, HW.lens.radius, 0.02),
          ),
        );
      });
      /* The walking-figure head faces across the crossing, below the traffic head. */
      const walkCentre = new Vector3(pole.at.x, 0.14 + HW.walkY, pole.at.z);
      const wq = turn(pole.across);
      headMesh.current?.setMatrixAt(
        poles.length + i,
        m.compose(
          onFace(walkCentre, pole.across, 0.12, 0),
          wq,
          new Vector3(HW.walkHead.depth, HW.walkHead.height, HW.walkHead.width),
        ),
      );
      const face = (rise: number): Vector3 =>
        onFace(walkCentre, pole.across, 0.12 + HW.walkHead.depth / 2 + 0.005, rise);
      const flat = new Quaternion().setFromAxisAngle(up, -pole.across + Math.PI / 2);
      waitMesh.current?.setMatrixAt(i, m.compose(face(0.11), flat, new Vector3(0.2, 0.2, 0.01)));
      walkMesh.current?.setMatrixAt(i, m.compose(face(-0.11), flat, new Vector3(0.2, 0.2, 0.01)));
    });
    masts.forEach((pole, i) => {
      armMesh.current?.setMatrixAt(
        i,
        m.compose(
          new Vector3(
            pole.at.x + (Math.cos(pole.across) * pole.mastReach) / 2,
            0.14 + HW.mast.height - 0.05,
            pole.at.z + (Math.sin(pole.across) * pole.mastReach) / 2,
          ),
          turn(pole.across),
          new Vector3(pole.mastReach + 0.2, 0.09, 0.09),
        ),
      );
    });
    for (const mesh of [poleMesh, armMesh, headMesh, plateMesh, lensMesh, walkMesh, waitMesh]) {
      if (!mesh.current) continue;
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
    last.current = '';
  }, [poles, masts]);

  const lit = useMemo(
    () => ({
      red: new Color(HW.colours.red),
      amber: new Color(HW.colours.amber),
      green: new Color(HW.colours.green),
      walk: new Color(HW.colours.walk),
      wait: new Color(HW.colours.wait),
    }),
    [],
  );

  useFrame(() => {
    const t = seconds();
    const states = new Map<string, SignalState>(nodes.map((id) => [id, signalAt(id, t)]));
    const flashOn = Math.floor(t * HW.flashHz * 2) % 2 === 0;
    if (lightsOut) lightsOut.current = signalRoadLights(poles, states, flashOn);
    const key =
      nodes
        .map((id) => {
          const s = states.get(id);
          return `${s?.groups.join('')}${s?.walk}`;
        })
        .join('|') + (flashOn ? 'f' : '');
    if (key === last.current) return;
    last.current = key;
    const c = new Color();
    poles.forEach((pole, i) => {
      const state = states.get(pole.nodeId);
      if (!state) return;
      ORDER.forEach((aspect, k) => {
        c.copy(lit[aspect]).multiplyScalar(state.groups[pole.group] === aspect ? 1.6 : HW.dim);
        lensMesh.current?.setColorAt(i * 3 + k, c);
      });
      const walking = state.walk === 'walk' || (state.walk === 'flash' && flashOn);
      walkMesh.current?.setColorAt(i, c.copy(lit.walk).multiplyScalar(walking ? 1.4 : HW.dim));
      waitMesh.current?.setColorAt(
        i,
        c.copy(lit.wait).multiplyScalar(state.walk === 'wait' ? 1.4 : HW.dim),
      );
    });
    for (const mesh of [lensMesh, walkMesh, waitMesh]) {
      if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    }
  });

  const n = poles.length;
  return (
    <group>
      <instancedMesh ref={poleMesh} args={[POLE, STEEL, n]} castShadow />
      {masts.length > 0 ? (
        <instancedMesh ref={armMesh} args={[BOX, STEEL, masts.length]} castShadow />
      ) : null}
      <instancedMesh ref={headMesh} args={[BOX, HOUSING, n * 2]} castShadow />
      <instancedMesh ref={plateMesh} args={[BOX, HOUSING, n]} />
      <instancedMesh ref={lensMesh} args={[LENS, lensMaterial, n * 3]} />
      <instancedMesh ref={waitMesh} args={[BOX, waitMaterial, n]} />
      <instancedMesh ref={walkMesh} args={[BOX, walkMaterial, n]} />
    </group>
  );
}
