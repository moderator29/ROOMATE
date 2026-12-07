/**
 * Why a raccoon falls ill.
 *
 * The founder's rule: nothing may happen to a player without warning and
 * without a way to act. So illness is never a dice roll on its own — it is
 * a weighted sum of four things already on the player's own screen, and
 * this function hands back every cause it counted so the screen can name
 * them. A player who goes down with something can always point at the
 * reason and at the meter that showed it coming.
 *
 * Pure. No clock is read and no random number is drawn: the same needs and
 * the same flat give the same risk on the client and on the server.
 */

import { LIFE, type NeedKey } from '@roomate/content';
import type { Needs } from '../needs/needs.js';

/** One thing working against a raccoon, and how much of the risk it is. */
export interface RiskCause {
  readonly id: 'hunger' | 'hygiene' | 'energy' | 'flat';
  /** 0 to 1: how far gone this one cause is. */
  readonly severity: number;
  /** What it contributes to the total risk, 0 to 1. */
  readonly share: number;
}

export interface IllnessRisk {
  /** 0 to 1. Compare against `LIFE.risk.warnAt` and `LIFE.risk.startAt`. */
  readonly risk: number;
  /** Every cause that counted for anything, worst first. */
  readonly causes: readonly RiskCause[];
}

/** 0 below `from`, 1 at or under `to`. A need falling towards nothing. */
function ramp(value: number, from: number, to: number): number {
  if (value >= from) return 0;
  if (value <= to) return 1;
  return (from - value) / (from - to);
}

/**
 * How close a raccoon is to going down with something.
 *
 * One neglected need can never reach the warning line on its own: the
 * heaviest weight is 0.3 against a warning at 0.45. It takes two kinds of
 * neglect, which is what makes the warning fair rather than a tax on a bad
 * morning.
 */
export function illnessRisk(needs: Needs, cleanliness: number): IllnessRisk {
  const { noticeBelow, worstAt, weights, flatNoticeBelow } = LIFE.risk;
  const fromNeed = (key: NeedKey, id: RiskCause['id'], weight: number): RiskCause => {
    const severity = ramp(needs[key], noticeBelow, worstAt);
    return { id, severity, share: severity * weight };
  };

  const causes: RiskCause[] = [
    fromNeed('hunger', 'hunger', weights.hunger),
    fromNeed('hygiene', 'hygiene', weights.hygiene),
    fromNeed('energy', 'energy', weights.energy),
    {
      id: 'flat',
      severity: ramp(cleanliness, flatNoticeBelow, 0),
      share: ramp(cleanliness, flatNoticeBelow, 0) * weights.flat,
    },
  ];

  const counted = causes
    .filter((cause) => cause.share > 0)
    .sort((a, b) => b.share - a.share);
  const risk = counted.reduce((sum, cause) => sum + cause.share, 0);
  return { risk: Math.min(1, risk), causes: counted };
}

/** Where the risk reads on the screen: fine, telling on you, or trouble. */
export type RiskBand = 'safe' | 'watch' | 'bad';

export function riskBand(risk: number): RiskBand {
  if (risk >= LIFE.risk.startAt) return 'bad';
  if (risk >= LIFE.risk.warnAt) return 'watch';
  return 'safe';
}

/**
 * Whether today is the day it bites.
 *
 * Checked once a sim day has turned, never mid-day: a raccoon who eats
 * badly for an afternoon has until bedtime to fix it, and a warning the
 * player cannot act on is not a warning.
 */
export function illnessDue(risk: number, dayTurned: boolean): boolean {
  return dayTurned && risk >= LIFE.risk.startAt;
}
