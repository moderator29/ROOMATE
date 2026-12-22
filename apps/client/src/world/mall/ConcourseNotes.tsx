/**
 * The writing on the ground floor's own furniture: the stalls' boards, the
 * bin's plaque and the sculpture's. Painted once into one small atlas and
 * drawn as one mesh.
 */

import { useEffect, useMemo } from 'react';
import {
  type BufferGeometry,
  CanvasTexture,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CONCOURSE_NOTES,
  CONCOURSE_STALLS,
  DOUGHNUT_SHRINE,
  LONG_QUEUE,
  MALL_ESCALATORS,
  ORIGINAL_BIN,
  SHOPFRONT_Z,
  STALL_SIZE,
  mallLevelY,
} from '@roomate/content';

const CELL_W = 640;
const CELL_H = 150;

interface Note {
  readonly name: string;
  readonly line: string;
  readonly ground: string;
  readonly ink: string;
  /** Its faces: middle, size, the way it looks and how far it leans back. */
  readonly faces: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly width: number;
    readonly turn: number;
    readonly lean: number;
  }[];
}

const BRASS = { ground: '#caa257', ink: '#2a2115' } as const;

function notes(): readonly Note[] {
  const bin = ORIGINAL_BIN;
  const queue = LONG_QUEUE;
  const shrine = DOUGHNUT_SHRINE;
  const foot = MALL_ESCALATORS[0]?.x ?? -21.5;
  return [
    ...CONCOURSE_STALLS.map((stall) => ({
      name: stall.name,
      line: stall.line,
      ground: '#23262a',
      ink: '#fbf1dc',
      faces: [0, Math.PI].map((turn) => ({
        x: stall.x,
        y: STALL_SIZE.awning + 0.62,
        z: stall.z + (turn === 0 ? 0.045 : -0.045),
        width: STALL_SIZE.width * 0.9,
        turn,
        lean: 0,
      })),
    })),
    {
      ...CONCOURSE_NOTES.bin,
      ...BRASS,
      faces: [
        {
          x: bin.x - bin.rope - 0.36,
          y: 0.84,
          z: bin.z - 0.45,
          width: 0.86,
          turn: -Math.PI / 2,
          lean: -0.5,
        },
      ],
    },
    {
      ...CONCOURSE_NOTES.socks,
      ...BRASS,
      faces: [{ x: foot - 0.95, y: 0.92, z: 0, width: 1.3, turn: -Math.PI / 2, lean: -0.25 }],
    },
    {
      ...queue.sign,
      ground: '#23405e',
      ink: '#fbf1dc',
      faces: [0, Math.PI].map((side) => ({
        x: queue.x0 - 0.3 + (side === 0 ? -0.02 : 0.02),
        y: mallLevelY('l1') + 1.45,
        z: queue.z0 + 0.1,
        width: 1.25,
        turn: -Math.PI / 2 + side,
        lean: 0,
      })),
    },
    {
      ...queue.shutter,
      ground: '#23262a',
      ink: '#ffd98a',
      faces: [
        {
          x: (queue.x0 + queue.x1) / 2,
          y: mallLevelY('l1') + 1.9,
          z: SHOPFRONT_Z - 0.16,
          width: 2.5,
          turn: Math.PI,
          lean: 0,
        },
      ],
    },
    {
      ...shrine.note,
      ...BRASS,
      faces: [
        {
          x: shrine.x - shrine.tape - 0.02,
          y: mallLevelY('l2') + 0.42,
          z: shrine.z,
          width: 1.5,
          turn: -Math.PI / 2,
          lean: -0.2,
        },
      ],
    },
  ];
}

function paint(all: readonly Note[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W;
  canvas.height = CELL_H * all.length;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const context = canvas.getContext('2d');
  if (context === null) return texture;
  const family = getComputedStyle(document.body).fontFamily;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  all.forEach((note, i) => {
    const top = i * CELL_H;
    context.fillStyle = note.ground;
    context.fillRect(0, top, CELL_W, CELL_H);
    context.fillStyle = note.ink;
    context.font = `800 62px ${family}`;
    context.fillText(note.name, CELL_W / 2, top + 56, CELL_W - 40);
    context.font = `600 31px ${family}`;
    context.fillText(note.line, CELL_W / 2, top + 113, CELL_W - 40);
  });
  return texture;
}

function boards(all: readonly Note[]): BufferGeometry | null {
  const quads = all.flatMap((note, i) =>
    note.faces.map((face) => {
      const quad = new PlaneGeometry(face.width, (face.width * CELL_H) / CELL_W);
      const uv = quad.getAttribute('uv');
      for (let k = 0; k < uv.count; k += 1) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / all.length);
      quad.rotateX(face.lean);
      quad.rotateY(face.turn);
      quad.translate(face.x, face.y, face.z);
      return quad;
    }),
  );
  const merged = mergeGeometries(quads, false);
  for (const quad of quads) quad.dispose();
  return merged;
}

export function ConcourseNotes(): React.JSX.Element | null {
  const built = useMemo(() => {
    const all = notes();
    const map = paint(all);
    const material = new MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.55,
    });
    return { map, material, geometry: boards(all) };
  }, []);
  useEffect(
    () => () => {
      built.map.dispose();
      built.material.dispose();
      built.geometry?.dispose();
    },
    [built],
  );
  if (built.geometry === null) return null;
  return <mesh geometry={built.geometry} material={built.material} />;
}
