/** What is printed on the packets. Each label has its own cells of the sheet. */

import { dice } from './form.ts';

export type Pen = CanvasRenderingContext2D;

const INK = '#1b2338';
const CREAM = '#fbf4e4';

interface Label {
  /** Column and row on the sheet, eight by eight. */
  readonly at: readonly [number, number];
  readonly size: readonly [number, number];
  readonly draw: (g: Pen, w: number, h: number) => void;
}

function wash(g: Pen, colour: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
}

/** Words round a middle, shrunk until they fit the room they are given. */
function words(
  g: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  room: number,
  weight = 850,
): void {
  let at = size;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = colour;
  do {
    g.font = `${String(weight)} ${String(at)}px "Mona Sans", sans-serif`;
    at -= 1;
  } while (g.measureText(text).width > room && at > 8);
  g.fillText(text, x, y);
}

function blob(
  g: Pen,
  colour: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  turn = 0,
): void {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

/** The house mark: a raccoon by the mask, the pointed cheeks and the ringed tail. */
export function raccoon(g: Pen, x: number, y: number, r: number, dark = INK, light = CREAM): void {
  const fur = '#9aa0ad';
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.lineCap = 'butt';
  for (let i = 0; i < 6; i += 1) {
    g.strokeStyle = i % 2 === 0 ? dark : fur;
    g.lineWidth = 0.46;
    g.beginPath();
    g.arc(0.62, 0.42, 0.86, 1.05 - i * 0.29, 1.05 - (i + 1.04) * 0.29, true);
    g.stroke();
  }
  for (const side of [-1, 1]) {
    blob(g, dark, side * 0.62, -0.66, 0.27, 0.33, side * 0.45);
    blob(g, fur, side * 0.61, -0.6, 0.14, 0.19, side * 0.45);
  }
  g.fillStyle = fur;
  g.beginPath();
  g.moveTo(0, -0.84);
  g.bezierCurveTo(0.6, -0.86, 0.86, -0.4, 0.88, -0.04);
  g.lineTo(1.16, 0.28);
  g.lineTo(0.86, 0.32);
  g.lineTo(0.9, 0.58);
  g.lineTo(0.56, 0.54);
  g.bezierCurveTo(0.34, 0.84, -0.34, 0.84, -0.56, 0.54);
  g.lineTo(-0.9, 0.58);
  g.lineTo(-0.86, 0.32);
  g.lineTo(-1.16, 0.28);
  g.lineTo(-0.88, -0.04);
  g.bezierCurveTo(-0.86, -0.4, -0.6, -0.86, 0, -0.84);
  g.fill();
  for (const side of [-1, 1]) {
    blob(g, light, side * 0.42, -0.34, 0.36, 0.13, side * 0.28);
    blob(g, light, side * 0.74, 0.3, 0.26, 0.13, side * 0.6);
    blob(g, dark, side * 0.45, 0.02, 0.4, 0.22, side * 0.5);
    blob(g, light, side * 0.37, -0.02, 0.1, 0.1);
    blob(g, dark, side * 0.35, -0.01, 0.05, 0.05);
  }
  blob(g, light, 0, 0.44, 0.34, 0.28);
  g.fillStyle = dark;
  g.fillRect(-0.055, -0.8, 0.11, 0.66);
  blob(g, dark, 0, 0.3, 0.14, 0.1);
  g.restore();
}

function crumb(g: Pen, w: number, h: number): void {
  wash(g, '#f6e2b8', 0, 0, w, h);
  const roll = dice(11);
  for (let i = 0; i < 130; i += 1) {
    g.globalAlpha = 0.16 + roll() * 0.26;
    const r = 0.8 + roll() ** 3 * 4;
    blob(g, '#c4924f', roll() * w, roll() * h, r, r * 0.65, roll() * 3);
  }
  g.globalAlpha = 1;
}

/** A name, a remark, and a coloured edge above and below. */
const packet =
  (
    paper: string,
    trim: string,
    name: readonly [string, string],
    remark: readonly [string, string],
  ): Label['draw'] =>
  (g, w, h) => {
    wash(g, paper, 0, 0, w, h);
    wash(g, trim, 0, 0, w, h * 0.08);
    wash(g, trim, 0, h * 0.92, w, h * 0.08);
    words(g, name[0], w / 2, h * 0.41, 60, name[1], w * 0.9);
    words(g, remark[0], w / 2, h * 0.74, 22, remark[1], w * 0.88, 700);
  };

export const ART = {
  crumb: { at: [0, 0], size: [1, 1], draw: crumb },
  gingham: {
    at: [1, 0],
    size: [1, 1],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      g.globalAlpha = 0.55;
      for (let i = 0; i < 6; i += 1) {
        wash(g, '#cf3a3d', (i * w) / 6, 0, w / 12, h);
        wash(g, '#cf3a3d', 0, (i * h) / 6, w, h / 12);
      }
      g.globalAlpha = 1;
    },
  },
  milk: {
    at: [0, 1],
    size: [1, 2],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      g.fillStyle = '#2f6fd0';
      g.beginPath();
      g.moveTo(0, h * 0.62);
      g.bezierCurveTo(w * 0.3, h * 0.55, w * 0.65, h * 0.71, w, h * 0.62);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
      words(g, 'MILK', w / 2, h * 0.27, 52, INK, w * 0.86);
      words(g, 'Whole. For now.', w / 2, h * 0.44, 20, '#2f6fd0', w * 0.88, 750);
      raccoon(g, w * 0.47, h * 0.83, 25);
    },
  },
  milkSide: {
    at: [1, 1],
    size: [1, 2],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      wash(g, '#2f6fd0', 0, h * 0.62, w, h);
      ['Label it.', 'They will', 'still drink it.'].forEach((line, i) => {
        words(g, line, w / 2, h * (0.17 + i * 0.11), 20, INK, w * 0.86, 700);
      });
      words(g, '1 litre', w / 2, h * 0.82, 26, CREAM, w * 0.7, 800);
    },
  },
  eggs: {
    at: [2, 0],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, '#ffc93c', 0, 0, w, h);
      words(g, 'TWELVE EGGS', w * 0.5, h * 0.36, 40, INK, w * 0.9);
      words(g, 'Count them now.', w * 0.5, h * 0.74, 22, INK, w * 0.8, 700);
    },
  },
  apples: {
    at: [2, 1],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      wash(g, '#3f8a3a', 0, h * 0.68, w, h);
      words(g, 'SIX APPLES', w / 2, h * 0.36, 44, '#b3201f', w * 0.88);
      words(g, 'One is always bruised.', w / 2, h * 0.84, 20, CREAM, w * 0.88, 700);
    },
  },
  noodleBowl: {
    at: [4, 0],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, '#d8382b', 0, 0, w, h);
      words(g, 'HOT NOODLES', w / 2, h * 0.36, 42, CREAM, w * 0.9);
      words(g, 'Three minutes. Allegedly.', w / 2, h * 0.75, 20, '#ffd86b', w * 0.9, 700);
    },
  },
  beans: {
    at: [4, 1],
    size: [2, 2],
    draw: (g, w, h) => {
      wash(g, '#1f7f78', 0, 0, w, h);
      wash(g, CREAM, 0, 0, w, h * 0.06);
      wash(g, CREAM, 0, h * 0.94, w, h * 0.06);
      blob(g, CREAM, w / 2, h * 0.42, w * 0.43, h * 0.27);
      words(g, 'BEANS', w / 2, h * 0.39, 70, '#c9432c', w * 0.74);
      words(g, 'Again.', w / 2, h * 0.57, 30, INK, w * 0.5, 750);
      const roll = dice(29);
      for (let i = 0; i < 12; i += 1) {
        const [x, y] = [w * (0.08 + i * 0.077), h * (0.81 + (roll() - 0.5) * 0.08)];
        blob(g, i % 2 === 0 ? '#e0733a' : '#c95526', x, y, 13, 9, roll() * 3);
        blob(g, '#f3c39d', x - 4, y - 3, 4, 2);
      }
    },
  },
  jam: {
    at: [2, 2],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, '#f6ead0', 0, 0, w, h);
      g.strokeStyle = '#9c1230';
      g.lineWidth = 5;
      g.strokeRect(8, 8, w - 16, h - 16);
      words(g, 'JAM', w / 2, h * 0.4, 62, '#9c1230', w * 0.8);
      words(g, 'Strawberry. Mine.', w / 2, h * 0.76, 22, INK, w * 0.82, 750);
    },
  },
  juice: {
    at: [6, 0],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      wash(g, '#ef7d14', 0, 0, w, h * 0.09);
      wash(g, '#ef7d14', 0, h * 0.91, w, h * 0.09);
      words(g, 'ORANGE', w / 2, h * 0.42, 50, '#d9560b', w * 0.86);
      words(g, 'No bits. We checked.', w / 2, h * 0.73, 20, INK, w * 0.88, 700);
    },
  },
  pail: {
    at: [6, 1],
    size: [2, 2],
    draw: (g, w, h) => {
      wash(g, '#fbf7ee', 0, 0, w, h);
      raccoon(g, w * 0.46, h * 0.34, 54);
      words(g, 'LONG PULL', w / 2, h * 0.7, 40, '#c9322c', w * 0.64, 900);
      words(g, 'Still warm', w / 2, h * 0.84, 22, INK, w * 0.5, 750);
    },
  },
  instantNoodles: {
    at: [0, 3],
    size: [2, 1],
    draw: packet(
      '#ffc93c',
      '#d8382b',
      ['INSTANT NOODLES', '#c4281c'],
      ['One pan. No questions.', '#1b2338'],
    ),
  },
  coffee: {
    at: [2, 3],
    size: [2, 1],
    draw: packet('#f3e6cf', '#c07a35', ['PROPER COFFEE', '#4a2413'], ['Hide this one.', '#4a2413']),
  },
  biscuits: {
    at: [4, 3],
    size: [2, 1],
    draw: packet('#fbf4e4', '#d9a441', ['BISCUITS', '#1f4f96'], ['Not sewing things.', '#1b2338']),
  },
  iceCream: {
    at: [6, 3],
    size: [2, 1],
    draw: packet(
      '#fbf4e4',
      '#ff9cbc',
      ['ICE CREAM', '#c8356b'],
      ['For when the rent wins.', '#1b2338'],
    ),
  },
  butter: {
    at: [0, 4],
    size: [2, 1],
    draw: packet(
      '#ffe58a',
      '#1f5fa8',
      ['BUTTER', '#1f5fa8'],
      ['Too hard. Then too soft.', '#1b2338'],
    ),
  },
  cheese: {
    at: [2, 4],
    size: [2, 1],
    draw: packet('#c9322c', '#ffc93c', ['CHEESE', '#fff3c9'], ['Grate it yourself.', '#fff3c9']),
  },
  pasta: {
    at: [4, 4],
    size: [2, 1],
    draw: packet('#fbf4e4', '#e8a92e', ['PASTA', '#1f4f96'], ['Fifteen minutes.', '#1b2338']),
  },
  rice: {
    at: [6, 4],
    size: [2, 1],
    draw: packet(
      '#fbf4e4',
      '#2b7a4b',
      ['LONG RICE', '#2b7a4b'],
      ['Rinse it. Rinse it again.', '#1b2338'],
    ),
  },
  tomatoes: {
    at: [0, 5],
    size: [2, 1],
    draw: packet(
      '#fbf4e4',
      '#3f8a3a',
      ['TOMATOES', '#c4281c'],
      ['Better than sad fresh ones.', '#1b2338'],
    ),
  },
  fish: {
    at: [2, 5],
    size: [2, 1],
    draw: packet('#ffc93c', '#1d4a7a', ['FISH', '#1d4a7a'], ['Dinner, technically.', '#1b2338']),
  },
  peanut: {
    at: [4, 5],
    size: [2, 1],
    draw: packet(
      '#fbf4e4',
      '#c4281c',
      ['PEANUT BUTTER', '#8a4a14'],
      ['Use a knife. You will not.', '#1b2338'],
    ),
  },
  honey: {
    at: [6, 5],
    size: [2, 1],
    draw: packet(
      '#fff3c9',
      '#e8a92e',
      ['HONEY', '#a35a08'],
      ['Gone solid. Still fine.', '#1b2338'],
    ),
  },
  hotSauce: {
    at: [0, 6],
    size: [2, 1],
    draw: packet('#fbf4e4', '#1b2338', ['HOT SAUCE', '#c4281c'], ['Not joking.', '#1b2338']),
  },
  cereal: {
    at: [4, 7],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, '#e8542f', 0, 0, w, h);
      raccoon(g, w * 0.14, h * 0.24, h * 0.18);
      words(g, 'CRUMBS', w * 0.61, h * 0.24, 52, '#fff3d6', w * 0.66);
      /* The joke has to be read across a street: two lines, as wide as the box. */
      wash(g, '#fff3d6', 0, h * 0.46, w, h * 0.54);
      words(g, 'NOW WITH', w * 0.5, h * 0.6, 40, '#c4281c', w * 0.9);
      words(g, 'LESS IN IT', w * 0.5, h * 0.85, 40, '#c4281c', w * 0.92);
    },
  },
  cerealBowl: {
    at: [6, 7],
    size: [2, 1],
    draw: (g, w, h) => {
      wash(g, '#e8542f', 0, 0, w, h);
      blob(g, '#f9a63a', w / 2, h * 0.98, w * 0.5, h * 0.92);
      blob(g, '#fbf4e4', w / 2, h * 0.42, w * 0.34, h * 0.15);
      const roll = dice(29);
      for (let i = 0; i < 46; i += 1) {
        const [turn, out] = [roll() * Math.PI * 2, Math.sqrt(roll())];
        const [x, y] = [Math.cos(turn) * out * w * 0.28, Math.sin(turn) * out * h * 0.1];
        blob(g, i % 3 === 0 ? '#c47a26' : '#e2a044', w / 2 + x, h * 0.4 + y, 9, 6, turn);
      }
      g.fillStyle = '#2f6fd0';
      g.beginPath();
      g.moveTo(w * 0.16, h * 0.42);
      g.bezierCurveTo(w * 0.2, h * 1.02, w * 0.8, h * 1.02, w * 0.84, h * 0.42);
      g.bezierCurveTo(w * 0.78, h * 0.66, w * 0.22, h * 0.66, w * 0.16, h * 0.42);
      g.fill();
    },
  },
  tea: {
    at: [2, 6],
    size: [2, 1],
    draw: packet('#fbf4e4', '#2b7a4b', ['TEA', '#2b7a4b'], ['A hundred bags. A week.', '#1b2338']),
  },
  chocolate: {
    at: [4, 6],
    size: [2, 1],
    draw: packet('#5b2a86', '#ffd86b', ['CHOCOLATE', '#ffd86b'], ['Rent money.', '#fbf4e4']),
  },
  yoghurt: {
    at: [6, 6],
    size: [2, 1],
    draw: packet('#fbf4e4', '#ffb1c8', ['YOGHURT', '#c8356b'], ['Good intentions.', '#1b2338']),
  },
  water: {
    at: [0, 7],
    size: [2, 1],
    draw: packet('#2f8fd0', '#bfe6ff', ['WATER', '#ffffff'], ['It is just water.', '#ffffff']),
  },
  fizz: {
    at: [2, 7],
    size: [2, 1],
    draw: packet('#0f9aa6', '#ffc93c', ['FIZZ', '#ffffff'], ['Everyone heard that.', '#fff3c9']),
  },
} as const satisfies Record<string, Label>;

export type LabelId = keyof typeof ART;
