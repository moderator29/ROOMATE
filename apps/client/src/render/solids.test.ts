import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, ShaderLib } from 'three';
import { expect, it } from 'vitest';
import { InViewInstances } from './inViewInstances.ts';
import { finishCopies, finishFrom, fuseSolids, solidMaterial } from './solids.ts';

it('makes one shape of many parts, each corner in its own finish', () => {
  const fused = fuseSolids([
    [new BoxGeometry(), { colour: '#ffffff', roughness: 0.4, tinted: true }],
    [new BoxGeometry(), { colour: '#000000', metalness: 0.6, glow: '#ff0000' }],
  ]);
  expect(fused.getAttribute('position').count).toBe(72);
  expect(fused.getAttribute('uv')).toBeUndefined();
  const finish = fused.getAttribute('aFinish');
  expect([finish.getX(0), finish.getY(0), finish.getZ(0)]).toEqual([expect.closeTo(0.4), 0, 1]);
  expect([finish.getX(71), finish.getY(71), finish.getZ(71)]).toEqual([1, expect.closeTo(0.6), 0]);
  expect(fused.getAttribute('aGlow').getX(71)).toBe(1);
  expect(fused.getAttribute('color').getX(0)).toBe(1);
});

it('takes the finish a material had, its glow at its strength', () => {
  const material = new MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  const fused = fuseSolids([[new BoxGeometry(), finishFrom(material)]]);
  expect(fused.getAttribute('aGlow').getX(0)).toBeCloseTo(1.4);
  expect(fused.getAttribute('aFinish').getX(0)).toBeCloseTo(0.3);
});

it('keeps each copy its finish when only some are in view', () => {
  const geometry = new BoxGeometry();
  finishCopies(geometry, [{ colour: '#ff0000' }, { colour: '#0000ff' }]);
  const all = new InstancedMesh(geometry, solidMaterial(), 2);
  all.setMatrixAt(0, new Matrix4());
  const view = new InViewInstances(all);
  expect(view.mesh.geometry.getAttribute('color')).not.toBe(geometry.getAttribute('color'));
  expect(view.mesh.geometry.getAttribute('aFinish').count).toBe(2);
});

it('finds every place it writes in three’s own shader', () => {
  const shader = {
    vertexShader: ShaderLib.physical.vertexShader,
    fragmentShader: ShaderLib.physical.fragmentShader,
  };
  solidMaterial().onBeforeCompile(shader as never, null as never);
  expect(shader.vertexShader).toContain('vSheen = aFinish.xy;');
  expect(shader.vertexShader).toContain('attribute vec3 aGlow;');
  for (const line of [
    'varying vec3 vGlow;',
    'roughnessFactor = vSheen.x;',
    'metalnessFactor = vSheen.y;',
    'totalEmissiveRadiance += vGlow;',
  ])
    expect(shader.fragmentShader).toContain(line);
});
