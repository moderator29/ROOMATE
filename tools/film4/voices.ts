/** What is said in The World: a take by its id, with its words written under it for as long as it lasts. */

import { readFileSync } from 'node:fs';
import { FILM1_LINES } from '../voiceover/film1.ts';
import { FILM2_LINES } from '../voiceover/film2.ts';
import { FILM3_LINES } from '../voiceover/film3.ts';
import { FILM4_LINES } from '../voiceover/film4.ts';
import type { Caption, SoundCue } from '../film/shot.ts';
import type { CharacterId } from '../../packages/content/src/index.ts';
import type { StillSpec } from '../../apps/client/src/stills/stillStage.ts';

const LENGTHS = JSON.parse(
  readFileSync(new URL('../voiceover/lengths.json', import.meta.url), 'utf8'),
) as Readonly<Record<string, number>>;
const LIPS = JSON.parse(
  readFileSync(
    new URL('../../apps/client/public/assets/voiceover/lips.json', import.meta.url),
    'utf8',
  ),
) as { readonly rate: number; readonly takes: Readonly<Record<string, string>> };
const LINES = [...FILM1_LINES, ...FILM2_LINES, ...FILM3_LINES, ...FILM4_LINES];

/** The words stay this long after the voice, seconds. */
const READ_ON = 0.35;

export interface Said {
  readonly caption: Caption;
  readonly sound: SoundCue;
}

export function say(t: number, id: string, gain = 0, high = false): Said {
  const line = LINES.find((one) => one.id === id);
  if (line === undefined) throw new Error(`No line ${id}`);
  /* A line whose take is still to come is given the room it was written for. */
  const long = LENGTHS[id] ?? line.maxSeconds;
  return {
    caption: {
      t,
      until: t + long + READ_ON,
      who: line.who,
      text: line.words,
      ...(high ? { high } : {}),
    },
    sound: { t, file: id, gain, voice: true },
  };
}

/** How open the speaker's mouth is, 0 to 1, when the take began at `from`. */
function mouth(id: string, from: number, t: number): number {
  const levels = LIPS.takes[id];
  if (levels === undefined) throw new Error(`No lips for ${id}`);
  const at = Math.floor((t - from) * LIPS.rate);
  return at < 0 ? 0 : (Buffer.from(levels, 'base64')[at] ?? 0) / 255;
}

/** The stage with one of them saying a take, his mouth on its words, from `from` on. */
export function saying(
  spec: StillSpec,
  who: CharacterId,
  id: string,
  from: number,
  t: number,
): StillSpec {
  const talk = mouth(id, from, t);
  return {
    ...spec,
    ...(spec.cast === undefined
      ? {}
      : { cast: spec.cast.map((actor) => (actor.id === who ? { ...actor, talk } : actor)) }),
  };
}
