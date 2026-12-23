/**
 * The interior kit: the sizes every room on it is built to.
 *
 * `docs/BUILD-FLOW.md`, Lane 7's foundation: full-height walls between
 * rooms with doors in them, real windows, ceilings with light fittings. The
 * founder, 14 December: "upgrade inside too to look high end". His photo of
 * the Mend's ward (`docs/refs/founder-bugs/2026-12-14/boss-standing-on-ward-bed.jpg`)
 * shows what this replaces: half-height dividers at a raccoon's shoulder,
 * which is what makes a room read as a life-sim floor plan instead of a place.
 *
 * The ceiling and the door are Lane 3's to set in the scale table
 * (`content/world/scale.ts`). Until it lands they are the coordinator's
 * interim figures, here and nowhere else, so the switch is one line.
 */

export const INTERIOR_KIT = {
  /** Floor to ceiling, in metres. Every full-height wall stops here. */
  ceiling: 2.8,
  /** Floor to the top of a doorway in a full-height wall. */
  doorHead: 2.2,
  /** What a wall between the camera and the player's room is cut down to. */
  lip: 0.16,
  /** A true half-wall: a counter front or a parapet, never a room divider. */
  halfWall: 1.1,
  /** The floor slab above, seen in section on the wall tops. */
  ceilingSlab: 0.24,
  /** A slim modern skirting, and how far it stands proud of the plaster. */
  skirting: { height: 0.07, proud: 0.012 },
  /** The lining round a doorway: its face width and how far it stands proud. */
  architrave: { width: 0.045, proud: 0.014 },
  /**
   * The big black-framed window of the ROOMATE architecture
   * (`ref-modern-duplex-street.jpg`): low sill, high head, thin frame, a
   * mullion at least every this many metres.
   */
  glazing: { sill: 0.35, head: 2.5, frame: 0.055, mullionEvery: 1.3, glass: 0.3 },
  /** A ceiling fan: how far it hangs below the ceiling, its blade span. */
  fan: { drop: 0.42, span: 1.15, turnsPerSecond: 1.6 },
  /** The wall-hung air conditioner: how far under the ceiling its top sits. */
  airCon: { belowCeiling: 0.22 },
  /** A flush ceiling light: its disc, and how far it hangs. */
  ceilingLight: { radius: 0.2, drop: 0.05 },
} as const;

/**
 * The kit's own fittings, in the ROOMATE architecture's colours: black
 * frames, pale stone sills, appliances in a warm white, oak where a hand
 * touches. Four to six colours, so a whole kit room costs a handful of
 * draw calls however many fittings it has.
 */
export const KIT_COLOURS = {
  frame: '#26282b',
  glass: '#b9cfd8',
  sill: '#d3cdc3',
  appliance: '#f1efea',
  applianceShade: '#b9bcbd',
  timber: '#8a6646',
  bulb: '#ffe9c7',
  /** A cloth shade with the lamp on behind it. Deep, because the picture's grading washes a bright colour out: a cream one came out white. */
  litShade: '#ff9d45',
  led: '#86e0ac',
  ledOff: '#5b6166',
  /** Window curtains: a linen the style swaps for its own textile. */
  curtain: '#e4dccd',
  /** The curtain track and every rod, rail and bracket a style may re-metal. */
  metal: '#3a3c3f',
  /** A cable's sheath and a charger's body. */
  cable: '#2a2b2d',
  /** Bath linen and a throw, before a style picks its own. */
  towel: '#efe9df',
  throw: '#b79b7c',
  /** The stone or tile round a pool's edge. */
  coping: '#d9d4ca',
  water: '#7fb9c6',
  /**
   * The modern furniture (`look` on a sofa, bed, kitchen or bathroom piece),
   * from the interior references: pale oak, black joinery, cream textiles,
   * a pale stone worktop and brushed chrome.
   */
  oak: '#b48a60',
  joinery: '#2b2a29',
  cream: '#e9e2d4',
  creamShade: '#d3c8b5',
  stone: '#e2ded6',
  chrome: '#c8cbcc',
  ink: '#4a4d50',
} as const;
