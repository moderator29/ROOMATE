/**
 * Where every sound in the game came from, and the licence it came under.
 *
 * Lane 29's catalogue (`docs/design/SOUND-CATALOGUE.md`) names a source for
 * each sound. A source is either a library cleared as a whole (its licence
 * file kept beside the audio) or one Freesound page, whose licence was read
 * on that page at download time. `ASSETS.csv` carries the same licence row
 * per file, and `catalogue.test.ts` holds the two together.
 */

export type SoundLicence = 'CC0-1.0' | 'CC-BY-4.0' | 'Owned by ROOMATE';

export interface SoundSource {
  readonly licence: SoundLicence;
  readonly author: string;
  /** The page the licence was read on. */
  readonly url: string;
}

export const SOUND_SOURCES = {
  wyzowl: {
    licence: 'CC0-1.0',
    author: 'Wyzowl (SFX Kit)',
    url: 'https://github.com/wyzowl/sfx-kit',
  },
  oculus: {
    licence: 'CC-BY-4.0',
    author: 'Oculus VR, LLC (Oculus Audio Pack 01)',
    url: 'https://github.com/facebookincubator/meta-open-sound',
  },
  constructive: {
    licence: 'CC0-1.0',
    author: 'Constructive (foley)',
    url: 'https://github.com/constructive-io/media-engine-library-foley',
  },
  roomate: {
    licence: 'Owned by ROOMATE',
    author: 'EBEN STUDIO for ROOMATE (tools/audio/make-sounds.ts)',
    url: 'tools/audio/make-sounds.ts',
  },
  'freesound-205835': {
    licence: 'CC0-1.0',
    author: 'Yuval',
    url: 'https://freesound.org/people/Yuval/sounds/205835/',
  },
  'freesound-338106': {
    licence: 'CC0-1.0',
    author: 'SpliceSound',
    url: 'https://freesound.org/people/SpliceSound/sounds/338106/',
  },
  'freesound-596538': {
    licence: 'CC0-1.0',
    author: 'tothrec2',
    url: 'https://freesound.org/people/tothrec2/sounds/596538/',
  },
  'freesound-720441': {
    licence: 'CC0-1.0',
    author: 'bruno.auzet',
    url: 'https://freesound.org/people/bruno.auzet/sounds/720441/',
  },
  'freesound-697217': {
    licence: 'CC0-1.0',
    author: 'dhallcomposer',
    url: 'https://freesound.org/people/dhallcomposer/sounds/697217/',
  },
  'freesound-459981': {
    licence: 'CC0-1.0',
    author: 'florianreichelt',
    url: 'https://freesound.org/people/florianreichelt/sounds/459981/',
  },
  'freesound-244053': {
    licence: 'CC0-1.0',
    author: 'lennyboy',
    url: 'https://freesound.org/people/lennyboy/sounds/244053/',
  },
  'freesound-427841': {
    licence: 'CC0-1.0',
    author: 'leonelmail',
    url: 'https://freesound.org/people/leonelmail/sounds/427841/',
  },
  'freesound-162317': {
    licence: 'CC0-1.0',
    author: 'robmerkle',
    url: 'https://freesound.org/people/robmerkle/sounds/162317/',
  },
  'freesound-584048': {
    licence: 'CC0-1.0',
    author: 'Eigeus',
    url: 'https://freesound.org/people/Eigeus/sounds/584048/',
  },
  'freesound-482687': {
    licence: 'CC0-1.0',
    author: 'SukritSen',
    url: 'https://freesound.org/people/SukritSen/sounds/482687/',
  },
  'freesound-385104': {
    licence: 'CC0-1.0',
    author: 'softwalls',
    url: 'https://freesound.org/people/softwalls/sounds/385104/',
  },
  'freesound-270881': {
    licence: 'CC0-1.0',
    author: 'vonfleisch',
    url: 'https://freesound.org/people/vonfleisch/sounds/270881/',
  },
  'freesound-451946': {
    licence: 'CC0-1.0',
    author: 'kyles',
    url: 'https://freesound.org/people/kyles/sounds/451946/',
  },
  'freesound-703644': {
    licence: 'CC0-1.0',
    author: 'hobonski',
    url: 'https://freesound.org/people/hobonski/sounds/703644/',
  },
  'freesound-634880': {
    licence: 'CC0-1.0',
    author: 'brunoboselli',
    url: 'https://freesound.org/people/brunoboselli/sounds/634880/',
  },
  'freesound-405308': {
    licence: 'CC0-1.0',
    author: 'kyles',
    url: 'https://freesound.org/people/kyles/sounds/405308/',
  },
  'freesound-46310': {
    licence: 'CC0-1.0',
    author: 'moxobna',
    url: 'https://freesound.org/people/moxobna/sounds/46310/',
  },
  'freesound-465699': {
    licence: 'CC0-1.0',
    author: 'Breviceps',
    url: 'https://freesound.org/people/Breviceps/sounds/465699/',
  },
  'freesound-451733': {
    licence: 'CC0-1.0',
    author: 'florianreichelt',
    url: 'https://freesound.org/people/florianreichelt/sounds/451733/',
  },
  'freesound-870512': {
    licence: 'CC0-1.0',
    author: 'CHallSmith',
    url: 'https://freesound.org/people/CHallSmith/sounds/870512/',
  },
  'freesound-342638': {
    licence: 'CC0-1.0',
    author: 'cynthia_1968',
    url: 'https://freesound.org/people/cynthia_1968/sounds/342638/',
  },
  'freesound-194636': {
    licence: 'CC0-1.0',
    author: 'martian',
    url: 'https://freesound.org/people/martian/sounds/194636/',
  },
  'freesound-637625': {
    licence: 'CC0-1.0',
    author: 'kyles',
    url: 'https://freesound.org/people/kyles/sounds/637625/',
  },
  'freesound-402845': {
    licence: 'CC0-1.0',
    author: 'BageBoy',
    url: 'https://freesound.org/people/BageBoy/sounds/402845/',
  },
  'freesound-332271': {
    licence: 'CC0-1.0',
    author: 'evsecrets',
    url: 'https://freesound.org/people/evsecrets/sounds/332271/',
  },
  'freesound-421858': {
    licence: 'CC0-1.0',
    author: 'rocketchicken',
    url: 'https://freesound.org/people/rocketchicken/sounds/421858/',
  },
  'freesound-766036': {
    licence: 'CC0-1.0',
    author: 'Elizabethmoimane',
    url: 'https://freesound.org/people/Elizabethmoimane/sounds/766036/',
  },
  'freesound-745877': {
    licence: 'CC0-1.0',
    author: 'nicotep',
    url: 'https://freesound.org/people/nicotep/sounds/745877/',
  },
  'freesound-175836': {
    licence: 'CC0-1.0',
    author: 'amthomas101',
    url: 'https://freesound.org/people/amthomas101/sounds/175836/',
  },
  'freesound-119455': {
    licence: 'CC0-1.0',
    author: 'lmbubec',
    url: 'https://freesound.org/people/lmbubec/sounds/119455/',
  },
  'freesound-724078': {
    licence: 'CC0-1.0',
    author: 'brucehep',
    url: 'https://freesound.org/people/brucehep/sounds/724078/',
  },
  'freesound-420464': {
    licence: 'CC0-1.0',
    author: 'TheNashvilleJason',
    url: 'https://freesound.org/people/TheNashvilleJason/sounds/420464/',
  },
  'freesound-484486': {
    licence: 'CC0-1.0',
    author: 'JPBILLINGSLEYJR',
    url: 'https://freesound.org/people/JPBILLINGSLEYJR/sounds/484486/',
  },
  'freesound-540398': {
    licence: 'CC0-1.0',
    author: 'bikesnbassboi',
    url: 'https://freesound.org/people/bikesnbassboi/sounds/540398/',
  },
  'freesound-263111': {
    licence: 'CC0-1.0',
    author: 'lauramellis',
    url: 'https://freesound.org/people/lauramellis/sounds/263111/',
  },
  'freesound-110130': {
    licence: 'CC0-1.0',
    author: 'Ryding',
    url: 'https://freesound.org/people/Ryding/sounds/110130/',
  },
  'freesound-166703': {
    licence: 'CC0-1.0',
    author: 'Snapper4298',
    url: 'https://freesound.org/people/Snapper4298/sounds/166703/',
  },
  'freesound-251977': {
    licence: 'CC0-1.0',
    author: 'clif_creates',
    url: 'https://freesound.org/people/clif_creates/sounds/251977/',
  },
  'freesound-628404': {
    licence: 'CC0-1.0',
    author: 'xkeril',
    url: 'https://freesound.org/people/xkeril/sounds/628404/',
  },
  'freesound-871591': {
    licence: 'CC0-1.0',
    author: 'brunoboselli',
    url: 'https://freesound.org/people/brunoboselli/sounds/871591/',
  },
} as const satisfies Record<string, SoundSource>;

export type SoundSourceId = keyof typeof SOUND_SOURCES;
