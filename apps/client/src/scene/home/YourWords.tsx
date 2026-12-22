/**
 * What is written in your room, in your own hand: the name creation put on
 * the hall wall, now on your door, and what you wrote on your boxes. One
 * small sheet written on the spot, so all of it is one draw.
 */

import { useEffect, useMemo } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Matrix4,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {
  arrivalOf,
  STAGE_HOME,
  YOUR_NAME,
  type CharacterId,
  type InteriorObjectDef,
} from '@roomate/content';
import { useProfile } from '../../state/profile.ts';
import { signText } from '../studio/signLines.ts';

const { sign } = STAGE_HOME;
const SIZE = 1024;
/** Where each is written on the sheet, in its pixels. */
const ON_SHEET = {
  name: { left: 0, top: 0, width: 1024, height: 480 },
  box: { left: 0, top: 480, width: 512, height: 512 },
  socks: { left: 512, top: 480, width: 512, height: 512 },
} as const;
type Written = keyof typeof ON_SHEET;
const FACE = `'Mona Sans', system-ui, sans-serif`;
const MARKER = 'rgba(58, 34, 20, 0.86)';

function writeName(pen: CanvasRenderingContext2D, name: string): void {
  const { width, height } = ON_SHEET.name;
  pen.fillStyle = sign.paper;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = sign.ink;
  pen.font = `650 ${String(Math.round(height * 0.17))}px ${FACE}`;
  pen.fillText(sign.says, width / 2, height * 0.24);
  pen.font = `800 100px ${FACE}`;
  const { lines, size } = signText(
    name,
    width / height,
    (line) => pen.measureText(line).width / 100,
  );
  pen.font = `800 ${String(Math.round(size * height))}px ${FACE}`;
  lines.forEach((line, row) => {
    pen.fillText(line, width / 2, height * (0.63 + (row - (lines.length - 1) / 2) * size * 0.98));
  });
}

function writeBox(pen: CanvasRenderingContext2D, at: Written, words: readonly string[]): void {
  const { left, top, width, height } = ON_SHEET[at];
  pen.save();
  pen.translate(left + width / 2, top + height * 0.52);
  pen.rotate(-0.03);
  pen.fillStyle = MARKER;
  const size = Math.min(112, 92 + (words.length === 1 ? 20 : 0));
  pen.font = `800 ${String(size)}px ${FACE}`;
  words.forEach((word, row) => {
    pen.fillText(word, 0, (row - (words.length - 1) / 2) * size * 1.04, width * 0.88);
  });
  pen.restore();
}

function write(sheet: CanvasTexture, name: string, his: readonly string[]): void {
  const canvas = sheet.image;
  const pen = canvas.getContext('2d');
  if (pen === null) return;
  pen.clearRect(0, 0, SIZE, SIZE);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  writeName(pen, name === '' ? YOUR_NAME.unsigned : name);
  writeBox(pen, 'box', his);
  writeBox(pen, 'socks', ['SOCKS']);
  sheet.needsUpdate = true;
}

/** What is written on an object, how big, how high up its front and how far out. */
function writtenOn(o: InteriorObjectDef): {
  readonly at: Written;
  readonly size: readonly [number, number];
  readonly y: number;
  readonly out: number;
} | null {
  if (o.kit === 'loft/your-door')
    return { at: 'name', size: YOUR_NAME.size, y: YOUR_NAME.y, out: o.depth / 2 + YOUR_NAME.out };
  if (o.kit !== 'loft/moved-box' || o.id === 'loft-yours-plain') return null;
  const across = o.width * 0.94;
  return {
    at: o.id === 'loft-yours-socks' ? 'socks' : 'box',
    size: [across, across],
    y: o.height / 2,
    out: o.depth / 2 + 0.004,
  };
}

function wordsGeometry(objects: readonly InteriorObjectDef[]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const p = new Vector3();
  for (const o of objects) {
    const words = writtenOn(o);
    if (words === null) continue;
    const { left, top, width, height } = ON_SHEET[words.at];
    const stand = new Matrix4()
      .makeRotationY((o.rotation * Math.PI) / 180)
      .setPosition(o.x, o.elevation ?? 0, o.z);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      p.set((u - 0.5) * words.size[0], words.y + (v - 0.5) * words.size[1], words.out);
      p.applyMatrix4(stand);
      positions.push(p.x, p.y, p.z);
      p.set(0, 0, 1).transformDirection(stand);
      normals.push(p.x, p.y, p.z);
      uvs.push((left + u * width) / SIZE, 1 - (top + (1 - v) * height) / SIZE);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  return geometry;
}

export function YourWords({
  objects,
  characterId,
}: {
  readonly objects: readonly InteriorObjectDef[];
  /** Whose boxes they are, where it is not the player's own raccoon (a still). */
  readonly characterId?: CharacterId | undefined;
}): React.JSX.Element | null {
  const name = useProfile((state) => state.name);
  const own = useProfile((state) => state.characterId);
  const his = arrivalOf(characterId ?? own).boxSays;
  const wanted = objects.some((o) => writtenOn(o) !== null);
  const geometry = useMemo(() => wordsGeometry(objects), [objects]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const [sheet, material] = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return [
      texture,
      new MeshStandardMaterial({ map: texture, roughness: 0.92, transparent: true }),
    ] as const;
  }, []);
  useEffect(
    () => () => {
      sheet.dispose();
      material.dispose();
    },
    [sheet, material],
  );
  useEffect(() => {
    if (!wanted) return;
    write(sheet, name, his);
    /* The first writing may come before the typeface: written again once it is in. */
    void document.fonts.ready.then(() => write(sheet, name, his));
  }, [wanted, sheet, name, his]);
  if (!wanted) return null;
  return <mesh name="your-words" geometry={geometry} material={material} receiveShadow />;
}
