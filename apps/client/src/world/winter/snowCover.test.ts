import { describe, expect, it } from 'vitest';
import {
  BoxGeometry,
  DataTexture,
  Mesh,
  MeshStandardMaterial,
  Scene,
  ShaderLib,
  UniformsUtils,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { SNOW_SKY, coverScene } from './snowCover.ts';

/** The shader a material asks for once the cover has been put on it. */
function compiled(material: MeshStandardMaterial): WebGLProgramParametersWithUniforms {
  const scene = new Scene();
  scene.add(new Mesh(new BoxGeometry(), material));
  coverScene(scene);
  const { uniforms, vertexShader, fragmentShader } = ShaderLib.standard;
  const shader = {
    uniforms: UniformsUtils.clone(uniforms),
    vertexShader,
    fragmentShader,
  } as unknown as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, null as unknown as WebGLRenderer);
  return shader;
}

describe('lying snow on a car', () => {
  it('reads how much lies on it from the fleet, and never covers it by the weather alone', () => {
    const lying = new DataTexture(new Float32Array(8), 2, 1);
    const material = new MeshStandardMaterial();
    material.userData.roomateCarSnow = lying;
    const shader = compiled(material);
    expect(shader.uniforms.roomateCarSnow?.value).toBe(lying);
    expect(shader.vertexShader).toContain('step( 0.5, 1.0 )');
    expect(shader.fragmentShader).toMatch(/roomateSnow = roomateCoverMask\(\) \* smoothstep/);
    expect(shader.fragmentShader.match(/float roomateSnow =/g)).toHaveLength(1);
  });

  it('keeps to the painted panels of a body that carries its trim with it', () => {
    const material = new MeshStandardMaterial();
    material.userData.roomateCarSnow = new DataTexture(new Float32Array(4), 1, 1);
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute float paint;\n${shader.vertexShader}`;
    };
    const shader = compiled(material);
    expect(shader.vertexShader).toContain('step( 0.5, paint )');
    expect(shader.vertexShader.match(/attribute float paint;/g)).toHaveLength(1);
  });

  it('leaves everything else on the street covered as it was, under its own shader', () => {
    const wall = new MeshStandardMaterial();
    const car = new MeshStandardMaterial();
    car.userData.roomateCarSnow = new DataTexture(new Float32Array(4), 1, 1);
    expect(compiled(wall).fragmentShader).not.toContain('vRoomateCarSnow');
    compiled(car);
    expect(car.customProgramCacheKey()).not.toBe(wall.customProgramCacheKey());
  });

  it('takes the light of the sky over the street, not the shine of the paint under it', () => {
    const shader = compiled(new MeshStandardMaterial({ envMapIntensity: 1.6 }));
    expect(shader.uniforms.roomateSky).toBe(SNOW_SKY);
    const [, lit] = shader.fragmentShader.split('#include <lights_fragment_maps>');
    expect(lit).toMatch(/roomateSky \/ max\( envMapIntensity/);
    expect(lit).toContain('iblIrradiance *= roomateSkyShare');
    expect(lit).toContain('material.clearcoat *= 1.0 - roomateSnow');
  });

  it('does not touch glass, lamps or trim marked as having none', () => {
    const glass = new MeshStandardMaterial();
    glass.userData.roomateSnow = true;
    expect(compiled(glass).fragmentShader).not.toContain('roomateCoverMask');
  });
});
