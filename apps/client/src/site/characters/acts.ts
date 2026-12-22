/**
 * How each raccoon carries themselves in the queue: the pose they are
 * photographed in, the one they snap into when poked, and the way they
 * fidget while they wait. The clips and faces are the game's own;
 * `tools/stills/cast.ts` takes the photographs from this table.
 */

import type { CharacterClip, CharacterId, Expression } from '@roomate/content';
import type { StillId } from '../media/Still.tsx';

/** How they fidget (characters.module.css). */
export type Fidget = 'sway' | 'bob' | 'tap' | 'sag' | 'shiver';

export interface Act {
  readonly move: Fidget;
  readonly waits: readonly [CharacterClip, Expression];
  readonly reacts: readonly [CharacterClip, Expression];
  readonly still: StillId;
  readonly poked: StillId;
}

function act<Id extends CharacterId>(
  id: Id,
  move: Fidget,
  waits: Act['waits'],
  reacts: Act['reacts'],
): Act {
  return { move, waits, reacts, still: `cast-${id}`, poked: `cast-${id}-poked` };
}

export const ACTS: Readonly<Record<CharacterId, Act>> = {
  boss: act('boss', 'sway', ['pose-arms-folded', 'smug'], ['laugh', 'laughing']),
  bosslady: act('bosslady', 'tap', ['hands-hips', 'suspicious'], ['argue-point', 'angry']),
  billpayer: act('billpayer', 'sag', ['phone', 'deadpan'], ['facepalm', 'frustrated']),
  freeloader: act('freeloader', 'bob', ['shrug', 'cheeky'], ['caught-freeze', 'guilty']),
  cryptodegen: act('cryptodegen', 'shiver', ['phone-type', 'nervous'], ['cheer', 'starstruck']),
  nightowl: act('nightowl', 'sag', ['look-around', 'yawn'], ['double-take', 'surprised']),
  gymbro: act('gymbro', 'bob', ['pose-flex', 'proud'], ['dance-groove', 'happy']),
  landlord: act('landlord', 'tap', ['door-knock', 'suspicious'], ['pose-arms-folded', 'smug']),
  rider: act('rider', 'bob', ['wave', 'happy'], ['react-jump', 'surprised']),
  shopkeeper: act('shopkeeper', 'sway', ['talk', 'happy'], ['eye-roll', 'eye-roll']),
  cook: act('cook', 'sway', ['cook', 'proud'], ['argue-point', 'frustrated']),
  server: act('server', 'tap', ['bar-serve', 'wink'], ['laugh', 'giggle']),
  caretaker: act('caretaker', 'sag', ['broom-guitar', 'cheeky'], ['shrug', 'deadpan']),
  meterreader: act('meterreader', 'sway', ['listen', 'suspicious'], ['talk', 'scheming']),
  nurse: act('nurse', 'sway', ['wave', 'happy'], ['facepalm', 'deadpan']),
  student: act('student', 'shiver', ['phone', 'nervous'], ['pose-nod', 'pleading']),
  influencer: act('influencer', 'bob', ['pose-wink', 'wink'], ['dance-party', 'starstruck']),
  musician: act('musician', 'bob', ['dance-groove', 'happy'], ['broom-guitar', 'laughing']),
  techbro: act('techbro', 'tap', ['talk', 'smug'], ['pose-arms-folded', 'proud']),
  banker: act('banker', 'sway', ['hands-hips', 'smug'], ['fake-call', 'nervous']),
};
