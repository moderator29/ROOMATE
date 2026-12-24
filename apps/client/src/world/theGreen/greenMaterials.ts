/**
 * The Green's materials: its five baked surfaces laid on in world metres,
 * the shared lawn, one plain material whose colour comes from the pieces
 * themselves, glass, lamplight and the painted boards.
 */

import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import {
  cafeMenu,
  firstSetOf,
  GREEN_BOARDS,
  GREEN_CAFE_NAME,
  GREEN_CAFE_WORDS,
  GREEN_COLOURS,
  GREEN_SURFACES,
  GREEN_WINTER,
  KERB_SNOW,
  THE_GREEN,
  type GreenSurfaceId,
} from '@roomate/content';
import { openingPicture } from '../../render/openingPicture.ts';
import { keepRoomLight } from './roomLight.ts';
import { trackMaterial } from './tracks.ts';
import { addSnowGrain } from '../winter/snowGrain.ts';
import {
  DISTRICT_TEXTURE_BASE,
  projectedMaterial,
  surfaceMaterial,
} from '../districts/surfaceMaterial.ts';

const held = new Map<string, Texture>();

/** One map, fetched once: its small copy to open on, then the whole. The surface shows its tint until then. */
function map(id: GreenSurfaceId, name: 'color' | 'normal'): Texture {
  const key = `${id}/${name}`;
  const had = held.get(key);
  if (had !== undefined) return had;
  const texture = openingPicture(
    `${DISTRICT_TEXTURE_BASE}/green/${key}.webp`,
    firstSetOf(THE_GREEN),
  );
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (name === 'color') texture.colorSpace = SRGBColorSpace;
  held.set(key, texture);
  return texture;
}

function wearing(
  id: GreenSurfaceId,
  tint: string,
  roughness: number,
  normalScale: number,
): MeshStandardMaterial {
  return projectedMaterial(
    { color: map(id, 'color'), normal: map(id, 'normal') },
    GREEN_SURFACES[id].metresPerTile,
    { tint, roughness, normalScale, vertexColors: true, macro: 0.4 },
  );
}

export type GreenKey =
  | 'lawn'
  | 'gravel'
  | 'boards'
  | 'tiles'
  | 'stone'
  | 'planks'
  | 'plain'
  | 'detail'
  /** Indoors: no snow ever lies on it. */
  | 'hall'
  | 'hallPlanks'
  | 'hallMetal'
  /** The soft shade under furniture. */
  | 'shade'
  /** Things on top of the snow, which it does not cover. */
  | 'crisp'
  | 'snow'
  | 'ice'
  | 'tracks'
  | 'glass'
  | 'glow'
  | 'signs';

export const GREEN_KEYS: readonly GreenKey[] = [
  'lawn',
  'gravel',
  'boards',
  'tiles',
  'stone',
  'planks',
  'plain',
  'detail',
  'hall',
  'hallPlanks',
  'hallMetal',
  'shade',
  'crisp',
  'snow',
  'ice',
  'tracks',
  'glass',
  'glow',
  'signs',
];

/** What the lake shows. Cups, louvres, petals and the banks are too small or too low to be missed in it. */
export function mirrors(winter: boolean): ReadonlySet<GreenKey> {
  const big: GreenKey[] = ['boards', 'tiles', 'stone', 'planks', 'glow', 'signs'];
  /* Ice gives back shapes, not window bars. */
  return new Set(winter ? big : [...big, 'plain']);
}

/** Which materials throw a shadow: the ground takes them and throws none. */
export const CASTS: ReadonlySet<GreenKey> = new Set([
  'boards',
  'tiles',
  'stone',
  'plain',
  'planks',
]);

/** Where each board is on the painted sheet, as u0, v0, u1, v1. */
export const SIGN_UV = {
  cafe: [0, 0.75, 1, 1],
  park: [0, 0.25, 0.5, 0.75],
  tubs: [0.5, 0.5, 1, 0.75],
  menu: [0.5, 0.25, 0.75, 0.5],
  dry: [0.75, 0.375, 1, 0.5],
  tub: [0.75, 0.25, 1, 0.375],
  band: [0, 0.125, 0.5, 0.25],
  bath: [0.5, 0, 1, 0.25],
} as const satisfies Readonly<Record<string, readonly [number, number, number, number]>>;

const FONT = '"Baloo 2", system-ui, sans-serif';

function paintSigns(g: CanvasRenderingContext2D, size: number, winter: boolean): void {
  const says = GREEN_BOARDS[winter ? 'winter' : 'summer'];
  const q = size / 4;
  g.clearRect(0, 0, size, size);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  /* The cafe's board, over its doors. */
  g.fillStyle = '#254a40';
  g.fillRect(0, 0, size, q);
  g.strokeStyle = '#e9d9b0';
  g.lineWidth = 6;
  g.strokeRect(18, 18, size - 36, q - 36);
  g.fillStyle = '#f8edd2';
  g.font = `700 ${String(q * 0.5)}px ${FONT}`;
  g.fillText(GREEN_CAFE_NAME, size / 2, q * 0.53);
  /* The park's own board. */
  g.fillStyle = '#f3e8cd';
  g.fillRect(0, q, q * 2, q * 2);
  g.fillStyle = '#2b5145';
  g.fillRect(0, q, q * 2, q * 0.62);
  g.fillStyle = '#fbf3df';
  g.font = `800 ${String(q * 0.36)}px ${FONT}`;
  g.fillText(says.title, q, q * 1.33);
  g.fillStyle = '#2d3a34';
  g.font = `700 ${String(q * 0.205)}px ${FONT}`;
  says.lines.forEach((line, i) => {
    g.fillText(line, q, q * (1.86 + i * 0.27));
  });
  /* A duck, stamped at the foot of it like a seal of office. */
  g.fillStyle = '#c9862d';
  g.beginPath();
  g.ellipse(q * 0.96, q * 2.68, q * 0.24, q * 0.12, 0, 0, Math.PI * 2);
  g.ellipse(q * 1.17, q * 2.5, q * 0.085, q * 0.085, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(q * 1.24, q * 2.48);
  g.lineTo(q * 1.36, q * 2.53);
  g.lineTo(q * 1.23, q * 2.55);
  g.fill();
  /* The jetty's. */
  g.fillStyle = '#f7efdc';
  g.fillRect(q * 2, q, q * 2, q);
  g.fillStyle = '#a5432f';
  g.font = `800 ${String(q * 0.46)}px ${FONT}`;
  g.fillText(says.tubs[0], q * 3, q * 1.4);
  g.fillStyle = '#4b4238';
  g.font = `700 ${String(q * 0.19)}px ${FONT}`;
  g.fillText(says.tubs[1], q * 3, q * 1.76);
  /* The band's notice, and the bath's. */
  g.fillStyle = '#f3e8cd';
  g.fillRect(0, q * 3, q * 2, q / 2);
  g.fillStyle = '#a5432f';
  g.font = `800 ${String(q * 0.24)}px ${FONT}`;
  g.fillText(GREEN_BOARDS.band[0], q, q * 3.17);
  g.fillStyle = '#4b4238';
  g.font = `700 ${String(q * 0.13)}px ${FONT}`;
  g.fillText(GREEN_BOARDS.band[1], q, q * 3.38);
  g.fillStyle = '#f7efdc';
  g.fillRect(q * 2, q * 3, q * 2, q);
  g.fillStyle = '#2b5145';
  g.font = `800 ${String(q * 0.5)}px ${FONT}`;
  g.fillText(GREEN_BOARDS.bath[0], q * 3, q * 3.4);
  g.fillStyle = '#4b4238';
  g.font = `700 ${String(q * 0.2)}px ${FONT}`;
  g.fillText(GREEN_BOARDS.bath[1], q * 3, q * 3.76);
  /* Two lines on a card: the dry biscuit's, and the retired tub's. */
  const card = (top: number, ground: string, ink: string, words: readonly string[]): void => {
    g.fillStyle = ground;
    g.fillRect(q * 3, top, q, q / 2);
    g.fillStyle = ink;
    g.font = `800 ${String(q * 0.15)}px ${FONT}`;
    g.fillText(words[0] ?? '', q * 3.5, top + q * 0.18);
    g.font = `700 ${String(q * 0.085)}px ${FONT}`;
    g.fillText(words[1] ?? '', q * 3.5, top + q * 0.36);
  };
  card(q * 2, '#f7efdc', '#a5432f', GREEN_CAFE_WORDS.dry);
  card(q * 2.5, '#2b5145', '#f8edd2', GREEN_CAFE_WORDS.tub);
  /* The chalk menu. */
  g.fillStyle = '#26302c';
  g.fillRect(q * 2, q * 2, q, q);
  g.fillStyle = '#efe9d8';
  g.font = `700 ${String(q * 0.13)}px ${FONT}`;
  cafeMenu().forEach((line, i) => {
    g.fillText(line, q * 2.5, q * (2.22 + i * 0.19));
  });
}

function signTexture(winter: boolean): CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  paintSigns(g, 1024, winter);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  /* Painted again once the game's own face has loaded. */
  void document.fonts
    .load('700 48px "Baloo 2"')
    .then(() => {
      paintSigns(g, 1024, winter);
      texture.needsUpdate = true;
    })
    .catch(() => undefined);
  return texture;
}

export type GreenMaterials = Record<GreenKey, MeshStandardMaterial | MeshBasicMaterial>;

/** Never under the street's lying snow: indoors, already snow, or too small to hold any. */
function bareOfSnow<T extends MeshStandardMaterial>(material: T): T {
  material.userData['roomateSnow'] = true;
  return material;
}

/** The dark a thing leaves on the floor it stands on: indoors the sun draws none. */
export function contactShade(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: '#1a0f08',
    alphaMap: softSquare(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}

/** White in the middle, falling away to nothing: the shade under a thing's feet. */
function softSquare(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const image = g?.createImageData(size, size);
  if (g !== null && image !== undefined) {
    const edge = (t: number): number => {
      const k = Math.min(1, Math.min(t, 1 - t) / 0.42);
      return k * k * (3 - 2 * k);
    };
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const v = 255 * edge((x + 0.5) / size) * edge((y + 0.5) / size);
        image.data.set([v, v, v, 255], (y * size + x) * 4);
      }
    g.putImageData(image, 0, 0);
  }
  return new CanvasTexture(canvas);
}

/** Lying snow with the street's own grain in it (`winter/snowGrain.ts`). */
function snowMaterial(): MeshStandardMaterial {
  const snow = bareOfSnow(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      emissive: new Color(KERB_SNOW.glow),
      side: DoubleSide,
    }),
  );
  snow.onBeforeCompile = addSnowGrain;
  snow.customProgramCacheKey = () => 'roomate-snow-grain';
  return snow;
}

/**
 * A walked path in winter: packed snow with wet grit showing through where
 * the feet go.
 */
function trodden(gravel: MeshStandardMaterial): MeshStandardMaterial {
  const before = gravel.onBeforeCompile.bind(gravel);
  const packed = new Color(GREEN_WINTER.colours.snow).multiplyScalar(0.86);
  const slush = new Color(GREEN_WINTER.colours.slush).multiplyScalar(0.62);
  const vec = (c: Color): string => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
  gravel.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        vec2 walked = vDistrictWorld.xz;
        float lie = districtNoise(walked * 0.95) * 0.62 + districtNoise(walked * 3.3) * 0.24 + districtNoise(walked * 15.0) * 0.14;
        float snowOn = smoothstep(0.3, 0.325, lie);
        float slushOn = smoothstep(0.2, 0.25, lie) * (1.0 - snowOn);
        diffuseColor.rgb *= 0.62;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(slush)}, slushOn * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(packed)} * (0.9 + 0.1 * districtNoise(walked * 26.0)), snowOn);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(0.5, 0.88, snowOn);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        vec3 flatNormal = normal;
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, flatNormal, snowOn * 0.85));`,
      );
  };
  gravel.customProgramCacheKey = () => 'green-trodden';
  return bareOfSnow(gravel);
}

/** Made only where it is worn: making it is what fetches its pictures, close to a megabyte of them. */
function grass(): MeshStandardMaterial {
  return surfaceMaterial('grass', {
    tint: GREEN_COLOURS.lawn,
    vertexColors: true,
    macro: 0.5,
    normalScale: 0.7,
    ao: 0.5,
    scale: 1.1,
  });
}

export function greenMaterials(winter: boolean): GreenMaterials {
  const signs = bareOfSnow(new MeshStandardMaterial({ map: signTexture(winter), roughness: 0.62 }));
  signs.emissiveMap = signs.map;
  /* A honey-coloured wood: the set it is cut from is a dark one. */
  const honey = wearing('planks', '#ffe9c4', 0.6, 0.9);
  honey.color.multiplyScalar(2);
  const glass = new MeshStandardMaterial({
    color: '#bcd2cd',
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  const plain = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const gravel = wearing('gravel', GREEN_COLOURS.gravel, 0.95, 1.6);
  const indoors = bareOfSnow(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  return {
    lawn: winter ? snowMaterial() : grass(),
    gravel: winter ? trodden(gravel) : gravel,
    boards: wearing('boards', GREEN_COLOURS.boards, 0.72, 1),
    tiles: bareOfSnow(wearing('tiles', GREEN_COLOURS.tiles, 0.78, 1.2)),
    stone: wearing('stone', '#e8dfcc', 0.92, 1),
    planks: wearing('planks', '#e2c79c', 0.82, 0.9),
    plain,
    detail: plain,
    hall: keepRoomLight(
      bareOfSnow(
        new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide }),
      ),
    ),
    hallPlanks: keepRoomLight(bareOfSnow(honey)),
    hallMetal: keepRoomLight(
      bareOfSnow(
        new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85 }),
      ),
    ),
    shade: contactShade(),
    crisp: indoors,
    snow: snowMaterial(),
    tracks: trackMaterial(),
    ice: new MeshStandardMaterial({
      color: '#a9d2ea',
      roughness: 0.08,
      transparent: true,
      opacity: 0.5,
      envMapIntensity: 1.8,
      depthWrite: false,
    }),
    glass,
    glow: new MeshBasicMaterial({ vertexColors: true }),
    signs,
  };
}

/** Lamps, lit rooms and boards come up with the dark. */
export function lightMaterials(m: GreenMaterials, night: number): void {
  m.glow.color = new Color('#ffffff').multiplyScalar(0.85 + night * 1.9);
  if (m.signs instanceof MeshStandardMaterial) {
    m.signs.emissive.set('#ffffff');
    m.signs.emissiveIntensity = night * 0.45;
  }
}
