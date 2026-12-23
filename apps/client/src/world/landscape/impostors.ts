/**
 * Far trees as cards: each tree species photographed once, from the side,
 * into one atlas, and drawn past its `lod.mid` distance as two crossed
 * quads that show its photograph.
 *
 * The photograph is taken on the device at start-up, from the same near
 * geometry the street draws, so a far tree is the same tree and nothing is
 * downloaded. It is taken unlit (its own albedo); the card is then lit by
 * the scene like any other surface, so dusk and night reach it too. Every
 * far tree of every species is one instanced mesh and one draw call.
 */

import {
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  Mesh,
  OrthographicCamera,
  Scene,
  Uint16BufferAttribute,
  WebGLRenderTarget,
  Color,
  type MeshLambertMaterial,
  type WebGLRenderer,
} from 'three';
import { speciesOf, type SpeciesId } from '@roomate/content';
import { foliageAtlas } from './foliageAtlas.ts';
import { builtSpecies } from './plantShapes.ts';
import { addWind, lightBothSides, plantMaterial } from './windMaterial.ts';

export const IMPOSTOR = { columns: 4, rows: 2, cell: 256 } as const;

export interface ImpostorAtlas {
  readonly target: WebGLRenderTarget;
  /** Where each species sits in the atlas, and the size of its square frame in metres. */
  readonly cells: ReadonlyMap<
    SpeciesId,
    { readonly cell: readonly [number, number, number, number]; readonly frame: number }
  >;
  readonly material: MeshLambertMaterial;
}

/** Which species are drawn as far cards: the trees. */
export function hasImpostor(id: SpeciesId): boolean {
  const form = speciesOf(id).form;
  return form === 'broadleaf' || form === 'canopy' || form === 'conifer' || form === 'palm';
}

const atlases = new WeakMap<WebGLRenderer, Map<string, ImpostorAtlas>>();

/** Photograph each species into the atlas. Cached per renderer and species list. */
export function impostorAtlas(
  gl: WebGLRenderer,
  species: readonly SpeciesId[],
  winter = false,
): ImpostorAtlas {
  const trees = species.filter(hasImpostor).slice(0, IMPOSTOR.columns * IMPOSTOR.rows);
  const key = `${trees.join(',')}:${winter ? 'winter' : 'leaf'}`;
  const known = atlases.get(gl)?.get(key);
  if (known !== undefined) return known;

  const target = new WebGLRenderTarget(
    IMPOSTOR.columns * IMPOSTOR.cell,
    IMPOSTOR.rows * IMPOSTOR.cell,
    {
      samples: 4,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    },
  );
  const scene = new Scene();
  const flat = new MeshBasicMaterial({
    map: foliageAtlas(),
    vertexColors: true,
    alphaTest: 0.42,
    side: DoubleSide,
  });
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const cells = new Map<SpeciesId, { cell: [number, number, number, number]; frame: number }>();

  const previousTarget = gl.getRenderTarget();
  const previousClear = gl.getClearColor(new Color());
  const previousAlpha = gl.getClearAlpha();
  const previousAutoClear = gl.autoClear;
  gl.setRenderTarget(target);
  gl.setClearColor(0x000000, 0);
  gl.autoClear = false;
  gl.clear(true, true, true);
  /* The target's own viewport and scissor, never the renderer's: those
     belong to the canvas, and the game would draw into one cell after. */
  target.scissorTest = true;

  trees.forEach((id, index) => {
    const built = builtSpecies(id, winter);
    const frame = Math.max(built.height, built.spread) * 1.06;
    const column = index % IMPOSTOR.columns;
    const row = Math.floor(index / IMPOSTOR.columns);
    camera.left = -frame / 2;
    camera.right = frame / 2;
    camera.top = frame;
    camera.bottom = 0;
    camera.position.set(0, 0, 50);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const mesh = new Mesh(built.near, flat);
    scene.add(mesh);
    const x = column * IMPOSTOR.cell;
    const y = row * IMPOSTOR.cell;
    target.viewport.set(x, y, IMPOSTOR.cell, IMPOSTOR.cell);
    target.scissor.set(x, y, IMPOSTOR.cell, IMPOSTOR.cell);
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    scene.remove(mesh);
    const inset = 1 / IMPOSTOR.cell;
    cells.set(id, {
      cell: [
        (column + inset) / IMPOSTOR.columns,
        (row + inset) / IMPOSTOR.rows,
        (1 - 2 * inset) / IMPOSTOR.columns,
        (1 - 2 * inset) / IMPOSTOR.rows,
      ],
      frame,
    });
  });

  target.scissorTest = false;
  target.viewport.set(0, 0, target.width, target.height);
  target.scissor.set(0, 0, target.width, target.height);
  gl.setRenderTarget(previousTarget);
  gl.setClearColor(previousClear, previousAlpha);
  gl.autoClear = previousAutoClear;
  flat.dispose();

  const material = plantMaterial(target.texture, { vertexColors: false });
  material.onBeforeCompile = (shader) => {
    addWind(shader);
    lightBothSides(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCell;')
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv = aCell.xy + uv * aCell.zw;\n#endif',
      );
  };
  material.customProgramCacheKey = () => 'roomate-plant-impostor';

  const atlas: ImpostorAtlas = { target, cells, material };
  const forRenderer = atlases.get(gl) ?? new Map<string, ImpostorAtlas>();
  forRenderer.set(key, atlas);
  atlases.set(gl, forRenderer);
  return atlas;
}

/** How far a card's lit side leans out at its edges: 0 is a flat top, 2 a ball. */
const CROWN_ROUND = 1.3;

/**
 * Two crossed unit cards, base centred on the origin, with a per-instance
 * `aCell` for the atlas cell. Instances scale it by the species' frame.
 */
export function impostorCards(capacity: number): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const wind: number[] = [];
  const indices: number[] = [];
  for (let k = 0; k < 2; k += 1) {
    const ax = k === 0 ? 1 : 0;
    const az = k === 0 ? 0 : 1;
    const base = positions.length / 3;
    for (const [s, t] of [
      [-0.5, 0],
      [0.5, 0],
      [0.5, 1],
      [-0.5, 1],
    ] as const) {
      positions.push(ax * s, t, az * s);
      /*
       * Lit as a round crown is: from above, and from whichever side the edge
       * is on. Where the two cards cross, both say the same, so there is no
       * fold to see.
       */
      normals.push(ax * s * CROWN_ROUND, 1, az * s * CROWN_ROUND);
      uvs.push(s + 0.5, t);
      wind.push(0.35 * t * t, 0, 0.35);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('aWind', new Float32BufferAttribute(wind, 3));
  geometry.setIndex(new Uint16BufferAttribute(indices, 1));
  geometry.setAttribute('aCell', new InstancedBufferAttribute(new Float32Array(capacity * 4), 4));
  return geometry;
}
