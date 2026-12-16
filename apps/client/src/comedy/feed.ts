/**
 * From the wire to the stage. The room's `comedyStage` and the solo desk's
 * parts land in `state/comedy.ts`; each new one is narrowed here to the
 * beats the screens present and handed to the stage. The envelope was
 * checked by zod on arrival; a direction's own fields are checked here,
 * and one that does not hold together is skipped rather than shown wrong.
 * Bodies, props and faces are World's and are left out.
 */

import type { ComedySting, RippleChip, StageDirection, Tone } from '@roomate/content';
import type { ComedyStageMessage } from '@roomate/shared';
import type { ComedyStage } from '@roomate/sim';
import { useComedy as useComedyFeed } from '../state/comedy.ts';
import { receiveStage } from './stage.ts';
import { staged } from './showcase/useShowcase.ts';

const TONES: readonly Tone[] = ['calm', 'loud', 'whisper', 'sing'];
const STINGS: readonly ComedySting[] = ['catch', 'fall', 'reveal', 'trombone', 'alarm'];

type Loose = Readonly<Record<string, unknown>>;

function text(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function chipOf(value: unknown): RippleChip | null {
  if (typeof value !== 'object' || value === null) return null;
  const chip = value as Loose;
  const up = chip['up'];
  switch (chip['kind']) {
    case 'need':
    case 'bond':
    case 'patience':
    case 'nickname':
    case 'scar':
    case 'receipt':
      break;
    default:
      return null;
  }
  if (chip['kind'] === 'nickname') return text(chip['name']) ? (value as RippleChip) : null;
  if (chip['kind'] === 'scar') return text(chip['scar']) ? (value as RippleChip) : null;
  if (chip['kind'] === 'receipt') return text(chip['buyableId']) ? (value as RippleChip) : null;
  if (chip['kind'] === 'bond' && !text(chip['withId'])) return null;
  if (chip['kind'] === 'need' && !text(chip['need'])) return null;
  return typeof up === 'boolean' ? (value as RippleChip) : null;
}

/** One direction, if it is one the screens present and it holds together. */
export function presented(raw: ComedyStageMessage['directions'][number]): StageDirection | null {
  const d = raw as Loose;
  const timing = { atMs: raw.atMs, ms: raw.ms };
  switch (raw.beat) {
    case 'say': {
      const tone = TONES.find((one) => one === d['tone']) ?? 'calm';
      return text(d['who']) && text(d['line'])
        ? { ...timing, beat: 'say', who: d['who'], line: d['line'], tone }
        : null;
    }
    case 'catchCam':
      return text(d['on']) ? { ...timing, beat: 'catchCam', on: d['on'] } : null;
    case 'sting': {
      const sting = STINGS.find((one) => one === d['sting']);
      return sting === undefined ? null : { ...timing, beat: 'sting', sting };
    }
    case 'choice':
      return text(d['chooserId']) ? { ...timing, beat: 'choice', chooserId: d['chooserId'] } : null;
    case 'chip': {
      const chip = chipOf(d['chip']);
      return text(d['who']) && chip !== null
        ? { ...timing, beat: 'chip', who: d['who'], chip }
        : null;
    }
    default:
      return null;
  }
}

export function toStage(message: ComedyStageMessage): ComedyStage {
  const directions: StageDirection[] = [];
  for (const raw of message.directions) {
    const one = presented(raw);
    if (one !== null) directions.push(one);
  }
  /* The last beat's end is the part's length, so keep the latest moment. */
  const last = message.directions.reduce((end, d) => Math.max(end, d.atMs + d.ms), 0);
  directions.push({ atMs: last, ms: 0, beat: 'wait' });
  return {
    runId: message.runId,
    bitId: message.bitId,
    part: message.part,
    directions,
    ...(message.choice === undefined ? {} : { choice: message.choice }),
  };
}

/** Plays every part that arrives from now on. Returns the unsubscribe. */
export function followComedy(): () => void {
  let seen = useComedyFeed.getState().stages;
  return useComedyFeed.subscribe((state) => {
    if (state.stages === seen) return;
    const fresh = state.stages.filter((stage) => !seen.includes(stage));
    seen = state.stages;
    for (const stage of fresh) {
      /* The night showcase stages its own bodies, lines and choice. */
      if (!staged(stage.runId)) receiveStage(toStage(stage));
    }
  });
}
