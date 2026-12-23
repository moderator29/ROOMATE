/**
 * The doors that open by themselves.
 *
 * The founder, 14 December: "the houses when near any door should open by
 * itself ... all rooms should have doors and be full house." Every doorway
 * in a full-height wall gets a leaf (two, if it is wide) that swings away
 * from whoever walks up, stands open while anyone is in it and closes
 * softly behind them.
 *
 * Anyone who walks up may go through, so the doorway is walkable in the sim
 * and the leaf is tied to where people are instead: it is fully open before
 * a body can touch it, at any speed (`openAtLeast`), and it never swings
 * through or shuts on anybody (`clearAngle`). A door that may not be entered
 * is a solid object in the data.
 */

export const AUTO_DOOR = {
  /** Metres from the doorway's centre at which somebody makes it open. */
  reach: 1.7,
  /** Nearer than this it is wide open, whatever its clock says: a body's radius and a stride. */
  openBy: 0.8,
  /**
   * A door that swings towards whoever walks up (a flat's front door opens
   * into the room) has to be done before he is inside the arc of it: wide
   * open this far past its own length, having started this much sooner.
   */
  inward: { clear: 0.45, runUp: 1.1 },
  /** A lens this near the doorway's middle opens it: he may be about to run back through. */
  lensOpens: 1.25,
  /** And an open one stays open while the view of him, lens to raccoon, goes by this near it: no leaf swings across it. */
  lensHolds: 2,
  /** Narrower than this is a hatch, not a doorway: no leaf. */
  minWidth: 0.6,
  /** Up to this wide, one leaf; up to `doubleUpTo`, a pair; wider is an open arch. */
  singleUpTo: 1.15,
  doubleUpTo: 2.0,
  /** A door object already standing within this of the doorway's centre keeps it. */
  ownDoorWithin: 0.45,
  /** The leaf: its thickness, and the gap left round it in the frame. */
  thickness: 0.04,
  gap: 0.008,
  /**
   * The lever, metres: a round rose on the leaf, a neck out of it and a bar
   * back towards the hinge. `edge` is from the leaf's free edge to the rose.
   * Its height is a raccoon's elbow, `REST.cutFor.doorHandleM`.
   */
  lever: {
    edge: 0.08,
    rose: { radius: 0.03, deep: 0.01 },
    neck: { radius: 0.01, out: 0.05 },
    bar: { radius: 0.012, length: 0.13 },
  },
  /** How far it swings, in degrees, where something stands behind it. */
  swing: 95,
  /**
   * Where nothing does, it folds right back beside the opening, this far off
   * the wall's face, in metres: a leaf standing straight out filled a metre
   * of corridor from wall to wall, between the player and his raccoon.
   */
  foldsOff: 0.05,
  /** Seconds to open, to close, and to stand open after the last person has gone. */
  openSeconds: 0.5,
  /** A friend has come to the door: it opens and is seen open for a moment before he is inside. */
  answeredSeconds: 1,
  closeSeconds: 0.85,
  holdSeconds: 0.5,
  /** The sound: how loud against a door somebody uses, and how far it carries. */
  gain: 0.35,
  hearWithin: 7,
  /** Walnut leaf, black edge and pull: dark against the cream plaster. */
  colours: { leaf: '#6b4630', edge: '#2c2e31', pull: '#1f2022' },
} as const;
