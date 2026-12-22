/**
 * Traffic and pedestrian signals that work: every head shows `signalAt` for
 * its junction and approach group, the phase Lane 12's cars obey.
 *
 * The bodies (`signalHead.ts`) are merged with the street kit; the traffic
 * lenses and walking-figure lenses are instanced. A lens's colour is written only when its
 * junction changes phase, which is a few times a minute. Each lit lens is
 * also handed to the road as a small light (`signalRoadLights`), so a red
 * stands on the wet asphalt under it the way it does in the rain references.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CanvasTexture,
  InstancedBufferAttribute,
  Color,
  CircleGeometry,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type BufferGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { SIGNAL_HARDWARE as HW } from '@roomate/content';
import { signalAt, type Aspect, type JunctionSignal } from '@roomate/sim';
import type { RoadLight } from './RoadKit.tsx';
import { KIT_PAINTED, KIT_STEEL, type Part } from './StreetFurniture.tsx';
import type { SignalPole } from './signalPoles.ts';
import { buttonPieces, trafficHeadPieces, walkHeadPieces, type HeadPiece } from './signalHead.ts';

const POLE = new CylinderGeometry(1, 1, 1, 10);
POLE.translate(0, 0.5, 0);
const BOX = new BoxGeometry(1, 1, 1);
/* The lit face alone, looking out of the head: its back is inside the housing. */
const LENS = new CircleGeometry(1, 16);
LENS.rotateY(Math.PI);
LENS.translate(0, 0, -0.5);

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

/** Cells in the countdown atlas: blank, then the seconds 1 to 9. */
const DIGITS = 10;

/** The countdown's digits, white on clear, in one strip: cell 0 blank, cell n the figure n. */
function digitStrip(): CanvasTexture {
  const cell = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cell * DIGITS;
  canvas.height = cell;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#ffffff';
    g.font = `bold ${String(Math.round(cell * 0.8))}px "DejaVu Sans Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let n = 1; n < DIGITS; n += 1) g.fillText(String(n), n * cell + cell / 2, cell / 2 + 3);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A lit-lens material that reads its cell of the digit strip from an instance attribute. */
function countdownMaterial(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ map: digitStrip(), toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDigit;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\n  vMapUv.x = (vMapUv.x + aDigit) / ${DIGITS.toFixed(1)};`,
      );
  };
  return material;
}

/** The lenses a head lights for an aspect: red and amber together before green. */
export function litLenses(aspect: Aspect): readonly ('red' | 'amber' | 'green')[] {
  return aspect === 'redAmber' ? ['red', 'amber'] : [aspect];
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

const ORDER: readonly ('red' | 'amber' | 'green')[] = ['red', 'amber', 'green'];

export type SignalState = Pick<JunctionSignal, 'groups' | 'walk'> &
  Partial<Pick<JunctionSignal, 'countdown'>>;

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
    const head = headAt(pole);
    for (const aspect of litLenses(state.groups[pole.group])) {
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
    }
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

/**
 * The signals' bodies (poles, mast arms, housings, hoods, push buttons) in world
 * space, for the street kit to merge with its own steel and paint: they never
 * change, so they cost no draw calls of their own.
 */
export function signalBodyParts(poles: readonly SignalPole[]): readonly Part[] {
  const out: Part[] = [];
  const steelPart = (matrix: Matrix4, geometry: BufferGeometry): void => {
    out.push({ geometry, material: KIT_STEEL, local: matrix.clone() });
  };
  const stand = (pieces: readonly HeadPiece[], matrix: Matrix4): void => {
    const local = matrix.clone();
    for (const piece of pieces) out.push({ ...piece, material: KIT_PAINTED, local });
  };
  const traffic = trafficHeadPieces();
  const walking = walkHeadPieces();
  const button = buttonPieces();
  const whole = new Vector3(1, 1, 1);
  const m = new Matrix4();
  const one = new Quaternion();
  for (const pole of poles) {
    const height = pole.mastReach > 0 ? HW.mast.height : HW.poleHeight;
    steelPart(
      m.compose(
        new Vector3(pole.at.x, 0.14, pole.at.z),
        one,
        new Vector3(HW.poleRadius, height, HW.poleRadius),
      ),
      POLE,
    );
    const head = headAt(pole);
    stand(traffic, m.compose(head, turn(pole.faces), whole));
    const walkCentre = new Vector3(pole.at.x, 0.14 + HW.walkY, pole.at.z);
    stand(walking, m.compose(onFace(walkCentre, pole.across, 0.12, 0), turn(pole.across), whole));
    /* A foot collar, a cap, and the button on the pavement side of the pole. */
    steelPart(
      m.compose(new Vector3(pole.at.x, 0.14, pole.at.z), one, new Vector3(0.12, 0.16, 0.12)),
      POLE,
    );
    stand(
      button,
      m.compose(
        onFace(
          new Vector3(pole.at.x, 0.14 + HW.paint.buttonY, pole.at.z),
          pole.across + Math.PI,
          HW.poleRadius,
          0,
        ),
        turn(pole.across + Math.PI),
        whole,
      ),
    );
    if (pole.mastReach > 0) {
      steelPart(
        m.compose(
          new Vector3(
            pole.at.x + (Math.cos(pole.across) * pole.mastReach) / 2,
            0.14 + HW.mast.height - 0.05,
            pole.at.z + (Math.sin(pole.across) * pole.mastReach) / 2,
          ),
          turn(pole.across),
          new Vector3(pole.mastReach + 0.2, 0.09, 0.09),
        ),
        BOX,
      );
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
  const countMesh = useRef<InstancedMesh>(null);
  const countMaterial = useMemo(() => countdownMaterial(), []);
  /* Its own box, for the per-head digit attribute. */
  const countBox = useMemo(() => {
    const box = BOX.clone();
    box.setAttribute(
      'aDigit',
      new InstancedBufferAttribute(new Float32Array(Math.max(1, poles.length)), 1),
    );
    return box;
  }, [poles.length]);
  /* Where each countdown sits when it shows: over the standing figure, a hair proud of it. */
  const countAt = useRef<Matrix4[]>([]);
  const nodes = useMemo(() => [...new Set(poles.map((p) => p.nodeId))], [poles]);
  const last = useRef('');

  useLayoutEffect(() => {
    const m = new Matrix4();
    /* The bodies are merged with the street kit (`signalBodyParts`); only the lenses are here. */
    poles.forEach((pole, i) => {
      const head = headAt(pole);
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
      const face = (rise: number): Vector3 =>
        onFace(walkCentre, pole.across, 0.12 + HW.walkHead.depth / 2 + 0.005, rise);
      const flat = new Quaternion().setFromAxisAngle(up, -pole.across + Math.PI / 2);
      waitMesh.current?.setMatrixAt(i, m.compose(face(0.11), flat, new Vector3(0.2, 0.2, 0.01)));
      countAt.current[i] = new Matrix4().compose(
        onFace(walkCentre, pole.across, 0.12 + HW.walkHead.depth / 2 + 0.012, 0.11),
        flat,
        new Vector3(0.17, 0.17, 0.004),
      );
      countMesh.current?.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0));
      walkMesh.current?.setMatrixAt(i, m.compose(face(-0.11), flat, new Vector3(0.2, 0.2, 0.01)));
    });
    for (const mesh of [lensMesh, walkMesh, waitMesh]) {
      if (!mesh.current) continue;
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
    last.current = '';
  }, [poles]);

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
    const states = new Map<string, JunctionSignal>(nodes.map((id) => [id, signalAt(id, t)]));
    const flashOn = Math.floor(t * HW.flashHz * 2) % 2 === 0;
    if (lightsOut) lightsOut.current = signalRoadLights(poles, states, flashOn);
    const key =
      nodes
        .map((id) => {
          const s = states.get(id);
          return `${s?.groups.join('')}${s?.walk}${s?.countdown}`;
        })
        .join('|') + (flashOn ? 'f' : '');
    if (key === last.current) return;
    last.current = key;
    const c = new Color();
    const hidden = new Matrix4().makeScale(0, 0, 0);
    const digits = countBox.getAttribute('aDigit');
    poles.forEach((pole, i) => {
      const state = states.get(pole.nodeId);
      if (!state) return;
      const on = litLenses(state.groups[pole.group]);
      ORDER.forEach((aspect, k) => {
        c.copy(lit[aspect]).multiplyScalar(on.includes(aspect) ? 1.6 : HW.dim);
        lensMesh.current?.setColorAt(i * 3 + k, c);
      });
      /* The seconds left to cross, while the walking figure flashes. */
      const counting = state.walk === 'flash' && state.countdown > 0;
      countMesh.current?.setMatrixAt(i, counting ? (countAt.current[i] ?? hidden) : hidden);
      digits.setX(i, Math.min(DIGITS - 1, state.countdown));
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
    digits.needsUpdate = true;
    if (countMesh.current) countMesh.current.instanceMatrix.needsUpdate = true;
  });

  const n = poles.length;
  return (
    <group>
      <instancedMesh ref={lensMesh} args={[LENS, lensMaterial, n * 3]} />
      <instancedMesh ref={waitMesh} args={[BOX, waitMaterial, n]} />
      <instancedMesh ref={walkMesh} args={[BOX, walkMaterial, n]} />
      <instancedMesh ref={countMesh} args={[countBox, countMaterial, n]} frustumCulled={false} />
    </group>
  );
}
