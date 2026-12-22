/**
 * `Odd Ones Out`, the sculpture in the atrium (`SOCK_MOBILE`): forty-six
 * odd socks on wires, turning slowly as one, each swinging a little in its
 * own time. One mesh for the socks and one for the wires, and both move in
 * the shader or as a whole, so a frame writes two numbers.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { SOCK_MOBILE } from '@roomate/content';
import { hungSocks, sockGeometry } from './sockModel.ts';

const m = SOCK_MOBILE;
/** Where the wires are tied: the ring over the highest sock (`concourseModel.ts`). */
const TIED = m.high + 0.95;

function build(): {
  readonly socks: InstancedMesh;
  readonly wires: LineSegments;
  readonly time: { value: number };
  readonly dispose: () => void;
} {
  const time = { value: 0 };
  const knit = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  knit.onBeforeCompile = (shader) => {
    shader.uniforms['uTime'] = time;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        float own = instanceMatrix[3].x * 3.1 + instanceMatrix[3].y * 1.7;
        float swing = sin(uTime * 0.9 + own) * ${m.swing.toFixed(3)};
        float c = cos(swing), s = sin(swing);
        /* About the cuff, where the wire holds it; the toe trails a touch behind. */
        transformed.yz = mat2(c, s, -s, c) * transformed.yz;
        transformed.z += sin(uTime * 0.9 + own - 0.7) * 0.05 * transformed.x;
      }`,
    );
  };
  knit.customProgramCacheKey = () => 'mall-sock';
  const shape = sockGeometry();
  const hung = hungSocks();
  const socks = new InstancedMesh(shape, knit, hung.length);
  const at = new Matrix4();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const colour = new Color();
  const lines: number[] = [];
  hung.forEach((sock, i) => {
    turn.setFromAxisAngle(up, sock.turn);
    at.compose(
      new Vector3(sock.x, sock.y, sock.z),
      turn,
      new Vector3(sock.scale, sock.scale, sock.scale),
    );
    socks.setMatrixAt(i, at);
    socks.setColorAt(i, colour.set(sock.colour));
    lines.push(sock.x, sock.y, sock.z, sock.x, Math.max(TIED, sock.y), sock.z);
  });
  socks.castShadow = true;
  socks.computeBoundingSphere();
  const wire = new BufferGeometry();
  wire.setAttribute('position', new Float32BufferAttribute(lines, 3));
  const steel = new LineBasicMaterial({ color: '#4a4b4e', transparent: true, opacity: 0.55 });
  const wires = new LineSegments(wire, steel);
  return {
    socks,
    wires,
    time,
    dispose: () => {
      socks.dispose();
      shape.dispose();
      knit.dispose();
      wire.dispose();
      steel.dispose();
    },
  };
}

export function SockMobile(): React.JSX.Element {
  const built = useMemo(build, []);
  useEffect(() => built.dispose, [built]);
  const whole = useRef<Group>(null);
  useFrame(({ clock }) => {
    built.time.value = clock.elapsedTime;
    if (whole.current !== null)
      whole.current.rotation.y = (clock.elapsedTime / m.turnSeconds) * Math.PI * 2;
  });
  return (
    <group ref={whole} position={[m.x, 0, m.z]}>
      <primitive object={built.socks} />
      <primitive object={built.wires} />
    </group>
  );
}
