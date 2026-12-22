/**
 * What the corner shop is made of and how it is lit.
 *
 * One set of colours and one light for the whole screen: the counter scene
 * at the top and the pictures on the shelves below it are lit by the same
 * lamp from the upper left, so a tin on a shelf and the same tin on the
 * counter belong to one room. Nothing here is drawn twice in two ways.
 */

import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import { interiorTextureUrl } from '@roomate/content';

/** The shop's paint, from the interface's own palette so the screen is one thing. */
export const SHOP_PAINT = {
  /** `--rm-hour-evening`: the shop's walls, behind the keeper and behind the shelves. */
  deep: '#2c4a90',
  /** `--rm-hour-noon`: the glow round the neon. */
  noon: '#a9cdf0',
  /** `--rm-ink-900`: metal, the till, the lamp's shade. */
  ink: '#0d1730',
  paper: '#f3f7fc',
  bulb: '#fff0d0',
} as const;

/** The one lamp: upper left, a little in front. */
export const SHOP_KEY = {
  from: [-1.5, 2.3, 1.9] as const,
  colour: '#fff1da',
  intensity: 3.1,
};

export const SHOP_FILL = { sky: '#eef4ff', ground: '#a98f78' } as const;

export interface ShopLights {
  readonly group: Group;
  readonly key: DirectionalLight;
}

/** The light every shop picture is taken under. */
export function shopLights(fill: number): ShopLights {
  const group = new Group();
  group.add(new HemisphereLight(SHOP_FILL.sky, SHOP_FILL.ground, fill));
  const key = new DirectionalLight(SHOP_KEY.colour, SHOP_KEY.intensity);
  key.position.set(...SHOP_KEY.from);
  group.add(key);
  return { group, key };
}

let boards: Promise<Texture | null> | null = null;

/** The oak the counter and every shelf are cut from. Null if it would not load. */
export function oakBoards(): Promise<Texture | null> {
  boards ??= new TextureLoader()
    .loadAsync(interiorTextureUrl('oak-floor', 'color'))
    .then((map) => {
      map.colorSpace = SRGBColorSpace;
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.anisotropy = 4;
      return map;
    })
    .catch(() => {
      boards = null;
      return null;
    });
  return boards;
}

/** A plain painted surface under the shop's light. */
export function painted(colour: string, roughness = 0.85): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(colour), roughness, metalness: 0 });
}

/** Let go of everything a small scene made for itself. */
export function dropScene(root: Group): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh;
    mesh.geometry.dispose();
    for (const one of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) one.dispose();
  });
}
