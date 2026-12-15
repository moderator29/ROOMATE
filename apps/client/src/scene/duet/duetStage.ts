/**
 * Stages a duet on two raccoons' motions: walks each to his mark, turns
 * them to face each other, and hands each his clip and face beat by beat.
 *
 * The rules (where, which, when) are `planDuet` and `duetAt` in
 * `packages/sim`; this only writes them onto the two `Motion` refs the rigs
 * read. Call `update` once a frame after anything else that writes those
 * motions, or the last writer wins.
 */

import { DUET_FEEL, type DuetKind } from '@roomate/content';
import { duetAt, planDuet, type DuetPlan, type DuetSpot } from '@roomate/sim';
import type { Motion } from '../CharacterRig.tsx';

function shortest(from: number, to: number): number {
  const turn = (((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2);
  return turn - Math.PI;
}

/** Half-life easing: the share of the gap closed in `delta` seconds. */
function closing(delta: number, halfSeconds: number): number {
  return 1 - Math.pow(0.5, delta / Math.max(1e-3, halfSeconds));
}

function toward(motion: Motion, spot: DuetSpot, delta: number): void {
  const move = closing(delta, DUET_FEEL.settleSeconds);
  motion.x += (spot.x - motion.x) * move;
  motion.z += (spot.z - motion.z) * move;
  motion.facing += shortest(motion.facing, spot.facing) * closing(delta, DUET_FEEL.turnSeconds);
  motion.speed = 0;
  motion.action = null;
}

export class DuetStage {
  private plan: DuetPlan | null = null;
  private seconds = 0;

  /** Starts a duet between the two where they stand now. */
  start(kind: DuetKind, lead: Motion, other: Motion): void {
    this.plan = planDuet(kind, lead, other);
    this.seconds = 0;
  }

  /** Stops it, handing both raccoons back with no clip and no face asked for. */
  stop(lead: Motion, other: Motion): void {
    this.plan = null;
    for (const motion of [lead, other]) {
      motion.clip = null;
      motion.expression = null;
    }
  }

  get playing(): DuetKind | null {
    return this.plan?.kind ?? null;
  }

  /** One frame. Returns true on the frame the duet finishes. */
  update(delta: number, lead: Motion, other: Motion): boolean {
    const plan = this.plan;
    if (plan === null) return false;
    this.seconds += delta;
    const now = duetAt(plan.kind, this.seconds);
    toward(lead, plan.lead, delta);
    toward(other, plan.other, delta);
    lead.clip = now.lead.clip;
    lead.expression = now.lead.expression;
    other.clip = now.other.clip;
    other.expression = now.other.expression;
    if (!now.done) return false;
    this.stop(lead, other);
    return true;
  }
}
