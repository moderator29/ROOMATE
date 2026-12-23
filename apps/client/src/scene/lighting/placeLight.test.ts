import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { createPlaceLight, setWallLight } from './placeLight.ts';
import { ROOM_ENV_INTENSITY } from './roomEnvironment.ts';

describe('the light a raccoon wears', () => {
  const room = new Texture();
  const sky = new Texture();
  const raccoon = (): { body: Group; fur: MeshStandardMaterial } => {
    const fur = new MeshStandardMaterial();
    const body = new Group();
    body.add(new Mesh(new BoxGeometry(), fur));
    return { body, fur };
  };

  it("is the place's own, at the place's own strength, wherever it has a sky", () => {
    const { body, fur } = raccoon();
    fur.envMap = room;
    createPlaceLight(room).wear(body, { environment: sky, environmentIntensity: 0.05 });
    expect(fur.envMap).toBeNull();
  });

  it("is the room's painted one where a place has none", () => {
    const { body, fur } = raccoon();
    createPlaceLight(room).wear(body, { environment: null, environmentIntensity: 1 });
    expect(fur.envMap).toBe(room);
    expect(fur.envMapIntensity).toBe(ROOM_ENV_INTENSITY);
  });

  it('changes over only when a late sky has eased up, so he never dips dark', () => {
    const { body, fur } = raccoon();
    const light = createPlaceLight(room);
    light.wear(body, { environment: null, environmentIntensity: 0 });
    for (const strength of [0.05, 0.1, 0.2]) {
      light.wear(body, { environment: sky, environmentIntensity: strength });
      expect(fur.envMap).toBe(room);
    }
    light.wear(body, { environment: sky, environmentIntensity: 0.2 });
    expect(fur.envMap).toBeNull();
    /* And the hour turning it up again does not take it off him. */
    light.wear(body, { environment: sky, environmentIntensity: 0.3 });
    expect(fur.envMap).toBeNull();
  });

  it('is what the walls throw by lamplight, and follows the hour', () => {
    const { body, fur } = raccoon();
    const light = createPlaceLight(room);
    const home = { environment: sky, environmentIntensity: 0.05, userData: {} };
    setWallLight(home, 0.4);
    light.wear(body, home);
    expect(fur.envMap).toBe(room);
    expect(fur.envMapIntensity).toBe(0.4);
    setWallLight(home, 0.5);
    light.wear(body, home);
    expect(fur.envMapIntensity).toBe(0.5);
    /* Out of the door, he wears the street again. */
    setWallLight(home, null);
    light.wear(body, home);
    expect(fur.envMap).toBeNull();
  });
});
