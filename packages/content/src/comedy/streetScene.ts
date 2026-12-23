/**
 * The street outside Number 14 on a snowy afternoon: the city film's
 * headline (`docs/founder/COMEDY-LIBRARY.md` #60, the slippery pavement).
 *
 * Two flatmates chat on the pavement. Two more walk up together and wave
 * them over. Then the Gym Bro strides past, far too sure of himself, hits
 * the ice, slides into the snow pile at the kerb, gets up and swears he
 * meant to do it. The street laughs.
 *
 * The beats are the comedy library's own vocabulary, played by the same
 * stage player as the flat's scenes. The roles here are only slots for the
 * five raccoons: nobody is cast by fit, because this is directed.
 */

import type { CharacterId } from '../characters.js';
import {
  at,
  catchCam,
  does,
  face,
  getUp,
  go,
  look,
  lookAt,
  mark,
  pause,
  say,
  shout,
  slip,
  sting,
  withPrev,
  fall,
} from './beats.js';
import type { SceneScriptDef } from './script.js';
import type { BitBeat, BitRole } from './types.js';

/** The street the scene is on and its place along it (`MARKET_ROW_LAYOUT`). */
export interface StreetSceneDef extends Pick<SceneScriptDef, 'cast' | 'marks' | 'entrances'> {
  readonly id: string;
  readonly cast: SceneScriptDef['cast'];
  /** Who plays each slot. */
  readonly roles: Readonly<Record<BitRole, CharacterId>>;
  readonly beats: readonly BitBeat[];
  /** The ice: where it is, how far a raccoon slides on it, metres. */
  readonly ice: { readonly x: number; readonly z: number; readonly slideM: number };
  /** The snow pile at the kerb, metres. */
  readonly pile: { readonly x: number; readonly z: number; readonly radiusM: number };
}

/* The south pavement of the Row (street-e2), outside Number 14. Facing 90 is east. */
const Z = 18.75;

export const STREET_SCENE: StreetSceneDef = {
  id: 'street-slippery-pavement',
  roles: {
    culprit: 'gymbro',
    owner: 'nightowl',
    witness: 'billpayer',
    authority: 'boss',
    bystander: 'freeloader',
  },
  cast: [
    { character: 'nightowl', start: { x: -10.4, z: Z + 0.1, facingDeg: 270 } },
    { character: 'billpayer', start: { x: -11.5, z: Z - 0.05, facingDeg: 90 } },
    /* On the far corner's pavement, not in the cross street's mouth: a
       raccoon cast in a lane is one the traffic must stop for (DECISIONS
       92611891). They cross at the corner on their way up. */
    { character: 'boss', start: { x: 6.6, z: Z - 0.2, facingDeg: 270 } },
    { character: 'freeloader', start: { x: 7.2, z: Z + 0.55, facingDeg: 270 } },
    { character: 'gymbro', start: { x: -27, z: Z + 0.2, facingDeg: 90 } },
  ],
  marks: {
    'room:chat#boss': { x: -7.4, z: Z - 0.3, facingDeg: 270 },
    'room:chat#freeloader': { x: -7.2, z: Z + 0.6, facingDeg: 250 },
    'room:door#gymbro': { x: -27, z: Z + 0.2, facingDeg: 90 },
    /* He spins on the ice and goes over backwards, into the pile. */
    'room:pile#gymbro': { x: -15.2, z: Z + 0.6, facingDeg: 265 },
    /* He stops at the kerb, on the pavement, not out in the cross street. */
    'room:onward#gymbro': { x: -6.2, z: Z + 0.2, facingDeg: 90 },
  },
  entrances: { gymbro: { x: -17.6, z: Z + 0.25, facingDeg: 90 } },
  ice: { x: -17, z: Z + 0.25, slideM: 1.6 },
  pile: { x: -14.3, z: Z + 0.55, radiusM: 0.75 },
  beats: [
    /* The pair on the pavement, mid-story. */
    face('owner', 'happy'),
    withPrev(face('witness', 'happy')),
    say('owner', 'So I said, that is not my cereal.'),
    say('witness', 'It was your cereal.'),
    { ...does('owner', 'shrug'), ms: 900 },
    /* Two more come up the street together and wave. */
    withPrev({ ...go('authority', at.room('chat'), 'walk'), ms: 5200 }),
    withPrev({ ...go('bystander', at.room('chat'), 'walk'), ms: 5200 }),
    say('witness', 'Mostly your cereal.'),
    { ...does('authority', 'waft'), ms: 1400 },
    withPrev(say('authority', 'Snow day! Nobody is going to work.')),
    look('owner', 'authority'),
    withPrev(look('witness', 'authority')),
    withPrev({ ...does('owner', 'waft'), ms: 1400 }),
    { ...does('witness', 'waft'), ms: 1200 },
    face('bystander', 'happy'),
    say('bystander', 'I never go to work. Every day is a snow day.'),
    /* Here he comes. */
    /* Up the pavement past Number 14, chest first. */
    { beat: 'enter', who: 'culprit', from: at.room('door'), ms: 5600 },
    withPrev(face('culprit', 'smug')),
    withPrev(say('culprit', 'Winter is just cardio with a view.')),
    slip('culprit'),
    withPrev(sting('fall')),
    withPrev(face('culprit', 'wide')),
    fall('culprit', at.room('pile')),
    withPrev(sting('trombone')),
    look('owner', 'culprit'),
    withPrev(look('witness', 'culprit')),
    withPrev(look('authority', 'culprit')),
    withPrev(look('bystander', 'culprit')),
    withPrev(mark('owner', 'exclaim')),
    pause(900),
    getUp('culprit', true),
    { ...does('culprit', 'sniff'), ms: 1300 },
    withPrev(face('culprit', 'guilty')),
    catchCam('culprit'),
    face('culprit', 'smug'),
    shout('culprit', 'Meant to do that. Snow angel. Advanced.'),
    { ...does('owner', 'slow-clap'), ms: 1800 },
    withPrev(face('owner', 'happy')),
    withPrev({ ...does('bystander', 'slow-clap'), ms: 1800 }),
    say('witness', 'Ten out of ten. The landing needs work.'),
    lookAt('culprit', at.room('onward')),
    { ...go('culprit', at.room('onward'), 'walk'), ms: 4800 },
    withPrev({ ...mark('culprit', 'sweat'), ms: 1200 }),
    say('authority', 'He has done that every day this week.'),
    pause(1200),
  ],
};

/**
 * Who plays it on the street of the game. The film's five live in the flat,
 * and are up there while this goes round and round outside; one of them is
 * the player. So the street's own people have the same bad morning.
 */
const PASSING_CAST: Readonly<Record<string, CharacterId>> = {
  gymbro: 'techbro',
  nightowl: 'student',
  billpayer: 'banker',
  boss: 'influencer',
  freeloader: 'musician',
};
/** Takes the place of whichever of them the player is. */
const PASSING_SPARE: CharacterId = 'server';

/** The same scene with nobody in it the player knows, and not the player. */
export function streetScenePassing(player: CharacterId): StreetSceneDef {
  const played = (who: CharacterId): CharacterId => {
    const by = PASSING_CAST[who] ?? who;
    return by === player ? PASSING_SPARE : by;
  };
  const named = <T>(spots: Readonly<Record<string, T>>): Record<string, T> =>
    Object.fromEntries(
      Object.entries(spots).map(([key, spot]) => {
        const [where, who] = key.split('#');
        return [who === undefined ? key : `${String(where)}#${played(who as CharacterId)}`, spot];
      }),
    );
  const { roles, cast, marks, entrances } = STREET_SCENE;
  return {
    ...STREET_SCENE,
    roles: {
      culprit: played(roles.culprit),
      owner: played(roles.owner),
      witness: played(roles.witness),
      authority: played(roles.authority),
      bystander: played(roles.bystander),
    },
    cast: cast.map((one) => ({ ...one, character: played(one.character) })),
    marks: named({
      ...marks,
      /* He walks off between these two, and some of the street's heads are wider than the film's. */
      'room:chat#boss': { x: -7.4, z: Z - 0.4, facingDeg: 270 },
      'room:chat#freeloader': { x: -7.2, z: Z + 0.72, facingDeg: 250 },
    }),
    entrances: Object.fromEntries(
      Object.entries(entrances ?? {}).map(([who, spot]) => [played(who as CharacterId), spot]),
    ),
  };
}
