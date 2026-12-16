/**
 * Riverside International: every prop in the terminal and on the apron.
 *
 * From `docs/design/AIRPORT.md` §8 and the quality bar (`docs/QUALITY-BAR.md`):
 * steel, glass and polished paint carry a highlight (`gloss`, `glass`), the
 * screens glow, and nothing is a flat block where the real thing has parts.
 * The airline is ROOMATE's own (`content/flight/livery.ts`): its one mark,
 * the app icon's gold ring under a gold crown, on night indigo. No other
 * livery, no logo, no lettering anywhere: a board row is a shape of a row.
 *
 * Front is +Z in every builder, as it is everywhere in the kit.
 */

import {
  AIRPORT_COLOURS,
  GATE_SEAT_PITCH,
  GATE_SEAT_Y,
  PROPS,
  type InteriorObjectDef,
} from '@roomate/content';
import { ball, box, cone, cylinder, decal, round, type Part, type Vec3 } from '../shapes.tsx';

const C = AIRPORT_COLOURS;

/** A steel tube standing between two heights. */
function post(at: Vec3, height: number, radius = 0.03, colour: string = C.steel): Part {
  return cylinder(colour, [at[0], at[1] + height / 2, at[2]], [radius, radius, height], {
    surface: 'gloss',
  });
}

/** A wheel lying on its side along X: tyre, rim and hub. */
function wheel(x: number, z: number, radius: number, width = 0.12): Part[] {
  const turn: Vec3 = [0, 0, Math.PI / 2];
  return [
    cylinder(C.rubber, [x, radius, z], [radius, radius, width], { turn }),
    cylinder(
      C.steel,
      [x + (x > 0 ? 0.01 : -0.01), radius, z],
      [radius * 0.55, radius * 0.55, width + 0.01],
      {
        turn,
        surface: 'gloss',
      },
    ),
  ];
}

/**
 * ROOMATE's mark facing +Z, centred on `at`: a gold ring (a disc with the
 * ground's colour inside it) and a crown of three points on a band sat on
 * top of it. `ground` is the panel it is on, so the ring reads as a ring;
 * `facing` -1 turns it to face -Z, for the far side of a tail.
 */
function roomateMark(
  at: Vec3,
  size: number,
  gold: string,
  ground: string,
  facing: 1 | -1 = 1,
): Part[] {
  const [x, y, z] = at;
  const r = size * 0.32;
  const face: Vec3 = [Math.PI / 2, 0, 0];
  const crownY = y + r * 1.12;
  return [
    cylinder(gold, [x, y, z], [r, r, 0.02], { turn: face, surface: 'gloss' }),
    cylinder(ground, [x, y, z + facing * 0.006], [r * 0.58, r * 0.58, 0.02], { turn: face }),
    box(gold, [x, crownY, z], [r * 1.5, r * 0.26, 0.02], { surface: 'gloss' }),
    ...[-1, 0, 1].map((k) =>
      cone(
        gold,
        [x + k * r * 0.62, crownY + r * (k === 0 ? 0.44 : 0.34), z],
        [r * 0.24, r * (k === 0 ? 0.62 : 0.44)],
      ),
    ),
  ];
}

/* ------------------------------------------------------------- landside */

/** A check-in desk: timber front, a stone top, a screen and a scale beside it. */
export function checkinDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  /* Desks one and two serve the ROOMATE mainline, three and four ROOMATE Hop, as the wall behind says. */
  const number = Number(/(\d+)$/.exec(o.id)?.[1] ?? '1');
  const mainline = number <= 2;
  const accent = C.brandGold;
  const header = mainline ? C.brand : C.brandGold;
  const markGold = mainline ? C.brandGold : C.brand;
  const body = w * 0.62;
  const front = d / 2;
  return [
    /* The carcass: a cream composite front over a dark recessed kick plate. */
    round(C.wallUpper, [0, h / 2 + 0.05, 0], [body, h - 0.1, d]),
    box(C.wallLower, [0, 0.05, -0.04], [body - 0.06, 0.1, d - 0.08]),
    /* Timber end panels, proud of the front. */
    box(C.timber, [-body / 2 - 0.02, h / 2, 0.02], [0.05, h, d + 0.04], { surface: 'gloss' }),
    box(C.timber, [body / 2 + 0.02, h / 2, 0.02], [0.05, h, d + 0.04], { surface: 'gloss' }),
    /* A carrier strip lit along the front, under the transaction ledge. */
    box(accent, [0, h - 0.2, front + 0.005], [body - 0.08, 0.05, 0.01], { surface: 'glow' }),
    /* The agent's worktop, and the raised stone ledge a passenger leans on. */
    box(C.stone, [0, h - 0.12, -0.06], [body, 0.04, d - 0.12], { surface: 'gloss' }),
    box(C.stone, [0, h + 0.02, front - 0.1], [body + 0.08, 0.04, 0.3], { surface: 'gloss' }),
    box(C.steel, [0, h - 0.05, front - 0.2], [body, 0.12, 0.02], { surface: 'gloss' }),
    /* The scale on the passenger's side, flush steel top and its readout. */
    box(C.steelDark, [w * 0.38, 0.16, 0.05], [w * 0.26, 0.32, d * 0.9]),
    box(C.steel, [w * 0.38, 0.33, 0.05], [w * 0.26, 0.02, d * 0.86], { surface: 'gloss' }),
    box(C.boardFace, [w * 0.38, 0.52, front - 0.02], [0.2, 0.1, 0.03]),
    box(C.gateGo, [w * 0.38, 0.52, front], [0.14, 0.05, 0.01], { surface: 'glow' }),
    /* The agent's screen, back to the passenger, and a card reader facing them. */
    box(PROPS.charcoal, [-w * 0.12, h + 0.2, -d * 0.2], [0.42, 0.28, 0.03], { turn: [0.15, 0, 0] }),
    post([-w * 0.12, h, -d * 0.24], 0.08, 0.02, C.steelDark),
    box(PROPS.charcoal, [w * 0.18, h + 0.07, front - 0.12], [0.09, 0.06, 0.14], {
      turn: [-0.35, 0, 0],
    }),
    /* A tag printer and a stack of tags. */
    box(C.fuselage, [-w * 0.02, h + 0.07, -d * 0.2], [0.16, 0.1, 0.12]),
    box(C.signYellow, [-w * 0.02, h + 0.125, -d * 0.2], [0.1, 0.01, 0.06]),
    /* The desk's header on a steel stem: the carrier's mark, lit. */
    post([-body / 2 + 0.12, h + 0.04, -d * 0.3], 0.9, 0.025, C.steelDark),
    box(header, [-body / 2 + 0.36, h + 1.0, -d * 0.3], [0.62, 0.26, 0.06], {
      surface: 'gloss',
    }),
    box(accent, [-body / 2 + 0.36, h + 0.875, -d * 0.3 + 0.032], [0.6, 0.02, 0.005], {
      surface: 'glow',
    }),
    ...roomateMark([-body / 2 + 0.36, h + 0.98, -d * 0.3 + 0.035], 0.3, markGold, header),
  ];
}

/** The wall behind the desks: carrier panels and their marks, lit from above. */
export function checkinBackdrop(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const half = w / 2;
  return [
    /* The mainline's half in indigo, the Hop's in gold: one airline, two lines. */
    box(C.brand, [-half / 2, h / 2, 0], [half - 0.06, h, d]),
    box(C.brandGold, [half / 2, h / 2, 0], [half - 0.06, h, d]),
    box(C.brandGold, [-half / 2, h - 0.12, d / 2 + 0.01], [half - 0.06, 0.06, 0.01]),
    box(C.brand, [half / 2, h - 0.12, d / 2 + 0.01], [half - 0.06, 0.06, 0.01]),
    ...roomateMark([-half / 2, h * 0.6, d / 2 + 0.02], 1.1, C.brandGold, C.brand),
    ...roomateMark([half / 2, h * 0.6, d / 2 + 0.02], 1.1, C.brand, C.brandGold),
    /* A light strip along the top. */
    box(C.boardLit, [0, h + 0.03, 0.06], [w, 0.04, 0.06], { surface: 'glow' }),
  ];
}

/** The bag belt behind the desks, with its rubber flaps at the east end. */
export function bagBelt(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(C.steel, [0, h / 2 - 0.04, 0], [w, h - 0.08, d], { surface: 'gloss' }),
    box(C.rubber, [0, h - 0.03, 0], [w - 0.1, 0.06, d - 0.12]),
    /* The flap tunnel the bags go into. */
    box(C.steelDark, [w / 2 - 0.35, h + 0.35, 0], [0.7, 0.7, d + 0.1]),
  ];
  for (let i = 0; i < 6; i += 1) {
    parts.push(
      box(
        C.rubber,
        [w / 2 - 0.71, h + 0.22, -d / 2 + 0.12 + i * ((d - 0.2) / 5)],
        [0.02, 0.44, 0.1],
      ),
    );
  }
  /* Two cases on the belt, on their way. */
  parts.push(
    round(C.coral, [-w * 0.2, h + 0.2, 0], [0.5, 0.34, 0.26]),
    round(C.navy, [w * 0.12, h + 0.16, 0.02], [0.44, 0.28, 0.24]),
    box(C.brandGold, [w * 0.12, h + 0.32, 0.02], [0.12, 0.04, 0.03]),
  );
  return parts;
}

/**
 * The departures board: a navy screen in a steel frame, six gold rows with
 * a time block, a destination bar and a status lamp, one row lit. No words.
 */
export function departuresBoard(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    box(C.steelDark, [0, h / 2, 0], [w + 0.1, h + 0.1, 0.08], { surface: 'gloss' }),
    box(C.boardFace, [0, h / 2, 0.042], [w, h, 0.01], { surface: 'glow' }),
    box(C.boardText, [0, h - 0.12, 0.05], [w * 0.9, 0.05, 0.005], { surface: 'glow' }),
  ];
  const rows = 6;
  const pitch = (h - 0.3) / rows;
  for (let i = 0; i < rows; i += 1) {
    const y = h - 0.28 - pitch * i;
    const lit = i === 1;
    parts.push(
      box(lit ? C.boardLit : C.boardRow, [0, y, 0.05], [w * 0.94, pitch * 0.74, 0.004], {
        surface: 'glow',
      }),
      box(C.boardText, [-w * 0.38, y, 0.054], [w * 0.12, pitch * 0.36, 0.004], { surface: 'glow' }),
      box(C.boardText, [-w * 0.08, y, 0.054], [w * 0.32 - (i % 3) * 0.08, pitch * 0.28, 0.004], {
        surface: 'glow',
      }),
      box(i === 3 ? C.coral : C.gateGo, [w * 0.4, y, 0.054], [w * 0.06, pitch * 0.36, 0.004], {
        surface: 'glow',
      }),
    );
  }
  return parts;
}

/** A self check-in kiosk: a slim white column, a tilted glowing screen, a slot. */
export function checkinKiosk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.fuselage, [0, h * 0.42, 0], [w, h * 0.84, d * 0.8], { surface: 'gloss' }),
    box(C.brand, [0, h * 0.84 + 0.02, 0], [w, 0.04, d * 0.8]),
    box(PROPS.charcoal, [0, h * 0.9, d * 0.1], [w * 0.92, h * 0.2, 0.06], { turn: [-0.4, 0, 0] }),
    box(PROPS.screen, [0, h * 0.9, d * 0.14], [w * 0.8, h * 0.16, 0.01], {
      turn: [-0.4, 0, 0],
      surface: 'glow',
    }),
    box(PROPS.charcoal, [0, h * 0.6, d * 0.41], [w * 0.5, 0.03, 0.02]),
    box(C.brandGold, [w * 0.3, h * 0.5, d * 0.41], [0.08, 0.08, 0.02], { surface: 'glow' }),
  ];
}

/** The information desk: a round-ended timber counter, a steel band, a sign post. */
export function infoDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.timber, [0, h / 2, 0], [w, h, d]),
    round(C.stone, [0, h + 0.02, 0], [w + 0.08, 0.04, d + 0.08], { surface: 'gloss' }),
    box(C.steel, [0, h * 0.25, d / 2 + 0.005], [w * 0.9, 0.05, 0.01], { surface: 'gloss' }),
    post([w / 2 - 0.2, h, -d / 2 + 0.2], 1.1, 0.025),
    ball(C.paleBlue, [w / 2 - 0.2, h + 1.25, -d / 2 + 0.2], 0.18, { surface: 'glow' }),
    box(PROPS.charcoal, [-w * 0.2, h + 0.18, -d * 0.15], [0.42, 0.28, 0.03]),
  ];
}

/** The front doors: two glass leaves in a steel frame, and the air curtain over them. */
export function slidingDoor(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    post([-w / 2, 0, 0], h, 0.05),
    post([w / 2, 0, 0], h, 0.05),
    box(C.steel, [0, h + 0.1, 0], [w + 0.2, 0.2, 0.2], { surface: 'gloss' }),
    box(C.glass, [-w / 4 - 0.35, h / 2, 0], [w / 2 - 0.08, h - 0.04, 0.03], { surface: 'glass' }),
    box(C.glass, [w / 4 + 0.35, h / 2, 0], [w / 2 - 0.08, h - 0.04, 0.03], { surface: 'glass' }),
    box(C.steelDark, [0, h + 0.28, 0.06], [w, 0.12, 0.2]),
  ];
}

/** A luggage trolley bay: three trolleys nested in a row. */
export function luggageTrolley(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [];
  for (let i = 0; i < 3; i += 1) {
    const x = -w / 2 + 0.3 + i * ((w - 0.6) / 2);
    parts.push(
      box(C.steel, [x, 0.28, 0], [0.5, 0.04, 0.6], { surface: 'gloss' }),
      box(C.steel, [x, h * 0.55, -0.28], [0.5, h * 0.6, 0.03], { surface: 'gloss' }),
      cylinder(C.brand, [x, h, -0.3], [0.025, 0.025, 0.5], { turn: [0, 0, Math.PI / 2] }),
      ...[-0.2, 0.2].flatMap((dx) => [
        cylinder(C.rubber, [x + dx, 0.07, 0.24], [0.07, 0.07, 0.04], { turn: [0, 0, Math.PI / 2] }),
        cylinder(C.rubber, [x + dx, 0.07, -0.24], [0.07, 0.07, 0.04], {
          turn: [0, 0, Math.PI / 2],
        }),
      ]),
    );
  }
  return parts;
}

/* -------------------------------------------------------------- security */

/** Three pass gates across the gap: steel pillars, glass flaps, a green lamp each. */
export function passGate(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lanes = 3;
  const pitch = w / lanes;
  const parts: Part[] = [];
  for (let i = 0; i <= lanes; i += 1) {
    const x = -w / 2 + i * pitch;
    parts.push(
      round(C.steel, [x, h / 2, 0], [0.18, h, d], { surface: 'gloss' }),
      box(PROPS.charcoal, [x, h + 0.01, 0], [0.16, 0.02, d * 0.9]),
      box(C.gateGo, [x, h + 0.025, d * 0.35], [0.1, 0.01, 0.08], { surface: 'glow' }),
    );
    if (i < lanes) {
      parts.push(
        box(C.glass, [x + pitch * 0.25, h * 0.7, 0], [pitch * 0.4, h * 0.6, 0.02], {
          surface: 'glass',
        }),
        box(C.glass, [x + pitch * 0.75, h * 0.7, 0], [pitch * 0.4, h * 0.6, 0.02], {
          surface: 'glass',
        }),
      );
    }
  }
  return parts;
}

/** The tray table: steel legs, a roller top, grey trays waiting at one end. */
export function trayTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [box(C.steel, [0, h - 0.04, 0], [w, 0.06, d], { surface: 'gloss' })];
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) {
    for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) parts.push(post([x, 0, z], h - 0.07, 0.025));
  }
  for (let x = -w / 2 + 0.15; x < w / 2 - 0.1; x += 0.18) {
    parts.push(
      cylinder(C.steelDark, [x, h, 0], [0.025, 0.025, d - 0.06], { turn: [Math.PI / 2, 0, 0] }),
    );
  }
  /* A stack of trays, and two in use with a bag and a phone in them. */
  for (let i = 0; i < 4; i += 1) {
    parts.push(box(C.tray, [-w / 2 + 0.35, h + 0.04 + i * 0.05, 0], [0.5, 0.05, 0.38]));
  }
  parts.push(
    box(C.tray, [-0.2, h + 0.05, 0], [0.5, 0.06, 0.38]),
    round(C.brand, [-0.2, h + 0.14, 0], [0.34, 0.14, 0.2]),
    box(C.tray, [0.45, h + 0.05, 0], [0.5, 0.06, 0.38]),
    box(PROPS.charcoal, [0.45, h + 0.09, 0], [0.08, 0.015, 0.15]),
  );
  return parts;
}

/** The X-ray tunnel: a pale housing, rubber flaps, and the officer's screen. */
export function xrayTunnel(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.fuselage, [0, h / 2 + 0.2, 0], [w, h - 0.4, d], { surface: 'gloss' }),
    box(C.steelDark, [0, 0.1, 0], [w * 0.9, 0.2, d * 0.8]),
    box(C.rubber, [-w / 2 - 0.005, h * 0.55, 0], [0.01, h * 0.5, d * 0.7]),
    box(C.rubber, [w / 2 + 0.005, h * 0.55, 0], [0.01, h * 0.5, d * 0.7]),
    box(C.brand, [0, h + 0.02, 0], [w, 0.04, d]),
    /* The screen on its arm, facing the officer at +Z. */
    post([w * 0.3, h, -d * 0.6], 0.3, 0.02, C.steelDark),
    box(PROPS.charcoal, [w * 0.3, h + 0.42, -d * 0.6], [0.5, 0.32, 0.04]),
    box(C.paleBlue, [w * 0.3, h + 0.42, -d * 0.6 - 0.022], [0.44, 0.26, 0.004], {
      surface: 'glow',
      turn: [0, Math.PI, 0],
    }),
    box(C.coral, [w * 0.3 + 0.06, h + 0.44, -d * 0.6 - 0.024], [0.14, 0.1, 0.004], {
      surface: 'glow',
      turn: [0, Math.PI, 0],
    }),
  ];
}

/** The walk-through arch: two pale pillars, a lintel and the lamp on top. */
export function securityArch(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.fuselage, [-w / 2 + 0.08, h / 2, 0], [0.16, h, d], { surface: 'gloss' }),
    round(C.fuselage, [w / 2 - 0.08, h / 2, 0], [0.16, h, d], { surface: 'gloss' }),
    round(C.fuselage, [0, h - 0.1, 0], [w, 0.2, d], { surface: 'gloss' }),
    box(C.gateGo, [0, h + 0.03, 0], [0.24, 0.05, 0.1], { surface: 'glow' }),
    box(C.steelDark, [-w / 2 + 0.08, h * 0.45, d / 2 + 0.005], [0.08, h * 0.7, 0.01]),
    box(C.steelDark, [w / 2 - 0.08, h * 0.45, d / 2 + 0.005], [0.08, h * 0.7, 0.01]),
  ];
}

/* --------------------------------------------------------------- airside */

/**
 * A row of gate seats: steel beam and legs, teal moulded seats with arms
 * between them. The seat spacing is `GATE_SEAT_PITCH`, the same rule the
 * rest anchors in `terminal.ts` use, so a sitter sits on a seat.
 */
export function gateSeats(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const seats = Math.max(1, Math.round(w / GATE_SEAT_PITCH));
  const pitch = w / seats;
  const parts: Part[] = [
    box(C.steel, [0, GATE_SEAT_Y - 0.12, -0.04], [w, 0.06, 0.08], { surface: 'gloss' }),
    ...[-w / 2 + 0.25, w / 2 - 0.25].flatMap((x) => [
      post([x, 0, -0.04], GATE_SEAT_Y - 0.12, 0.03),
      box(C.steel, [x, 0.02, -0.04], [0.08, 0.04, d * 0.8], { surface: 'gloss' }),
    ]),
  ];
  for (let i = 0; i < seats; i += 1) {
    const x = -w / 2 + pitch * (i + 0.5);
    parts.push(
      round(C.seat, [x, GATE_SEAT_Y - 0.03, 0.02], [pitch - 0.06, 0.07, d * 0.72], {
        surface: 'gloss',
      }),
      round(C.seatDeep, [x, GATE_SEAT_Y + 0.2, -d / 2 + 0.07], [pitch - 0.06, 0.42, 0.06], {
        turn: [-0.12, 0, 0],
        surface: 'gloss',
      }),
    );
    if (i > 0) {
      parts.push(
        box(C.steel, [x - pitch / 2, GATE_SEAT_Y + 0.12, 0], [0.04, 0.04, d * 0.6], {
          surface: 'gloss',
        }),
      );
    }
  }
  return parts;
}

/** The gate desk: a white counter with a purple band, two screens and a scanner. */
export function gateDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.fuselage, [0, h / 2, 0], [w, h, d], { surface: 'gloss' }),
    box(C.brand, [0, h * 0.7, d / 2 + 0.005], [w, 0.16, 0.01]),
    box(C.brandGold, [0, h * 0.6, d / 2 + 0.006], [w, 0.03, 0.01]),
    box(C.stone, [0, h + 0.02, 0], [w + 0.06, 0.04, d + 0.06], { surface: 'gloss' }),
    box(PROPS.charcoal, [-w * 0.25, h + 0.2, -d * 0.2], [0.4, 0.26, 0.03]),
    box(PROPS.charcoal, [w * 0.2, h + 0.2, -d * 0.2], [0.4, 0.26, 0.03]),
    box(C.steelDark, [w * 0.42, h + 0.06, d * 0.2], [0.14, 0.08, 0.14]),
    box(C.gateGo, [w * 0.42, h + 0.105, d * 0.2], [0.08, 0.01, 0.08], { surface: 'glow' }),
  ];
}

/** The gate number totem: a tall navy blade with the plane picture and the number blocks. */
export function gateTotem(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.navy, [0, h / 2, 0], [w, h, d], { surface: 'gloss' }),
    /* A plane: a fuselage bar and a wing bar crossed. */
    box(C.fuselage, [0, h * 0.78, d / 2 + 0.01], [0.08, 0.34, 0.01], { surface: 'glow' }),
    box(C.fuselage, [0, h * 0.8, d / 2 + 0.01], [0.34, 0.06, 0.01], { surface: 'glow' }),
    box(C.fuselage, [0, h * 0.7, d / 2 + 0.01], [0.16, 0.04, 0.01], { surface: 'glow' }),
    /* The gate's number, in lit segments on a gold plate. */
    box(C.brandGold, [0, h * 0.5, d / 2 + 0.01], [w * 0.5, w * 0.6, 0.01], { surface: 'glow' }),
    ...digit(/(\d)$/.exec(o.id)?.[1] ?? '1', [0, h * 0.5, d / 2 + 0.016], w * 0.36),
  ];
}

/** Which of the seven segments each figure lights: top, top-right, bottom-right, bottom, bottom-left, top-left, middle. */
const SEGMENTS: Readonly<Record<string, string>> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
};

/** A figure drawn in segments, `size` tall, centred on `at`, facing +Z. */
function digit(figure: string, at: Vec3, size: number): Part[] {
  const [x, y, z] = at;
  const half = size / 2;
  const wide = size * 0.55;
  const bar = size * 0.12;
  const at3 = (dx: number, dy: number): Vec3 => [x + dx, y + dy, z];
  const across = (dy: number): [Vec3, Vec3] => [at3(0, dy), [wide, bar, 0.006]];
  const down = (dx: number, dy: number): [Vec3, Vec3] => [at3(dx, dy), [bar, half, 0.006]];
  const shapes: Readonly<Record<string, [Vec3, Vec3]>> = {
    a: across(half - bar / 2),
    b: down(wide / 2 - bar / 2, half / 2),
    c: down(wide / 2 - bar / 2, -half / 2),
    d: across(-half + bar / 2),
    e: down(-wide / 2 + bar / 2, -half / 2),
    f: down(-wide / 2 + bar / 2, half / 2),
    g: across(0),
  };
  return [...(SEGMENTS[figure] ?? '')].flatMap((segment) => {
    const shape = shapes[segment];
    return shape === undefined ? [] : [box(C.navy, shape[0], shape[1])];
  });
}

/** A shop shelf: white uprights, timber shelves, goods in the carriers' colours. */
export function shopShelf(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(C.fuselage, [0, h / 2, -d / 2 + 0.03], [w, h, 0.06]),
    box(C.fuselage, [-w / 2 + 0.03, h / 2, 0], [0.06, h, d]),
    box(C.fuselage, [w / 2 - 0.03, h / 2, 0], [0.06, h, d]),
  ];
  const goods = [C.coral, C.paleBlue, C.brandGold, C.brand, PROPS.leaf, C.brandCream];
  [0.12, 0.55, 0.98, 1.4].forEach((y, row) => {
    parts.push(box(C.timber, [0, y, 0], [w - 0.1, 0.035, d - 0.04]));
    for (let i = 0; i < 6; i += 1) {
      const x = -w / 2 + 0.25 + i * ((w - 0.5) / 5);
      parts.push(
        round(
          goods[(i + row) % goods.length] ?? PROPS.paper,
          [x, y + 0.13, 0.04],
          [0.22, 0.22, d * 0.5],
          {
            surface: 'gloss',
          },
        ),
      );
    }
  });
  return parts;
}

/* ------------------------------------------------------ glass and columns */

/**
 * A bay of the curtain wall: slim white mullions, a transom, and glass from
 * the sill to the head, so the apron reads straight through it.
 */
export function curtainWall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(C.mullion, [0, h - 0.05, 0], [w, 0.1, d], { surface: 'gloss' }),
    box(C.mullion, [0, 1.15, 0], [w, 0.06, d], { surface: 'gloss' }),
    box(C.glass, [0, h / 2, 0], [w - 0.05, h - 0.1, 0.02], { surface: 'glass' }),
  ];
  for (const x of [-w / 2, -w / 6, w / 6]) {
    parts.push(box(C.mullion, [x, h / 2, 0], [0.06, h, d], { surface: 'gloss' }));
  }
  return parts;
}

/** A tall white column with a steel collar at the foot and a flared head. */
export function terminalColumn(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(C.fuselage, [0, h / 2, 0], [w / 2, w / 2, h], { surface: 'gloss' }),
    cylinder(C.steel, [0, 0.08, 0], [w / 2 + 0.03, w / 2 + 0.03, 0.16], { surface: 'gloss' }),
    cone(C.fuselage, [0, h - 0.15, 0], [w * 1.1, 0.3], { turn: [Math.PI, 0, 0] }),
  ];
}

/* ------------------------------------------------------------------ apron */

type Livery = {
  readonly tail: string;
  readonly band: string;
  /** The mark's gold and the ground inside its ring. */
  readonly mark: string;
};

/** Every passenger aircraft is ROOMATE's: the Hop's tail is gold, the others indigo. */
function liveryOf(id: string): Livery {
  if (id.endsWith('west')) return { tail: C.brandGold, band: C.brand, mark: C.brand };
  return { tail: C.brand, band: C.brandGold, mark: C.brandGold };
}

/**
 * An aircraft, nose to +X: a round fuselage with a cockpit glass and a row
 * of windows, swept wings with engines (or propellers on the hopper), a
 * tail in the carrier's colour with its mark, landing gear on wheels, and
 * the red and green navigation lights at the wing tips.
 */
export function aircraft(o: InteriorObjectDef): Part[] {
  const { width: length, depth: span } = o;
  const livery = liveryOf(o.id);
  const hopper = o.id.endsWith('hopper');
  const r = hopper ? 0.62 : 0.95;
  const y = hopper ? 1.05 : 1.55;
  const along: Vec3 = [0, 0, Math.PI / 2];
  const parts: Part[] = [
    /* Fuselage, nose and tail cone. */
    cylinder(C.fuselage, [0, y, 0], [r, r, length * 0.72], { turn: along, surface: 'gloss' }),
    ball(C.fuselage, [length * 0.36, y, 0], r, { scale: [1.5, 1, 1], surface: 'gloss' }),
    cone(C.fuselage, [-length * 0.42, y + r * 0.25, 0], [r, length * 0.16], {
      turn: [0, 0, Math.PI / 2],
      scale: [1, 1, 0.9],
      surface: 'gloss',
    }),
    /* The carrier's band along the windows, and the belly a shade darker. */
    box(livery.band, [0, y - r * 0.28, r * 0.97], [length * 0.7, 0.1, 0.02], { surface: 'gloss' }),
    box(livery.band, [0, y - r * 0.28, -r * 0.97], [length * 0.7, 0.1, 0.02], { surface: 'gloss' }),
    /* Cockpit glass. */
    box(C.window, [length * 0.42, y + r * 0.32, 0], [0.36, 0.2, r * 1.2], {
      turn: [0, 0, -0.5],
      surface: 'gloss',
    }),
  ];
  /* Windows down both sides. */
  const windows = hopper ? 10 : 18;
  for (let i = 0; i < windows; i += 1) {
    const x = -length * 0.3 + i * ((length * 0.6) / (windows - 1));
    parts.push(
      box(C.window, [x, y + r * 0.18, r * 0.985], [0.14, 0.2, 0.02], { surface: 'gloss' }),
      box(C.window, [x, y + r * 0.18, -r * 0.985], [0.14, 0.2, 0.02], { surface: 'gloss' }),
    );
  }
  /* The front door outline, where the bridge meets it. */
  parts.push(
    box(C.steel, [length * 0.28, y, r * 0.99], [0.5, r * 1.2, 0.015], { surface: 'gloss' }),
  );
  /* Wings, low on the body, swept back, with the tips lit. */
  for (const side of [1, -1]) {
    const tipZ = side * span * 0.5;
    parts.push(
      box(
        C.fuselage,
        [-length * 0.04, y - r * 0.55, side * span * 0.25],
        [length * 0.16, 0.12, span * 0.5],
        {
          turn: [0, side * 0.32, side * -0.05],
          surface: 'gloss',
        },
      ),
      ball(side > 0 ? '#3fbf5f' : '#e0443c', [-length * 0.1, y - r * 0.5, tipZ * 0.97], 0.1, {
        surface: 'glow',
      }),
    );
    if (hopper) {
      parts.push(
        cylinder(C.fuselage, [length * 0.06, y - r * 0.4, side * span * 0.2], [0.26, 0.26, 1.1], {
          turn: along,
          surface: 'gloss',
        }),
        box(
          PROPS.charcoal,
          [length * 0.06 + 0.58, y - r * 0.4, side * span * 0.2],
          [0.04, 1.4, 0.12],
        ),
      );
    } else {
      parts.push(
        cylinder(C.fuselage, [length * 0.06, y - r * 1.05, side * span * 0.17], [0.42, 0.36, 1.6], {
          turn: along,

          surface: 'gloss',
        }),
        cylinder(
          C.steelDark,
          [length * 0.06 + 0.8, y - r * 1.05, side * span * 0.17],
          [0.34, 0.34, 0.04],
          {
            turn: along,
          },
        ),
        box(
          livery.band,
          [length * 0.06, y - r * 1.05, side * span * 0.17 + side * 0.4],
          [0.8, 0.08, 0.02],
        ),
      );
    }
    /* Tailplane. */
    parts.push(
      box(
        C.fuselage,
        [-length * 0.42, y + r * 0.3, side * span * 0.12],
        [length * 0.08, 0.08, span * 0.22],
        {
          turn: [0, side * 0.35, 0],
          surface: 'gloss',
        },
      ),
    );
  }
  /* The fin, in the carrier's colour, with the mark on both sides. */
  const finH = hopper ? 1.5 : 2.1;
  parts.push(
    box(livery.tail, [-length * 0.42, y + r + finH / 2, 0], [length * 0.12, finH, 0.12], {
      turn: [0, 0, 0.42],
      surface: 'gloss',
    }),
    ...roomateMark([-length * 0.44, y + r + finH * 0.5, 0.08], 0.7, livery.mark, livery.tail),
    ...roomateMark([-length * 0.44, y + r + finH * 0.5, -0.08], 0.7, livery.mark, livery.tail, -1),
    ball('#f4f4f4', [-length * 0.46, y + r + finH, 0], 0.08, { surface: 'glow' }),
  );
  /* Landing gear: nose wheel and the two main legs. */
  const gear = (x: number, z: number): Part[] => [
    post([x, 0.3, z], y - r - 0.3, 0.05),
    ...wheel(x, z, 0.3, 0.2),
  ];
  parts.push(
    ...gear(length * 0.3, 0),
    ...gear(-length * 0.05, r * 0.7),
    ...gear(-length * 0.05, -r * 0.7),
  );
  return parts;
}

/** The boarding bridge: a glazed corridor on a wheeled leg, from the glass to the door. */
export function boardingBridge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const floor = 1.2;
  return [
    box(C.steel, [0, floor + h * 0.45, 0], [w, h * 0.9, d], { surface: 'gloss' }),
    box(C.glass, [w / 2 + 0.005, floor + h * 0.5, 0], [0.02, h * 0.45, d * 0.9], {
      surface: 'glass',
    }),
    box(C.glass, [-w / 2 - 0.005, floor + h * 0.5, 0], [0.02, h * 0.45, d * 0.9], {
      surface: 'glass',
    }),
    box(C.brand, [0, floor + h * 0.92, 0], [w + 0.04, 0.1, d]),
    /* The cab that meets the aircraft, a little wider, with its rubber hood. */
    box(C.steelDark, [0, floor + h * 0.45, -d / 2 + 0.35], [w + 0.4, h * 0.95, 0.7], {
      surface: 'gloss',
    }),
    box(C.rubber, [0, floor + h * 0.45, -d / 2 - 0.02], [w + 0.2, h * 0.9, 0.06]),
    /* The leg and its wheels. */
    post([0, 0.4, -d / 2 + 1.2], floor - 0.4, 0.12, C.steelDark),
    box(C.steelDark, [0, 0.3, -d / 2 + 1.2], [1.2, 0.2, 0.5]),
    ...wheel(0.45, -d / 2 + 1.2, 0.22, 0.18),
    ...wheel(-0.45, -d / 2 + 1.2, 0.22, 0.18),
  ];
}

/** The pushback tug: a low yellow body, a little cab, black tyres, a beacon. */
export function apronTug(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.tug, [0, 0.42, 0], [w, 0.5, d], { surface: 'gloss' }),
    round(C.tug, [0, h * 0.8, -d * 0.2], [w * 0.8, h * 0.5, d * 0.4], { surface: 'gloss' }),
    box(C.window, [0, h * 0.85, -d * 0.0], [w * 0.7, h * 0.3, 0.02], { surface: 'gloss' }),
    ball(C.coral, [0, h + 0.1, -d * 0.2], 0.07, { surface: 'glow' }),
    ...wheel(w / 2, d * 0.3, 0.22, 0.16),
    ...wheel(-w / 2, d * 0.3, 0.22, 0.16),
    ...wheel(w / 2, -d * 0.3, 0.22, 0.16),
    ...wheel(-w / 2, -d * 0.3, 0.22, 0.16),
  ];
}

/** A train of three baggage carts, cases and hold bags piled in them. */
export function baggageCart(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const carts = 3;
  const pitch = w / carts;
  const parts: Part[] = [];
  const cases = [C.coral, C.brand, C.paleBlue, PROPS.charcoal, C.brandGold];
  for (let i = 0; i < carts; i += 1) {
    const x = -w / 2 + pitch * (i + 0.5);
    parts.push(
      box(C.steelDark, [x, 0.42, 0], [pitch - 0.3, 0.06, d]),
      box(C.steel, [x, 0.75, -d / 2 + 0.03], [pitch - 0.3, 0.62, 0.04], { surface: 'gloss' }),
      box(C.steel, [x - pitch / 2 + 0.17, 0.75, 0], [0.04, 0.62, d], { surface: 'gloss' }),
      ...wheel(x - pitch * 0.3, d / 2 - 0.1, 0.16, 0.1),
      ...wheel(x + pitch * 0.3, d / 2 - 0.1, 0.16, 0.1),
      ...wheel(x - pitch * 0.3, -d / 2 + 0.1, 0.16, 0.1),
      ...wheel(x + pitch * 0.3, -d / 2 + 0.1, 0.16, 0.1),
    );
    for (let k = 0; k < 3; k += 1) {
      parts.push(
        round(
          cases[(i * 2 + k) % cases.length] ?? PROPS.charcoal,
          [x - 0.4 + k * 0.4, 0.62, (k % 2) * 0.2 - 0.1],
          [0.36, 0.34, 0.5],
        ),
      );
    }
    if (i > 0) parts.push(box(C.steelDark, [x - pitch / 2, 0.36, 0], [0.3, 0.04, 0.05]));
  }
  return parts;
}

/** The belt loader: a wheeled base and a long belt ramped up towards the hold. */
export function beltLoader(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.tug, [0, 0.4, 0], [w, 0.4, d * 0.6], { surface: 'gloss' }),
    box(C.rubber, [0, h * 0.55, 0], [w * 0.7, 0.08, d], { turn: [0.5, 0, 0] }),
    box(C.steelDark, [w * 0.42, h * 0.55, 0], [0.06, 0.18, d], { turn: [0.5, 0, 0] }),
    box(C.steelDark, [-w * 0.42, h * 0.55, 0], [0.06, 0.18, d], { turn: [0.5, 0, 0] }),
    round(C.coral, [0, h * 0.62, -d * 0.1], [0.4, 0.26, 0.3], { turn: [0.5, 0, 0] }),
    ...wheel(w / 2, d * 0.22, 0.2, 0.14),
    ...wheel(-w / 2, d * 0.22, 0.2, 0.14),
    ...wheel(w / 2, -d * 0.22, 0.2, 0.14),
    ...wheel(-w / 2, -d * 0.22, 0.2, 0.14),
  ];
}

/** The fuel truck: a cab and a polished tank, with a hose reel at the back. */
export function fuelTruck(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(C.steelDark, [0, 0.45, 0], [w, 0.16, d * 0.8]),
    round(C.fuel, [w * 0.36, h * 0.5, 0], [w * 0.26, h * 0.7, d * 0.9], { surface: 'gloss' }),
    box(C.window, [w * 0.47, h * 0.62, 0], [0.04, h * 0.28, d * 0.75], { surface: 'gloss' }),
    cylinder(C.steel, [-w * 0.12, h * 0.6, 0], [d * 0.42, d * 0.42, w * 0.62], {
      turn: [0, 0, Math.PI / 2],

      surface: 'gloss',
    }),
    box(C.fuel, [-w * 0.12, h * 0.6, d * 0.43], [w * 0.6, 0.1, 0.02]),
    cylinder(PROPS.charcoal, [-w * 0.46, h * 0.45, 0], [0.3, 0.3, 0.4], {
      turn: [Math.PI / 2, 0, 0],
    }),
    ...[w * 0.36, -w * 0.05, -w * 0.32].flatMap((x) => [
      cylinder(C.rubber, [x, 0.3, d / 2 - 0.05], [0.3, 0.3, 0.2], { turn: [Math.PI / 2, 0, 0] }),
      cylinder(C.rubber, [x, 0.3, -d / 2 + 0.05], [0.3, 0.3, 0.2], { turn: [Math.PI / 2, 0, 0] }),
      cylinder(C.steel, [x, 0.3, d / 2 + 0.05], [0.16, 0.16, 0.02], {
        turn: [Math.PI / 2, 0, 0],
        surface: 'gloss',
      }),
    ]),
  ];
}

/** A painted lead-in line along X, with a stop bar across its east end. */
export function apronMarking(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    decal(C.apronYellow, [0, 0.008, 0], [w, d], { surface: 'floor' }),
    decal(C.apronYellow, [w / 2, 0.008, 0], [0.16, 1.6], { surface: 'floor' }),
    decal(C.apronWhite, [w / 2 - 0.5, 0.008, 0], [0.12, 1.0], { surface: 'floor' }),
  ];
}

/** A traffic cone with its white band. */
export function trafficCone(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    box(C.coral, [0, 0.02, 0], [w, 0.04, w]),
    cone(C.coral, [0, h / 2 + 0.02, 0], [w * 0.4, h], { surface: 'gloss' }),
    cylinder(C.apronWhite, [0, h * 0.55, 0], [w * 0.2, w * 0.24, 0.07]),
  ];
}

/** A hangar across the apron: a curved steel roof over a ribbed door. */
export function hangar(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(C.hangar, [0, h * 0.4, 0], [w, h * 0.8, d], { surface: 'gloss' }),
    cylinder(C.hangar, [0, h * 0.8, 0], [d / 2, d / 2, w], {
      turn: [0, 0, Math.PI / 2],
      surface: 'gloss',
    }),
    box(C.hangarDoor, [0, h * 0.36, d / 2 + 0.01], [w * 0.8, h * 0.72, 0.02]),
  ];
  for (let x = -w * 0.38; x <= w * 0.38; x += 0.4) {
    parts.push(box(C.steelDark, [x, h * 0.36, d / 2 + 0.025], [0.03, h * 0.72, 0.01]));
  }
  return parts;
}

/** The control tower: a pale shaft, a glazed cab with a dark roof, an aerial. */
export function controlTower(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(C.tower, [0, h * 0.4, 0], [w * 0.22, w * 0.3, h * 0.8], { surface: 'gloss' }),
    cylinder(C.towerGlass, [0, h * 0.86, 0], [w / 2, w * 0.4, h * 0.14], { surface: 'gloss' }),
    cylinder(PROPS.charcoal, [0, h * 0.95, 0], [w * 0.52, w * 0.52, 0.08]),
    post([0, h * 0.95, 0], h * 0.12, 0.02, C.steelDark),
    ball(C.coral, [0, h * 1.08, 0], 0.05, { surface: 'glow' }),
  ];
}

/* ------------------------------------------------------------ wayfinding */

/**
 * A charcoal granite band set flush into the terrazzo, with a fine brass
 * line down each edge: the walkways a traveller follows without reading.
 */
export function floorInlay(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    decal(C.inlay, [0, 0.006, 0], [w, d], { surface: 'gloss' }),
    decal(C.inlayEdge, [0, 0.008, d / 2 - 0.03], [w, 0.035], { surface: 'gloss' }),
    decal(C.inlayEdge, [0, 0.008, -d / 2 + 0.03], [w, 0.035], { surface: 'gloss' }),
  ];
}

type Glyph = 'checkin' | 'security' | 'gates' | 'rail' | 'exit';

function glyphOf(id: string): Glyph {
  if (id.includes('checkin')) return 'checkin';
  if (id.includes('security')) return 'security';
  if (id.includes('rail')) return 'rail';
  if (id.includes('exit')) return 'exit';
  return 'gates';
}

/** A pictogram in signal yellow, centred on `at`, on the face at `z`. No words. */
function glyph(kind: Glyph, x: number, y: number, z: number, s: number): Part[] {
  const lit = { surface: 'glow' as const };
  const f = 0.006;
  if (kind === 'gates') {
    /* An aircraft seen from above, nose up. */
    return [
      box(C.signYellow, [x, y, z], [s * 0.16, s, f], lit),
      box(C.signYellow, [x, y + s * 0.08, z], [s, s * 0.16, f], lit),
      box(C.signYellow, [x, y - s * 0.4, z], [s * 0.44, s * 0.12, f], lit),
    ];
  }
  if (kind === 'checkin') {
    /* A suitcase: the case, its handle and two wheels. */
    return [
      box(C.signYellow, [x, y - s * 0.06, z], [s * 0.8, s * 0.6, f], lit),
      box(C.signYellow, [x, y + s * 0.34, z], [s * 0.36, s * 0.1, f], lit),
      box(C.signDark, [x, y - s * 0.06, z + 0.001], [s * 0.06, s * 0.5, f], lit),
    ];
  }
  if (kind === 'security') {
    /* The arch you walk through. */
    return [
      box(C.signYellow, [x - s * 0.34, y, z], [s * 0.14, s, f], lit),
      box(C.signYellow, [x + s * 0.34, y, z], [s * 0.14, s, f], lit),
      box(C.signYellow, [x, y + s * 0.44, z], [s * 0.82, s * 0.14, f], lit),
    ];
  }
  if (kind === 'rail') {
    /* The front of a train: the body, its window and two lamps. */
    return [
      box(C.signYellow, [x, y, z], [s * 0.7, s * 0.86, f], lit),
      box(C.signDark, [x, y + s * 0.14, z + 0.001], [s * 0.5, s * 0.26, f], lit),
      box(C.signDark, [x - s * 0.2, y - s * 0.24, z + 0.001], [s * 0.1, s * 0.1, f], lit),
      box(C.signDark, [x + s * 0.2, y - s * 0.24, z + 0.001], [s * 0.1, s * 0.1, f], lit),
    ];
  }
  /* The way out: a door and a figure's step through it. */
  return [
    box(C.signYellow, [x - s * 0.2, y, z], [s * 0.1, s, f], lit),
    box(C.signYellow, [x + s * 0.12, y + s * 0.1, z], [s * 0.2, s * 0.5, f], lit),
    box(C.signYellow, [x + s * 0.12, y - s * 0.32, z], [s * 0.12, s * 0.3, f], lit),
  ];
}

/** A chevron arrow pointing along +X (`dir` 1) or -X (`dir` -1), or up (`dir` 0). */
function arrow(x: number, y: number, z: number, s: number, dir: -1 | 0 | 1): Part[] {
  const lit = { surface: 'glow' as const };
  const base = dir === 0 ? Math.PI / 2 : dir === 1 ? 0 : Math.PI;
  const leg = (k: number): Part => {
    const angle = base + k * (Math.PI / 4) + Math.PI;
    return box(
      C.signYellow,
      [
        x + Math.cos(base) * s * 0.12 + Math.cos(angle) * s * 0.22,
        y + Math.sin(base) * s * 0.12 + Math.sin(angle) * s * 0.22,
        z,
      ],
      [s * 0.48, s * 0.13, 0.006],
      { ...lit, turn: [0, 0, angle] },
    );
  };
  return [
    leg(1),
    leg(-1),
    box(
      C.signYellow,
      [x - Math.cos(base) * s * 0.1, y - Math.sin(base) * s * 0.1, z],
      [dir === 0 ? s * 0.13 : s * 0.6, dir === 0 ? s * 0.6 : s * 0.13, 0.006],
      lit,
    ),
  ];
}

/**
 * A wayfinding sign hung from the roof on two steel rods: a charcoal blade
 * with a lit pictogram and an arrow on both faces. The pictogram comes from
 * the sign's id (`checkin`, `security`, `gates`, `rail`, `exit`) and the
 * arrow from its last part (`-l`, `-r`, otherwise straight on).
 */
export function hangingSign(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const panel = 0.42;
  const y = h - 0.55;
  const kind = glyphOf(o.id);
  const dir: -1 | 0 | 1 = o.id.endsWith('-l') ? -1 : o.id.endsWith('-r') ? 1 : 0;
  const parts: Part[] = [
    round(C.signDark, [0, y, 0], [w, panel, 0.1]),
    box(C.steel, [0, y + panel / 2 + 0.01, 0], [w, 0.02, 0.12], { surface: 'gloss' }),
    post([-w * 0.36, y + panel / 2, 0], h - y - panel / 2, 0.012),
    post([w * 0.36, y + panel / 2, 0], h - y - panel / 2, 0.012),
  ];
  for (const side of [1, -1]) {
    const z = side * 0.052;
    /* Read from either side: the pictogram on the reader's left, the arrow on the right. */
    const inset = w / 2 - 0.34;
    parts.push(...glyph(kind, -side * inset, y, z, 0.3));
    parts.push(...arrow(side * inset, y, z, 0.3, dir));
  }
  return parts;
}

/** A recycling station: three steel bins, each with its coloured mouth. */
export function wasteBin(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const colours = [C.binGeneral, C.binPaper, C.binPlastic];
  const pitch = w / 3;
  return colours.flatMap((mouth, i) => {
    const x = -w / 2 + pitch * (i + 0.5);
    return [
      cylinder(C.steel, [x, h / 2, 0], [pitch * 0.44, pitch * 0.42, h], { surface: 'gloss' }),
      cylinder(mouth, [x, h + 0.015, 0], [pitch * 0.46, pitch * 0.46, 0.03]),
      cylinder(PROPS.charcoal, [x, h + 0.032, 0], [pitch * 0.2, pitch * 0.2, 0.006]),
    ];
  });
}
