/**
 * Typed messages and voice notes between players: the tuning.
 *
 * The founder lifted the phrasebook-only rule on 9 December 2026 ("people
 * you playing with can also send voice note and once sent it would talk
 * inside the game"). Free words between people need a floor under them, and
 * `docs/DECISIONS.md` records exactly what it is. The numbers it turns on
 * are here, so the server that enforces them and the sheet that explains
 * them read the same figures.
 *
 * The hard edges of the wire — the longest line, the biggest clip — are in
 * `packages/shared` as `CHAT_WIRE`, because zod refuses anything past them
 * before the room sees it. `chat.test.ts` fails if a number here ever reaches
 * past one there.
 */

export const CHAT_GUARD = {
  /** The longest typed line. A bubble over a head is read in a glance. */
  textMaxChars: 80,
  /** The gap between two typed lines from one player. */
  textCooldownMs: 1_200,
  /** And no more than this many lines in this window, so nobody can wall the room. */
  textBurstMax: 6,
  textBurstWindowMs: 20_000,

  /** The longest voice note, in milliseconds. Recording stops itself here. */
  voiceMaxMs: 10_000,
  /** Shorter than this is a slipped thumb. Nothing is sent. */
  voiceMinMs: 600,
  /** What the recorder asks for. Speech in Opus is clear at 12 kbps, and small. */
  voiceBitsPerSecond: 12_000,
  /** The gap between two voice notes from one player. */
  voiceCooldownMs: 4_000,
  /** And no more than this many in this window. */
  voiceBurstMax: 4,
  voiceBurstWindowMs: 60_000,
  /** A clip whose chunks have not all arrived by now is dropped. */
  voiceAssembleMs: 15_000,
  /** How far a finger may slide off the record button before release cancels. */
  voiceCancelSlidePx: 72,

  /** How long a typed bubble stays over a head, at the least. */
  bubbleMinMs: 3_400,
  /** And how much longer per character, so a long line can be read. */
  bubblePerCharMs: 45,
  /** How many lines the history in the sheet keeps. Older ones fall off. */
  historyKept: 40,
  /** How many of somebody's own recent lines a report carries with it. */
  reportContextLines: 5,

  /** How long a voice bubble lingers once the clip has finished. */
  voiceLingerMs: 1_200,
  /**
   * How many voice notes may wait their turn to play.
   *
   * They play one at a time, so a queue with no end is a way for a flatmate
   * to hold the speaker for minutes: the oldest waiting clip is dropped
   * rather than kept (audit 2026-12-09, finding 18).
   */
  voiceQueueMax: 3,
} as const;

/** How long a typed line stays over its speaker's head. */
export function bubbleHoldMs(text: string): number {
  return CHAT_GUARD.bubbleMinMs + text.length * CHAT_GUARD.bubblePerCharMs;
}

/**
 * Live voice with the people near you: how loud, by how far.
 *
 * The founder, 9 December 2026: "turn on the speaker and they can talk to
 * the player they are on the game together, like the people that are in the
 * same area". So a raccoon at arm's length is heard at full volume, and the
 * voice fades with distance until it is gone. The microphone is off until
 * the player taps it.
 */
export const LIVE_VOICE = {
  /** Within this, a voice is at full volume. */
  nearMetres: 1.5,
  /** Past this, it is silent. */
  farMetres: 9,
  /** How far to one side a voice has to be to sit fully in that ear. */
  panMetres: 6,
  /** How far it is allowed to move to one side at all: never fully out of one ear. */
  panMax: 0.6,
  /** How often the volumes follow the raccoons. */
  gainUpdateMs: 100,
  /** Above this level a microphone counts as somebody talking, for the ring. */
  speakingLevel: 0.035,
  /**
   * How far apart two players may be for a call between them to be carried
   * at all, in metres.
   *
   * The server relays signalling only inside this, and hangs a call up when
   * the two walk out of it, so a rewritten client cannot open mics across a
   * street full of strangers and collect their addresses. Headroom over
   * `farMetres`, where a voice has already faded to silence, so a pair
   * walking along together is never cut off halfway through a handshake.
   */
  callMetres: 12,
  /**
   * Between two offers to the same player, in milliseconds. Each offer
   * rebuilds a peer connection at the other end, so it is the one signal
   * worth a cooldown of its own.
   */
  offerCooldownMs: 2_000,
  /**
   * Between two microphone switches one player may broadcast, in
   * milliseconds. The switch is mirrored on the room's state, so flicking
   * it costs every client in the place a patch.
   */
  micCooldownMs: 500,
  /**
   * How many signalling messages one player may send a second.
   *
   * Signalling has an allowance of its own because it is not play: a call
   * between four raccoons in a busy place can fire a dozen ICE candidates
   * in a moment, and spending the room's ordinary message budget on them
   * made normal voice use look like a flood and built strikes toward a
   * kick (audit 2026-12-09, finding 16).
   */
  signalsPerSecond: 25,
  /** Public STUN, which finds a route through most home networks. TURN is configured on the server. */
  stunUrls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'],
} as const;

/** How loud a live voice is at this distance, 0 to 1. */
export function liveGain(metres: number): number {
  const { nearMetres, farMetres } = LIVE_VOICE;
  if (metres <= nearMetres) return 1;
  if (metres >= farMetres) return 0;
  const t = (metres - nearMetres) / (farMetres - nearMetres);
  // Eased, so the voice falls away gently near you and quickly far off.
  return (1 - t) * (1 - t);
}

/** Where a voice sits between the ears, -1 left to 1 right. */
export function livePan(dx: number): number {
  const pan = dx / LIVE_VOICE.panMetres;
  return Math.max(-LIVE_VOICE.panMax, Math.min(LIVE_VOICE.panMax, pan));
}
