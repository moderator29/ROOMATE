/**
 * The food court kit: what stands between the counters and the tables.
 * Tray stacks, the condiment station, the recycling station, a drinks
 * fridge, an espresso machine, a pastry case, a high chair, a meal on a tray
 * and squeeze bottles. Manufactured things at real sizes in the library's
 * steel, oak and glass. No lettering, no logos: the recycling slots are told
 * apart by colour and by the shape of their openings.
 */

import { filleted, lathe, panel, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { mug } from './flat-kitchen.ts';
import { sheet } from './shapes.ts';
import { bottle, GOODS, seeded, shopKit } from './shop.ts';
import type { KitRecipe } from './types.ts';

const food = shopKit('food');

/**
 * One serving tray, its pivot at its underside: a shallow base with a raised
 * lip, or (`lip` false) one rounded slab for a tray buried in a stack, where
 * only its edge shows.
 */
function tray(material: string, at: Vec3, turn: number, lip = true): Part[] {
  const [w, d] = [0.46, 0.35];
  if (!lip)
    return [place(place(slab([w, 0.016, d], 0.007, material, 1), [0, 0.008, 0]), at, [0, turn, 0])];
  return [
    place(slab([w - 0.02, 0.008, d - 0.02], 0.004, material, 1), [0, 0.004, 0]),
    place(slab([w, 0.022, 0.016], 0.007, material, 1), [0, 0.011, d / 2 - 0.008]),
    place(slab([w, 0.022, 0.016], 0.007, material, 1), [0, 0.011, -d / 2 + 0.008]),
    place(slab([0.016, 0.022, d - 0.03], 0.007, material, 1), [w / 2 - 0.008, 0.011, 0]),
    place(slab([0.016, 0.022, d - 0.03], 0.007, material, 1), [-w / 2 + 0.008, 0.011, 0]),
  ].map((part) => place(part, at, [0, turn, 0]));
}

/** A stack of ten trays, a little out of square, on a counter or a station top. */
function trayStack(): Part[] {
  return Array.from({ length: 10 }, (_, i) =>
    tray(
      i % 4 === 3 ? 'p:charcoal' : 'p:terracotta',
      [(seeded(i, 51) - 0.5) * 0.01, i * 0.016, 0],
      (seeded(i, 52) - 0.5) * 4,
      i === 9,
    ),
  ).flat();
}

/** A pump dispenser of sauce: a squat jar with a pump head and spout. */
function pumpJar(material: string, at: Vec3): Part[] {
  return [
    place(
      lathe(
        [
          [0, 0],
          [0.055, 0],
          [0.06, 0.01],
          [0.06, 0.15],
          [0.05, 0.17],
          [0, 0.17],
        ],
        16,
        material,
      ),
      at,
    ),
    place(puck(0.03, 0.03, 0.006, 'p:plastic-white', 12), [at[0], at[1] + 0.17, at[2]]),
    place(
      lathe(
        [
          [0, 0],
          [0.008, 0],
          [0.008, 0.06],
          [0, 0.06],
        ],
        8,
        'p:plastic-white',
      ),
      [at[0], at[1] + 0.2, at[2]],
    ),
    place(slab([0.05, 0.016, 0.03], 0.006, 'p:plastic-white', 1), [
      at[0],
      at[1] + 0.265,
      at[2] + 0.012,
    ]),
    place(
      sweep(
        [
          [0, 0, 0],
          [0, 0, 0.04],
          [0, -0.012, 0.055],
        ],
        0.005,
        'p:plastic-white',
        6,
      ),
      [at[0], at[1] + 0.262, at[2] + 0.02],
    ),
  ];
}

/** A cutlery caddy: a steel cup with handles standing in it. */
function caddy(at: Vec3, salt: number): Part[] {
  const out: Part[] = [
    place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.042, 0.12],
          [0.038, 0.12],
          [0.036, 0.006],
          [0, 0.006],
        ],
        16,
        'p:brushed-steel',
      ),
      at,
    ),
  ];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + salt;
    out.push(
      place(
        slab([0.012, 0.12, 0.004], 0, 'p:brushed-steel'),
        [at[0] + Math.cos(a) * 0.016, at[1] + 0.12, at[2] + Math.sin(a) * 0.016],
        [0, (a * 180) / Math.PI, (seeded(i, salt) - 0.5) * 14],
      ),
    );
  }
  return out;
}

/** The condiment station: a steel cabinet, sauce pumps, napkins, cutlery and straws. */
function condimentStation(): Part[] {
  const [w, h, d] = [1.1, 0.9, 0.5];
  const out: Part[] = [
    place(slab([w - 0.06, 0.08, d - 0.06], 0.005, 'p:charcoal', 1), [0, 0.04, 0]),
    place(slab([w, h - 0.12, d], 0.012, 'p:brushed-steel', 2), [0, 0.08 + (h - 0.12) / 2, 0]),
    place(slab([w + 0.03, 0.04, d + 0.03], 0.01, 's:oak', 2, 'x'), [0, h - 0.02, 0]),
  ];
  for (const sx of [-1, 1])
    out.push(
      place(slab([w / 2 - 0.04, h - 0.22, 0.012], 0.004, 'p:brushed-steel', 1), [
        sx * (w / 4),
        0.1 + (h - 0.22) / 2,
        d / 2 + 0.004,
      ]),
    );
  // A tray-return slot across the front, dark inside.
  out.push(
    place(slab([w - 0.3, 0.06, 0.01], 0.01, 'p:matte-black', 1), [0, h - 0.18, d / 2 + 0.012]),
  );
  ['p:tomato', 'p:lemon', 'p:warm-white'].forEach((sauce, i) =>
    out.push(...pumpJar(sauce, [-0.4 + i * 0.14, h, -0.08])),
  );
  // The napkin box with a tongue of napkin pulled up.
  out.push(
    place(slab([0.18, 0.12, 0.12], 0.012, 'p:brushed-steel', 2), [0.04, h + 0.06, -0.05]),
    place(slab([0.1, 0.05, 0.004], 0.002, 'p:paper', 1), [0.04, h + 0.135, -0.05], [0, 0, 6]),
    ...caddy([0.28, h, -0.06], 0.3),
    ...caddy([0.4, h, -0.06], 1.1),
  );
  for (let i = 0; i < 9; i += 1)
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.003, 0],
            [0.003, 0.2],
            [0, 0.2],
          ],
          6,
          i % 2 === 0 ? 'p:paper' : 'p:sage',
        ),
        [0.33 + (seeded(i, 61) - 0.5) * 0.03, h + 0.02, 0.12 + (seeded(i, 62) - 0.5) * 0.03],
        [(seeded(i, 63) - 0.5) * 10, 0, (seeded(i, 64) - 0.5) * 10],
      ),
    );
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.03, 0],
          [0.03, 0.12],
          [0, 0.12],
        ],
        14,
        'glass:clear',
      ),
      [0.33, h, 0.12],
    ),
  );
  return out;
}

/** The recycling station: three openings in an oak-faced cabinet, each with its own colour and shape. */
function recyclingStation(): Part[] {
  const [w, h, d] = [1.2, 1.0, 0.45];
  const out: Part[] = [
    place(slab([w - 0.04, 0.06, d - 0.04], 0.005, 'p:charcoal', 1), [0, 0.03, 0]),
    place(slab([w, h - 0.1, d], 0.012, 's:oak', 2, 'y'), [0, 0.06 + (h - 0.1) / 2, 0]),
    place(slab([w + 0.02, 0.04, d + 0.02], 0.01, 'p:powder-black', 2), [0, h - 0.02, 0]),
  ];
  const bays: { colour: string; mouth: Vec3 }[] = [
    { colour: 'p:sage', mouth: [0.24, 0.07, 0.01] },
    { colour: 'p:soft-blue', mouth: [0.12, 0.12, 0.01] },
    { colour: 'p:charcoal', mouth: [0.26, 0.16, 0.01] },
  ];
  bays.forEach(({ colour, mouth }, i) => {
    const x = (i - 1) * (w / 3);
    out.push(
      place(slab([w / 3 - 0.04, 0.32, 0.012], 0.01, colour, 2), [x, h - 0.22, d / 2 + 0.004]),
      place(slab(mouth, Math.min(mouth[0], mouth[1]) / 2.2, 'p:matte-black', 2), [
        x,
        h - 0.2,
        d / 2 + 0.012,
      ]),
      // The door below, with its finger pull.
      place(slab([w / 3 - 0.04, h - 0.5, 0.012], 0.006, 's:oak', 1, 'y'), [
        x,
        0.08 + (h - 0.5) / 2,
        d / 2 + 0.004,
      ]),
      place(slab([0.1, 0.014, 0.014], 0.005, 'p:powder-black', 1), [x, h - 0.44, d / 2 + 0.014]),
    );
  });
  out.push(
    ...trayStack()
      .slice(0, 5)
      .map((part) => place(part, [0.3, h, -0.02], [0, 0, 0], [0.8, 1, 0.8])),
  );
  return out;
}

/** A drinks can: a plain turned cylinder, light enough for a stocked fridge. */
function can(material: string, at: Vec3): Part {
  return place(
    lathe(
      [
        [0, 0],
        [0.03, 0],
        [0.033, 0.01],
        [0.033, 0.11],
        [0.028, 0.12],
        [0, 0.12],
      ],
      10,
      material,
    ),
    at,
  );
}

/** An upright drinks fridge: a glass door, a lit strip and four shelves of bottles and cans. */
function drinksFridge(): Part[] {
  const [w, h, d] = [0.62, 1.95, 0.66];
  const out: Part[] = [
    place(slab([w, 0.1, d - 0.04], 0.006, 'p:charcoal', 1), [0, 0.05, -0.01]),
    place(slab([0.03, h - 0.1, d], 0.01, 'p:graphite', 1), [
      -w / 2 + 0.015,
      0.1 + (h - 0.1) / 2,
      0,
    ]),
    place(slab([0.03, h - 0.1, d], 0.01, 'p:graphite', 1), [w / 2 - 0.015, 0.1 + (h - 0.1) / 2, 0]),
    place(slab([w, 0.2, d], 0.012, 'p:graphite', 2), [0, h - 0.1, 0]),
    place(slab([w - 0.06, h - 0.3, 0.02], 0.004, 'p:plastic-white', 1), [
      0,
      0.1 + (h - 0.3) / 2,
      -d / 2 + 0.01,
    ]),
    place(slab([w - 0.1, 0.012, 0.03], 0.004, 'p:led-warm', 1), [0, h - 0.21, d / 2 - 0.08]),
    // The door: a steel frame round clear glass, a long bar handle.
    place(slab([w, h - 0.32, 0.01], 0.004, 'glass:clear', 1), [
      0,
      0.1 + (h - 0.32) / 2,
      d / 2 - 0.01,
    ]),
    place(slab([w, 0.04, 0.03], 0.008, 'p:brushed-steel', 1), [0, 0.12, d / 2]),
    place(slab([w, 0.04, 0.03], 0.008, 'p:brushed-steel', 1), [0, h - 0.22, d / 2]),
    place(slab([0.035, h - 0.32, 0.03], 0.008, 'p:brushed-steel', 1), [
      -w / 2 + 0.0175,
      0.1 + (h - 0.32) / 2,
      d / 2,
    ]),
    place(slab([0.035, h - 0.32, 0.03], 0.008, 'p:brushed-steel', 1), [
      w / 2 - 0.0175,
      0.1 + (h - 0.32) / 2,
      d / 2,
    ]),
    sweep(
      filleted(
        [
          [w / 2 - 0.06, 0.7, d / 2 + 0.01],
          [w / 2 - 0.06, 0.7, d / 2 + 0.05],
          [w / 2 - 0.06, 1.3, d / 2 + 0.05],
          [w / 2 - 0.06, 1.3, d / 2 + 0.01],
        ],
        0.02,
        3,
      ),
      0.01,
      'p:brushed-steel',
      8,
    ),
  ];
  [0.2, 0.62, 1.04, 1.44].forEach((y, row) => {
    out.push(place(slab([w - 0.07, 0.012, d - 0.12], 0.003, 'p:chrome', 1), [0, y, -0.03]));
    for (let i = 0; i < 6; i += 1) {
      const x = -0.22 + i * 0.088;
      const colour = GOODS[(i * 3 + row * 5) % GOODS.length] ?? 'p:cream';
      out.push(
        row % 2 === 0
          ? bottle(0.25, 0.032, colour, [x, y + 0.006, 0.1])
          : can(colour, [x, y + 0.006, 0.1]),
      );
    }
  });
  return out;
}

/** An espresso machine: a steel body, two groups with handles, a steam wand, cups warming on top. */
function espressoMachine(): Part[] {
  const [w, h, d] = [0.72, 0.46, 0.52];
  const out: Part[] = [
    place(slab([w, 0.08, d], 0.02, 'p:brushed-steel', 2), [0, 0.04, 0]),
    place(slab([w, h - 0.16, d - 0.12], 0.03, 'p:brushed-steel', 2), [
      0,
      0.08 + (h - 0.16) / 2,
      -0.06,
    ]),
    place(slab([w - 0.02, 0.08, d - 0.02], 0.02, 'p:graphite', 2), [0, h - 0.04, 0]),
    place(slab([w - 0.14, 0.012, 0.2], 0.004, 'p:graphite', 1), [0, 0.084, 0.13]),
    place(slab([w - 0.16, 0.01, 0.06], 0.002, 'p:screen-on', 1), [0, h - 0.04, 0.24], [-70, 0, 0]),
  ];
  for (const sx of [-1, 1]) {
    const x = sx * 0.16;
    out.push(
      place(puck(0.05, 0.05, 0.01, 'p:chrome', 18), [x, h - 0.15, 0.13]),
      place(puck(0.042, 0.03, 0.008, 'p:chrome', 18), [x, h - 0.18, 0.13]),
      place(
        sweep(
          [
            [0, 0, 0],
            [0, -0.01, 0.13],
          ],
          0.011,
          'p:matte-black',
          10,
        ),
        [x, h - 0.17, 0.17],
      ),
      ...mug('p:warm-white', [x, 0.09, 0.13], 30),
    );
  }
  out.push(
    place(
      sweep(
        filleted(
          [
            [0.3, h - 0.12, 0.08],
            [0.33, h - 0.12, 0.15],
            [0.33, 0.16, 0.18],
          ],
          0.04,
          4,
        ),
        0.006,
        'p:chrome',
        8,
      ),
      [0, 0, 0],
    ),
  );
  for (let i = 0; i < 2; i += 1)
    out.push(...mug(i % 2 === 0 ? 'p:warm-white' : 'p:clay', [-0.12 + i * 0.24, h, -0.06], i * 40));
  return out;
}

/** A croissant: a crescent of swollen segments, baked golden. */
function croissant(at: Vec3, turn: number): Part {
  const body = lathe(
    [
      [0, -0.03],
      [0.012, -0.028],
      [0.02, -0.012],
      [0.022, 0.005],
      [0.018, 0.02],
      [0.008, 0.03],
      [0, 0.031],
    ],
    12,
    'p:crust',
  );
  for (let i = 0; i < body.position.length; i += 3) {
    const y = body.position[i + 1] ?? 0;
    const swell = 1 + 0.25 * Math.cos(y * 160);
    const bendAngle = y * 14;
    const x = (body.position[i] ?? 0) * swell;
    body.position[i] = x * Math.cos(bendAngle) + 0.06 * (1 - Math.cos(bendAngle));
    body.position[i + 1] = y * 1.6;
    body.position[i + 2] = (body.position[i + 2] ?? 0) * swell;
  }
  return place(body, at, [0, turn, 90], [1, 1, 0.8]);
}

/** A domed bun. */
function bun(radius: number, material: string, at: Vec3): Part {
  return place(
    lathe(
      [
        [0, 0],
        [radius, 0],
        [radius * 1.02, radius * 0.25],
        [radius * 0.8, radius * 0.6],
        [0, radius * 0.72],
      ],
      14,
      material,
    ),
    at,
  );
}

/** A pastry case: a counter-top cabinet, curved front glass, two trays of pastries. */
function pastryCase(): Part[] {
  const [w, d] = [0.9, 0.5];
  const glassHeight = 0.36;
  const out: Part[] = [
    place(slab([w, 0.08, d], 0.012, 'p:powder-black', 2), [0, 0.04, 0]),
    place(slab([w - 0.04, 0.02, d - 0.04], 0.004, 's:marble', 1), [0, 0.09, 0]),
    place(slab([w, 0.03, d * 0.55], 0.01, 'p:powder-black', 2), [0, 0.08 + glassHeight, -d * 0.2]),
    place(slab([0.02, glassHeight, d - 0.02], 0.004, 'glass:clear', 1), [
      -w / 2 + 0.01,
      0.08 + glassHeight / 2,
      0,
    ]),
    place(slab([0.02, glassHeight, d - 0.02], 0.004, 'glass:clear', 1), [
      w / 2 - 0.01,
      0.08 + glassHeight / 2,
      0,
    ]),
    sheet(
      (u, v) => {
        const a = v * Math.PI * 0.5;
        return [
          (u - 0.5) * (w - 0.04),
          0.08 + Math.sin(a) * glassHeight,
          d / 2 - 0.01 - (1 - Math.cos(a)) * d * 0.45,
        ];
      },
      1,
      8,
      0.006,
      'glass:clear',
    ),
    place(slab([w - 0.08, 0.008, 0.2], 0.003, 'p:brushed-steel', 1), [0, 0.104, 0.06]),
    place(slab([w - 0.08, 0.008, 0.16], 0.003, 'p:brushed-steel', 1), [0, 0.104, -0.14]),
    place(slab([w - 0.08, 0.01, 0.18], 0.003, 's:marble', 1), [0, 0.26, -0.12]),
  ];
  for (let i = 0; i < 6; i += 1)
    out.push(croissant([-0.33 + i * 0.13, 0.13, 0.06], (seeded(i, 71) - 0.5) * 30));
  for (let i = 0; i < 6; i += 1)
    out.push(bun(0.04, i % 2 === 0 ? 'p:crust' : 'p:crumb', [-0.33 + i * 0.13, 0.108, -0.14]));
  for (let i = 0; i < 5; i += 1) out.push(bun(0.035, 'p:crust', [-0.3 + i * 0.15, 0.265, -0.12]));
  return out;
}

/** A child's high chair: splayed oak legs, a moulded seat, a tray in front. */
function highChair(): Part[] {
  const seatY = 0.56;
  const out: Part[] = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      out.push(
        sweep(
          [
            [sx * 0.24, 0, sz * 0.24],
            [sx * 0.15, seatY, sz * 0.14],
          ],
          0.016,
          's:oak',
          10,
        ),
      );
  for (const sz of [-1, 1])
    out.push(
      sweep(
        [
          [-0.21, 0.2, sz * 0.21],
          [0.21, 0.2, sz * 0.21],
        ],
        0.012,
        's:oak',
        8,
      ),
    );
  out.push(
    place(slab([0.36, 0.03, 0.34], 0.012, 's:oak', 2, 'x'), [0, seatY + 0.015, 0]),
    place(slab([0.34, 0.3, 0.025], 0.02, 's:oak', 2, 'y'), [0, seatY + 0.2, -0.16], [-8, 0, 0]),
    place(slab([0.03, 0.14, 0.26], 0.01, 's:oak', 2), [-0.17, seatY + 0.1, 0.01]),
    place(slab([0.03, 0.14, 0.26], 0.01, 's:oak', 2), [0.17, seatY + 0.1, 0.01]),
    place(slab([0.44, 0.022, 0.22], 0.01, 'p:plastic-white', 2), [0, seatY + 0.19, 0.22]),
    place(slab([0.44, 0.03, 0.014], 0.006, 'p:plastic-white', 1), [0, seatY + 0.205, 0.33]),
    place(slab([0.36, 0.014, 0.012], 0.006, 'p:plastic-white', 1), [0, seatY + 0.205, 0.115]),
  );
  return out;
}

/** A meal on a tray: a burger, a cone of fries, a lidded cup with a straw and a napkin. */
function mealTray(): Part[] {
  const out: Part[] = [...tray('p:terracotta', [0, 0, 0], 0)];
  const y = 0.008;
  // The burger, built up layer by layer.
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.05, 0],
          [0.052, 0.012],
          [0, 0.016],
        ],
        14,
        'p:crust',
      ),
      [-0.1, y, 0.02],
    ),
    place(puck(0.054, 0.016, 0.006, 'p:soil', 14), [-0.1, y + 0.016, 0.02]),
    place(slab([0.085, 0.004, 0.085], 0.002, 'p:ochre', 1), [-0.1, y + 0.034, 0.02], [0, 45, 0]),
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const r = 0.03 + v * 0.03;
        return [
          -0.1 + Math.cos(a) * r,
          y + 0.037 + Math.sin(a * 5) * 0.003 * v,
          0.02 + Math.sin(a) * r,
        ];
      },
      20,
      2,
      0.002,
      'p:leaf',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.052, 0],
          [0.054, 0.012],
          [0.045, 0.03],
          [0.025, 0.04],
          [0, 0.042],
        ],
        14,
        'p:crust',
      ),
      [-0.1, y + 0.04, 0.02],
    ),
  );
  // Fries in a card cone.
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.035, 0],
          [0.045, 0.1],
          [0.041, 0.1],
          [0.031, 0.004],
          [0, 0.004],
        ],
        14,
        'p:tomato',
      ),
      [0.06, y, 0.06],
    ),
  );
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    out.push(
      place(
        slab([0.008, 0.07, 0.008], 0, 'p:lemon'),
        [0.06 + Math.cos(a) * 0.02, y + 0.11, 0.06 + Math.sin(a) * 0.02],
        [(seeded(i, 81) - 0.5) * 24, 0, (seeded(i, 82) - 0.5) * 24],
      ),
    );
  }
  // The cup, its lid and straw.
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.036, 0],
          [0.046, 0.16],
          [0, 0.16],
        ],
        16,
        'p:warm-white',
      ),
      [0.14, y, -0.07],
    ),
    place(puck(0.049, 0.012, 0.004, 'p:plastic-white', 16), [0.14, y + 0.158, -0.07]),
    place(
      lathe(
        [
          [0, 0],
          [0.004, 0],
          [0.004, 0.1],
          [0, 0.1],
        ],
        6,
        'p:sage',
      ),
      [0.15, y + 0.16, -0.07],
      [0, 0, -8],
    ),
    place(panel(0.12, 0.12, 'p:paper', [0, 0, 1, 1], 'y'), [-0.12, y + 0.002, -0.1], [0, 20, 0]),
  );
  return out;
}

/** A pair of squeeze bottles, red and yellow, nozzles up. */
function squeezeBottles(): Part[] {
  const squeeze = (material: string, x: number): Part[] => [
    place(
      lathe(
        [
          [0, 0],
          [0.026, 0],
          [0.03, 0.01],
          [0.03, 0.15],
          [0.022, 0.18],
          [0, 0.18],
        ],
        14,
        material,
      ),
      [x, 0, 0],
    ),
    place(puck(0.016, 0.018, 0.004, 'p:plastic-white', 12), [x, 0.18, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.008, 0],
          [0.002, 0.04],
          [0, 0.04],
        ],
        8,
        'p:plastic-white',
      ),
      [x, 0.198, 0],
    ),
  ];
  return [...squeeze('p:tomato', -0.035), ...squeeze('p:lemon', 0.035)];
}

export const FOOD: readonly KitRecipe[] = [
  food(
    'tray-stack',
    'Stack of serving trays',
    'prop',
    'surface',
    ['court'],
    'On the station by each counter',
    trayStack,
  ),
  food(
    'condiment-station',
    'Condiment station',
    'furniture',
    'floor',
    ['court'],
    'Between the counters and the tables',
    condimentStation,
  ),
  food(
    'recycling-station',
    'Recycling station',
    'furniture',
    'floor',
    ['court'],
    'At the edge of the seating, where trays go back',
    recyclingStation,
  ),
  food(
    'drinks-fridge',
    'Drinks fridge',
    'furniture',
    'floor',
    ['court', 'cafe'],
    'Behind every food counter and cafe',
    drinksFridge,
  ),
  food(
    'espresso-machine',
    'Espresso machine',
    'furniture',
    'surface',
    ['court', 'cafe'],
    'On cafe counters',
    espressoMachine,
  ),
  food(
    'pastry-case',
    'Pastry case',
    'furniture',
    'surface',
    ['court', 'cafe'],
    'On cafe and bakery counters',
    pastryCase,
  ),
  food(
    'high-chair',
    'High chair',
    'prop',
    'floor',
    ['court', 'seat'],
    'At the food court tables',
    highChair,
  ),
  food(
    'meal-tray',
    'Meal on a tray',
    'prop',
    'surface',
    ['court'],
    'On food court tables, carried by diners',
    mealTray,
  ),
  food(
    'squeeze-bottles',
    'Squeeze bottles',
    'prop-small',
    'surface',
    ['court'],
    'On counters and tables',
    squeezeBottles,
  ),
];
