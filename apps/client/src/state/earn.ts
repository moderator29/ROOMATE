/**
 * The one way Coin comes in: ask who pays, and let exactly one side pay.
 *
 * A screen says what was done, under an id made once for that run. In a
 * build that plays on the server's purse the server is asked: it names the
 * amount from its own count, or says no. When it does not settle that kind
 * of thing yet (`not-open`), and in a build with no server purse, the device
 * pays the figure it worked out, as it always did.
 *
 * An ask is written down before it is sent and struck off when it is
 * answered, so a dropped line or a closed tab ends as one payment: the same
 * id goes out again later. Nothing is shown as paid until it is.
 */

import { z } from 'zod';
import type { WalletClock } from '@roomate/sim';
import {
  purseIntentSchema,
  purseLifeSchema,
  type PurseIntent,
  type PurseRefusal,
} from '@roomate/shared';
import { useJar } from './jar.ts';
import { playsOnServer, purseLink } from './onePurse.ts';
import { lifeMark } from './thisLife.ts';

const ASKS_KEY = 'roomate.coin.asks.v1';
/** More unanswered asks than this and the oldest are let go: it is a day's work many times over. */
const ASKS_KEPT = 40;

export interface EarnAsk {
  /** The run: made once, sent unchanged on every retry. */
  readonly runId: string;
  /** What was done, by the server's rule for it: `shift`, `odd-job`, `roster`. */
  readonly type: string;
  readonly id: string;
  /** What this device pays when it is the one that pays. */
  readonly deviceMinor: number;
  /** The words for the device's own ledger line. */
  readonly note: string;
}

export type Earned =
  | { readonly state: 'paid'; readonly by: 'server' | 'device'; readonly amountMinor: number }
  /** Somebody said no, and nothing moved. */
  | { readonly state: 'refused'; readonly code: PurseRefusal | 'device' }
  /** Asked, and no answer yet. It is asked again by itself. */
  | { readonly state: 'waiting' };

const askSchema = z.object({
  runId: purseIntentSchema.shape.intentId,
  type: z.string(),
  id: z.string(),
  deviceMinor: z.number().int().nonnegative(),
  note: z.string(),
  /** The life it was earned in. */
  life: purseLifeSchema.nullable().catch(null).default(null),
  at: z.object({ day: z.number().int(), minuteOfDay: z.number() }),
});
type KeptAsk = z.infer<typeof askSchema>;

function readAsks(): KeptAsk[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(ASKS_KEY) ?? '[]');
    return z.array(askSchema).catch([]).parse(stored);
  } catch {
    return [];
  }
}

function writeAsks(asks: readonly KeptAsk[]): void {
  try {
    window.localStorage.setItem(ASKS_KEY, JSON.stringify(asks.slice(-ASKS_KEPT)));
  } catch {
    // A browser that keeps nothing still gets this visit's answer.
  }
}

/**
 * Paid here. Once, because each run comes this way once: its ask is struck
 * off before this is called. The Jar's own paid-once keys are not used: they
 * keep the newest few hundred, and a day's work would push out the story's.
 */
function payOnDevice(ask: KeptAsk): Earned {
  // A raccoon who has been deleted is not paid into the next one's pocket.
  if (ask.life !== lifeMark()) return { state: 'refused', code: 'device' };
  if (ask.deviceMinor <= 0) return { state: 'refused', code: 'device' };
  const paid = useJar.getState().earn(ask.deviceMinor, ask.note, ask.at);
  return paid.ok
    ? { state: 'paid', by: 'device', amountMinor: ask.deviceMinor }
    : { state: 'refused', code: 'device' };
}

/** Asks on their way, so the same run is never in the air twice. */
const inFlight = new Map<string, Promise<Earned>>();

async function askServer(ask: KeptAsk): Promise<Earned> {
  const { transport, identity, purse } = purseLink();
  const who = await identity();
  if (who === null) return { state: 'waiting' };
  const intent: PurseIntent = {
    intentId: ask.runId,
    kind: 'earn',
    what: {
      type: ask.type,
      id: ask.id,
      ...(ask.life === null ? {} : { params: { life: ask.life } }),
    },
  };
  const sent = await transport.intent(who, intent);
  if (!sent.sent) return { state: 'waiting' };
  writeAsks(readAsks().filter((kept) => kept.runId !== ask.runId));
  const answer = sent.body;
  if (answer.ok) {
    void purse.refresh();
    return { state: 'paid', by: 'server', amountMinor: answer.entry.amountMinor };
  }
  return answer.code === 'not-open' ? payOnDevice(ask) : { state: 'refused', code: answer.code };
}

function send(ask: KeptAsk): Promise<Earned> {
  const going = inFlight.get(ask.runId);
  if (going !== undefined) return going;
  const answer = askServer(ask)
    .catch((): Earned => ({ state: 'waiting' }))
    .finally(() => inFlight.delete(ask.runId));
  inFlight.set(ask.runId, answer);
  return answer;
}

/**
 * Be paid for one run. `settled` is told once: at once when this device
 * pays, when the server has answered otherwise.
 */
export function earnCoin(ask: EarnAsk, at: WalletClock, settled: (result: Earned) => void): void {
  const kept: KeptAsk = {
    ...ask,
    life: lifeMark(),
    at: { day: at.day, minuteOfDay: at.minuteOfDay },
  };
  if (!playsOnServer()) {
    settled(payOnDevice(kept));
    return;
  }
  writeAsks([...readAsks().filter((one) => one.runId !== ask.runId), kept]);
  void send(kept).then((result) => {
    // Started over while it was in the air: there is nobody left to tell.
    if (kept.life === lifeMark()) settled(result);
  });
}

/** Let go of every wage not answered yet: the raccoon who was owed them is gone (`wipeSave`). */
export function forgetEarnings(): void {
  writeAsks([]);
}

/** Send again whatever has not been answered: on opening a screen that earns. */
export async function resendEarnings(): Promise<void> {
  if (!playsOnServer()) return;
  for (const ask of readAsks()) await send(ask);
}

/**
 * How much paid work is left before a shift is started: a count when the
 * server settles work, `device` when this device pays and its own day is
 * the limit, and null when the server could not be asked.
 */
export type PaidWorkLeft =
  | { readonly shifts: number; readonly oddJobs: number; readonly nextDayInMs: number }
  | 'device'
  | null;

export async function askWorkLeft(): Promise<PaidWorkLeft> {
  if (!playsOnServer()) return 'device';
  const { transport, identity } = purseLink();
  const who = await identity();
  if (who === null) return null;
  const sent = await transport.workLeft(who);
  if (!sent.sent) return null;
  return sent.body.settles ? sent.body : 'device';
}

/** The balance as the server has it, for a screen that is opening. Each wage brings it again by itself. */
export function askBalance(): void {
  if (playsOnServer()) void purseLink().purse.refresh();
}

/** What is known before anybody has been asked: a build with no server purse never needs to. */
export function workLeftUnasked(): PaidWorkLeft {
  return playsOnServer() ? null : 'device';
}
