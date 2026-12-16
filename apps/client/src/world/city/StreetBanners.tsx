/**
 * The city's banners and advertising (`bannerPlan.ts`, `STREET_BANNERS`),
 * drawn in a handful of calls whatever their number: the cloth banners in
 * one mesh that sways in the plants' own wind, the lit panels in another,
 * the brackets and frames in one instanced box, the lit edge strips in
 * another and the wires as lines. All faces share one painted atlas.
 *
 * Light: cloth is lit by the scene and picks up a little light of its own
 * after dark (the lamps it hangs under); lit panels burn softly by day and
 * come up with the street lights, held below white so the words still read.
 */

import { useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { STREET_BANNERS } from '@roomate/content';
import type { AtlasRect } from './facadeSignTextures.ts';
import { artFormats, type BannerFace, type BannerPiece, type BannerPlan } from './bannerPlan.ts';
import { paintBanners } from './bannerTextures.ts';
import { PLANT_WIND } from '../landscape/windMaterial.ts';

/** How many straight pieces draw one sagging wire. */
const WIRE_PIECES = 12;

/**
 * Faces as one geometry. `aSway`: the face's normal in the ground plane and
 * how far this vertex swings (its free bottom edge swings, its top does not).
 */
export function faceGeometry(
  faces: readonly BannerFace[],
  rectOf: (face: BannerFace) => AtlasRect | undefined,
): BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const sway: number[] = [];
  const index: number[] = [];
  for (const face of faces) {
    const rect = rectOf(face);
    if (rect === undefined) continue;
    const turns = face.twoSided ? [0, Math.PI] : [0];
    for (const turn of turns) {
      const angle = face.rotationY + turn;
      const nx = Math.sin(angle);
      const nz = Math.cos(angle);
      const rx = Math.cos(angle);
      const rz = -Math.sin(angle);
      /* The two sides a centimetre apart, so neither shows through the other. */
      const off = face.twoSided ? 0.006 : 0;
      const start = position.length / 3;
      const corners: readonly (readonly [number, number, number, number, number])[] = [
        [-0.5, -0.5, rect.u0, rect.v0, 1],
        [0.5, -0.5, rect.u1, rect.v0, 1],
        [0.5, 0.5, rect.u1, rect.v1, 0],
        [-0.5, 0.5, rect.u0, rect.v1, 0],
      ];
      for (const [a, b, u, v, free] of corners) {
        position.push(
          face.x + rx * a * face.width + nx * off,
          face.y + b * face.height,
          face.z + rz * a * face.width + nz * off,
        );
        uv.push(u, v);
        sway.push(nx, nz, face.sway * free);
      }
      index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setAttribute('aSway', new BufferAttribute(new Float32Array(sway), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Cloth moves in the plants' wind: the free edge swings to and fro across the face. */
function addSway(shader: WebGLProgramParametersWithUniforms): void {
  shader.uniforms['uTime'] = PLANT_WIND.uTime;
  shader.uniforms['uWind'] = PLANT_WIND.uWind;
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute vec3 aSway;\nuniform float uTime;\nuniform float uWind;',
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float bannerPhase = position.x * 0.41 + position.z * 0.29;
float bannerSwing = sin( uTime * 1.7 + bannerPhase ) * 0.7 + sin( uTime * 3.1 + bannerPhase * 1.3 ) * 0.3;
transformed.xz += aSway.xy * aSway.z * ( 0.4 + uWind ) * bannerSwing;`,
    );
}

function piecesMesh(pieces: readonly BannerPiece[], colour: string, lit: boolean): InstancedMesh {
  const material = lit
    ? new MeshBasicMaterial({ color: new Color(colour) })
    : new MeshLambertMaterial({ color: new Color(colour) });
  material.userData.roomateSnow = lit;
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, Math.max(1, pieces.length));
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const p = new Vector3();
  const s = new Vector3();
  pieces.forEach((piece, i) => {
    q.setFromAxisAngle(up, piece.rotationY);
    p.set(piece.x, piece.y, piece.z);
    s.set(piece.sx, piece.sy, piece.sz);
    mesh.setMatrixAt(i, m.compose(p, q, s));
  });
  if (lit) {
    const tone = new Color();
    pieces.forEach((piece, i) => {
      mesh.setColorAt(i, tone.set(piece.colour ?? STREET_BANNERS.edgeLight));
    });
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }
  mesh.count = pieces.length;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = !lit;
  return mesh;
}

export function StreetBanners({
  plan,
  night,
}: {
  readonly plan: BannerPlan;
  readonly night: number;
}): React.JSX.Element {
  const made = useMemo(() => {
    const atlas = paintBanners(artFormats(plan.faces));
    const rectOf = (face: BannerFace): AtlasRect | undefined =>
      atlas.rects.get(`${face.format}:${face.art}`);
    const cloth = new MeshLambertMaterial({
      map: atlas.texture,
      emissiveMap: atlas.texture,
      emissive: new Color('#ffffff'),
    });
    cloth.onBeforeCompile = addSway;
    cloth.customProgramCacheKey = () => 'roomate-banner-sway';
    cloth.userData.roomateSnow = true;
    /* A lit panel is its own light: unshaded, its brightness set by the hour. */
    const panel = new MeshBasicMaterial({ map: atlas.texture });
    panel.userData.roomateSnow = true;
    const clothShape = faceGeometry(
      plan.faces.filter((face) => face.finish === 'fabric'),
      rectOf,
    );
    const panelShape = faceGeometry(
      plan.faces.filter((face) => face.finish === 'lit'),
      rectOf,
    );
    const metal = piecesMesh(
      plan.pieces.filter((piece) => !piece.lit),
      STREET_BANNERS.metal,
      false,
    );
    const edges = piecesMesh(
      plan.pieces.filter((piece) => piece.lit),
      STREET_BANNERS.edgeLight,
      true,
    );
    const points: number[] = [];
    for (const wire of plan.wires) {
      const at = (t: number): readonly [number, number, number] => [
        wire.from[0] + (wire.to[0] - wire.from[0]) * t,
        wire.from[1] + (wire.to[1] - wire.from[1]) * t - wire.sag * 4 * t * (1 - t),
        wire.from[2] + (wire.to[2] - wire.from[2]) * t,
      ];
      for (let i = 0; i < WIRE_PIECES; i += 1) {
        points.push(...at(i / WIRE_PIECES), ...at((i + 1) / WIRE_PIECES));
      }
    }
    const wireGeometry = new BufferGeometry();
    wireGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    const wires = new LineSegments(
      wireGeometry,
      new LineBasicMaterial({ color: new Color(STREET_BANNERS.metal) }),
    );
    return { atlas, cloth, panel, clothShape, panelShape, metal, edges, wires };
  }, [plan]);

  const lit = Math.min(1, Math.max(0, night));
  const l = STREET_BANNERS.light;
  made.cloth.emissiveIntensity = l.fabricDay + (l.fabricNight - l.fabricDay) * lit;
  made.panel.color.setScalar(l.litDay + (l.litNight - l.litDay) * lit);
  (made.edges.material as MeshBasicMaterial).color.setScalar(0.55 + 0.9 * lit);

  useEffect(
    () => () => {
      made.atlas.texture.dispose();
      made.cloth.dispose();
      made.panel.dispose();
      made.clothShape.dispose();
      made.panelShape.dispose();
      for (const mesh of [made.metal, made.edges]) {
        mesh.geometry.dispose();
        (mesh.material as MeshBasicMaterial).dispose();
        mesh.dispose();
      }
      made.wires.geometry.dispose();
      made.wires.material.dispose();
    },
    [made],
  );
  return (
    <>
      <mesh geometry={made.clothShape} material={made.cloth} castShadow />
      <mesh geometry={made.panelShape} material={made.panel} />
      <primitive object={made.metal} />
      <primitive object={made.edges} />
      <primitive object={made.wires} />
    </>
  );
}
