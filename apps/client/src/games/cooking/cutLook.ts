/**
 * How cut food looks: a small picture for each kind, its cut face on the
 * left and its skin on the right, and a finish that browns. Heat is kept
 * for each end of a piece, and takes the edge of it first: one that was
 * never turned is black underneath and raw on top.
 */

import { MeshStandardMaterial, type CanvasTexture, type Texture } from 'three';
import { COOKING, type CookCut, type CutFace, type CutMarks } from '@roomate/content';
import { canvas } from './kitchenTextures.ts';

type Ink = CanvasRenderingContext2D;

const SIZE = 256;
const MID = SIZE / 2;
const FULL = 125;

/** The same scatter every time. */
function scatter(
  count: number,
  seed: number,
  each: (a: number, b: number, c: number) => void,
): void {
  let s = seed;
  const roll = (): number => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < count; i += 1) each(roll(), roll(), roll());
}

function disc(c: Ink, r: number, colour: string, alpha = 1): void {
  c.globalAlpha = alpha;
  c.fillStyle = colour;
  c.beginPath();
  c.arc(MID, MID, r, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
}

function hoop(c: Ink, r: number, wide: number, colour: string, alpha = 1): void {
  c.globalAlpha = alpha;
  c.strokeStyle = colour;
  c.lineWidth = wide;
  c.beginPath();
  c.arc(MID, MID, r, 0, Math.PI * 2);
  c.stroke();
  c.globalAlpha = 1;
}

function spokes(
  c: Ink,
  count: number,
  from: number,
  to: number,
  wide: number,
  colour: string,
): void {
  c.strokeStyle = colour;
  c.lineWidth = wide;
  c.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    c.beginPath();
    c.moveTo(MID + Math.cos(a) * from, MID + Math.sin(a) * from);
    c.lineTo(MID + Math.cos(a) * to, MID + Math.sin(a) * to);
    c.stroke();
  }
}

function pips(
  c: Ink,
  count: number,
  far: number,
  long: number,
  wide: number,
  colour: string,
): void {
  c.fillStyle = colour;
  for (let i = 0; i < count; i += 1) {
    const a = ((i + 0.25) / count) * Math.PI * 2;
    c.beginPath();
    c.ellipse(MID + Math.cos(a) * far, MID + Math.sin(a) * far, long, wide, a, 0, Math.PI * 2);
    c.fill();
  }
}

/** What is inside, over a plain ground of the flesh. */
const INSIDE: Readonly<Record<CutFace, (c: Ink, look: CookCut) => void>> = {
  /* A paler heart with a star of darker threads out of it. */
  core: (c, { heart, skinToo }) => {
    spokes(c, 14, 40, 104, 3, `${skinToo}55`);
    disc(c, 54, heart);
    hoop(c, 54, 5, skinToo, 0.45);
    spokes(c, 7, 8, 34, 4, `${skinToo}44`);
  },
  /* Rings, each with its own shadow, so they look ready to come apart. */
  rings: (c, { heart, flesh }) => {
    for (const [i, r] of [112, 92, 73, 55, 38, 22].entries()) {
      hoop(c, r, 6, heart, 0.9);
      hoop(c, r - 6, 6, i % 2 === 0 ? '#ffffff' : flesh, 0.8);
    }
    disc(c, 9, heart);
  },
  /* The wall is all there is, and the pale ribs that ran down it. */
  ribs: (c, { heart }) => {
    hoop(c, 104, 9, heart, 0.55);
    spokes(c, 3, 88, 112, 16, heart);
  },
  /* Wet all the way through, a little darker to the middle. */
  plain: (c, { heart }) => {
    disc(c, 84, heart, 0.35);
    disc(c, 48, heart, 0.35);
    scatter(26, 11, (a, b, s) => {
      c.globalAlpha = 0.35;
      c.fillStyle = heart;
      c.beginPath();
      const r = Math.sqrt(b) * 100;
      c.arc(MID + Math.cos(a * 6.283) * r, MID + Math.sin(a * 6.283) * r, 2 + s * 4, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    });
  },
  seeds: (c, { heart }) => {
    disc(c, 70, heart, 0.22);
    pips(c, 11, 60, 11, 5, heart);
    pips(c, 6, 32, 8, 4, heart);
  },
  segments: (c, { heart }) => {
    hoop(c, 112, 8, heart, 0.7);
    spokes(c, 8, 8, 106, 6, heart);
    disc(c, 12, heart);
    pips(c, 8, 62, 9, 4, heart);
  },
  layers: (c, { heart, flesh }) => {
    hoop(c, 100, 18, heart, 0.8);
    hoop(c, 62, 14, heart, 0.7);
    disc(c, 34, flesh);
    disc(c, 18, heart, 0.8);
  },
  star: (c, { heart }) => {
    disc(c, 60, heart, 0.25);
    spokes(c, 3, 6, 40, 9, heart);
    pips(c, 9, 46, 5, 3, '#4a3018');
  },
};

/** Across the picture is along the food, and down it is once round. */
const MARKS: Readonly<Record<CutMarks, (c: Ink, look: CookCut) => void>> = {
  kernels: (c, { skinToo }) => {
    c.fillStyle = skinToo;
    c.fillRect(SIZE, 0, SIZE, SIZE);
    for (let row = 0; row < 14; row += 1) {
      for (let k = 0; k < 20; k += 1) {
        const [x, y] = [SIZE + (k + 0.5) * 12.8, (row + 0.5) * (SIZE / 14)];
        c.fillStyle = (row * 7 + k * 3) % 5 === 0 ? '#ffe27a' : '#f4c632';
        c.beginPath();
        c.ellipse(x, y, 5.6, 8, 0, 0, 7);
        c.fill();
      }
    }
  },
  diamonds: (c, { skinToo, heart }) => {
    c.strokeStyle = skinToo;
    c.lineWidth = 6;
    for (let k = -8; k < 16; k += 1) {
      for (const lean of [-1, 1]) {
        c.beginPath();
        c.moveTo(SIZE + k * 32, 0);
        c.lineTo(SIZE + k * 32 + lean * SIZE, SIZE);
        c.stroke();
      }
    }
    c.fillStyle = heart;
    for (let row = 0; row < 16; row += 1) {
      for (let k = 0; k < 9; k += 1) {
        c.beginPath();
        c.arc(SIZE + k * 32 + (row % 2) * 16, row * 16, 3, 0, 7);
        c.fill();
      }
    }
  },
  pips: (c, { skinToo }) => {
    c.fillStyle = skinToo;
    for (let row = 0; row < 10; row += 1) {
      for (let k = 0; k < 8; k += 1) {
        c.beginPath();
        c.ellipse(SIZE + k * 32 + (row % 2) * 16 + 8, row * 25.6 + 8, 6, 2.6, 0, 0, 7);
        c.fill();
      }
    }
  },
  stripes: (c, { skinToo }) => {
    c.strokeStyle = skinToo;
    c.lineWidth = 15;
    for (let row = 0; row < 7; row += 1) {
      c.beginPath();
      for (let k = 0; k <= 16; k += 1) {
        const y = (row + 0.5) * (SIZE / 7) + (k % 2 === 0 ? 5 : -5);
        if (k === 0) c.moveTo(SIZE, y);
        else c.lineTo(SIZE + k * 16, y);
      }
      c.stroke();
    }
  },
};

function paintSkin(c: Ink, look: CookCut): void {
  const { form, skin, skinToo } = look;
  c.save();
  c.beginPath();
  c.rect(SIZE, 0, SIZE, SIZE);
  c.clip();
  c.fillStyle = skin;
  c.fillRect(SIZE, 0, SIZE, SIZE);
  if (form === 'stalks') {
    /* White at the root, green at the top. */
    const g = c.createLinearGradient(SIZE, 0, SIZE * 2, 0);
    g.addColorStop(0.1, skin);
    g.addColorStop(0.42, look.flesh);
    g.addColorStop(0.7, look.heart);
    g.addColorStop(1, skinToo);
    c.fillStyle = g;
    c.fillRect(SIZE, 0, SIZE, SIZE);
  }
  if (look.marks !== undefined) {
    MARKS[look.marks](c, look);
    c.restore();
    return;
  }
  c.strokeStyle = skinToo;
  c.fillStyle = skinToo;
  scatter(46, 7, (a, b, s) => {
    const [x, y] = [SIZE + a * SIZE, b * SIZE];
    c.globalAlpha = 0.25 + s * 0.4;
    c.beginPath();
    if (form === 'taper') c.ellipse(x, y, 2, 8 + s * 26, 0, 0, 7);
    else if (['round', 'stalks', 'pods', 'log', 'banana', 'bulb', 'leaves'].includes(form))
      c.ellipse(x, y, 16 + s * 46, 1.6 + s * 1.6, 0, 0, 7);
    else if (form === 'mushroom' || form === 'pepper') c.ellipse(x, y, 14, 9, 0, 0, 7);
    else c.ellipse(x, y, 3 + s * 8, 2 + s * 5, a, 0, 7);
    if (form !== 'pepper' || s > 0.6) c.fill();
  });
  c.globalAlpha = 1;
  c.restore();
}

/** One food's picture. */
export function cutPicture(look: CookCut): CanvasTexture {
  return canvas(SIZE * 2, SIZE, (c) => {
    c.fillStyle = look.flesh;
    c.fillRect(0, 0, SIZE, SIZE);
    INSIDE[look.face](c, look);
    /* The skin, seen edge on. */
    hoop(c, FULL + 2, 9, look.form === 'mushroom' ? look.skinToo : look.skin);
    paintSkin(c, look);
  });
}

/** How far on each end of a piece is: 0 raw, 1 golden, and on to charcoal. */
export interface Heat {
  /** Its far end (-1) and its near end (1), and how oily it is, 0 to 1. */
  below: number;
  above: number;
  oil: number;
}

/** A finish for one piece: all of them share a program, each has its own heat. */
export function cutMaterial(map: Texture): {
  readonly material: MeshStandardMaterial;
  readonly heat: Heat;
} {
  const uniforms = { below: { value: 0 }, above: { value: 0 }, oil: { value: 0 } };
  const material = new MeshStandardMaterial({ map, roughness: 0.62 });
  material.customProgramCacheKey = () => 'cooking-cut';
  const { burnt, smoke } = COOKING.done;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      heatBelow: uniforms.below,
      heatAbove: uniforms.above,
      oil: uniforms.oil,
    });
    shader.vertexShader =
      `attribute vec2 where;\nvarying vec2 vWhere;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n\tvWhere = where;',
      );
    shader.fragmentShader =
      `varying vec2 vWhere;\nuniform float heatBelow;\nuniform float heatAbove;\nuniform float oil;\nfloat cooked;\n${shader.fragmentShader}`
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
\t{
\t\t/* Blotches, from the picture's own place on the food: a pan never browns evenly. */
\t\tfloat blot = sin(vMapUv.x * 61.0 + sin(vMapUv.y * 23.0) * 2.0) * sin(vMapUv.y * 37.0 + 1.7);
\t\tfloat heat = mix(heatBelow, heatAbove, smoothstep(-0.55, 0.55, vWhere.y));
\t\tfloat edge = smoothstep(0.25, 1.0, vWhere.x);
\t\tcooked = heat * (0.72 + 0.42 * edge + 0.14 * blot);
\t\tvec3 raw = diffuseColor.rgb;
\t\tvec3 gold = raw * vec3(0.9, 0.7, 0.4) + vec3(0.07, 0.034, 0.004);
\t\tvec3 brown = raw * vec3(0.36, 0.17, 0.07) + vec3(0.05, 0.016, 0.004);
\t\tvec3 colour = mix(raw, gold, smoothstep(0.25, 0.95, cooked));
\t\tcolour = mix(colour, brown, smoothstep(0.95, ${burnt.toFixed(2)}, cooked) * 0.8);
\t\tcolour = mix(colour, vec3(0.008, 0.006, 0.005), smoothstep(${(burnt * 0.93).toFixed(2)}, ${(smoke * 0.86).toFixed(2)}, cooked));
\t\tdiffuseColor.rgb = colour;
\t}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
\troughnessFactor = mix(roughnessFactor, 0.24, oil);
\troughnessFactor = mix(roughnessFactor, 0.85, smoothstep(${burnt.toFixed(2)}, ${smoke.toFixed(2)}, cooked));`,
        );
  };
  const heat: Heat = {
    get below() {
      return uniforms.below.value;
    },
    set below(v) {
      uniforms.below.value = v;
    },
    get above() {
      return uniforms.above.value;
    },
    set above(v) {
      uniforms.above.value = v;
    },
    get oil() {
      return uniforms.oil.value;
    },
    set oil(v) {
      uniforms.oil.value = v;
    },
  };
  return { material, heat };
}
