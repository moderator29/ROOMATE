/**
 * Stone that tiles in metres, whatever the geometry's own UVs say.
 *
 * The towers' proud stone (piers, ledges) is built from strips whose UVs
 * mean nothing to a photographed surface. This patch reads every map the
 * material carries through a box projection of the world position: the two
 * axes across whichever face it is, divided by the set's tile in metres.
 * It runs after any patch the material already has.
 */

import type { MeshStandardMaterial } from 'three';

export function worldTiled(material: MeshStandardMaterial, tileMetres: number): void {
  const before = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `vec3 stoneAt = (modelMatrix * vec4(position, 1.0)).xyz / ${tileMetres.toFixed(3)};
vec3 stoneFace = abs(normal);
vec2 stoneUv = stoneFace.x > max(stoneFace.y, stoneFace.z)
  ? stoneAt.zy
  : stoneFace.y > stoneFace.z ? stoneAt.xz : stoneAt.xy;
#undef MAP_UV
#define MAP_UV stoneUv
#undef NORMALMAP_UV
#define NORMALMAP_UV stoneUv
#undef ROUGHNESSMAP_UV
#define ROUGHNESSMAP_UV stoneUv
#undef AOMAP_UV
#define AOMAP_UV stoneUv
#include <uv_vertex>`,
    );
  };
  material.customProgramCacheKey = () => `roomate-stone-${tileMetres}`;
}
