import { AmbientLight, HemisphereLight, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import { roomShare } from './roomShare.ts';

function room(): { scene: Scene; round: AmbientLight; sky: HemisphereLight } {
  const scene = new Scene();
  const round = new AmbientLight('#fff', 2);
  const sky = new HemisphereLight('#fff', '#888', 1);
  scene.add(round, sky);
  return { scene, round, sky };
}

describe('roomShare', () => {
  it('turns the light down once, however many frames are drawn', () => {
    const { scene, round, sky } = room();
    const share = roomShare();
    for (let frame = 0; frame < 5; frame += 1) share.hold(scene, 0.5);
    expect([round.intensity, sky.intensity, scene.environmentIntensity]).toEqual([1, 0.5, 0.5]);
  });

  it('turns it down again when the page writes its lamps in the middle of a take', () => {
    const { scene, round } = room();
    const share = roomShare();
    share.hold(scene, 0.5);
    round.intensity = 3;
    scene.environmentIntensity = 0.8;
    share.hold(scene, 0.5);
    expect([round.intensity, scene.environmentIntensity]).toEqual([1.5, 0.4]);
  });

  it("gives everything back at the page's latest strength", () => {
    const { scene, round, sky } = room();
    const share = roomShare();
    share.hold(scene, 0.5);
    round.intensity = 3;
    share.hold(scene, 0.5);
    share.release(scene);
    expect([round.intensity, sky.intensity, scene.environmentIntensity]).toEqual([3, 1, 1]);
  });
});
