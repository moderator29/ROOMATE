/**
 * The ROOMATE sound set, built from three free libraries.
 *
 * Until 9 December every sound in the game was synthesised from sines and
 * shaped noise (`make-sounds.ts`), because the first lane to try could not
 * reach a single asset host. Three libraries are reachable through git, so
 * the game now has real recordings: doors that are wood, a till that is a
 * till, five different footsteps per surface.
 *
 * Three sources, all cleared (CLAUDE.md section 12):
 *
 * - **SFX Kit** by Wyzowl — CC0 1.0, no credit required.
 *   github.com/wyzowl/sfx-kit
 * - **Oculus Audio Pack 01** by Oculus VR, LLC — CC BY 4.0, credited in
 *   `CREDITS.md`. Taken from Meta's own CC0 mirror, which carries the pack's
 *   licence and attribution files beside it.
 *   github.com/facebookincubator/meta-open-sound
 * - **foley** by Constructive — CC0 1.0, no credit required. The two music
 *   beds and a few ambience loops.
 *   github.com/constructive-io/media-engine-library-foley
 *
 * Every output file is logged in `ASSETS.csv` with its source file.
 *
 * Run it with the three checkouts beside each other:
 *
 *   ROOMATE_SFX_ROOT=/path/to/checkouts pnpm audio:import
 *
 * where that directory holds `sfx-kit`, `meta-open-sound` and
 * `media-engine-library-foley`. Nothing in the repository depends on the
 * script at build time: it writes the MP3s, which are committed.
 *
 * Mono everywhere, 32 kHz for one-shots and 32 kbps for the long beds: the
 * whole set has to stay a fraction of the 8 MB first-load budget, and it is
 * all noise, wood and chatter rather than music. The two music beds get
 * 64 kbps in stereo, because they are the one thing a player listens to.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../apps/client/public/assets/audio');

/** Where the three checkouts live. */
const ROOT = process.env['ROOMATE_SFX_ROOT'] ?? '/home/user';

/** Each library's own folder under the root, and the licence it carries. */
const PACKS = {
  sfxkit: {
    dir: join(ROOT, 'wyzowl/sfx-kit/sounds'),
    licence: 'CC0-1.0',
    author: 'Wyzowl',
    source: 'https://github.com/wyzowl/sfx-kit',
    extension: '.wav',
  },
  oculus: {
    dir: join(ROOT, 'facebookincubator/meta-open-sound/corpora/oculus-audio-pack/ogg'),
    licence: 'CC-BY-4.0',
    author: 'Oculus VR, LLC',
    source: 'https://github.com/facebookincubator/meta-open-sound',
    extension: '.ogg',
  },
  foley: {
    dir: join(ROOT, 'constructive-io/media-engine-library-foley/sounds'),
    licence: 'CC0-1.0',
    author: 'Constructive',
    source: 'https://github.com/constructive-io/media-engine-library-foley',
    extension: '.flac',
  },
} as const;

type PackName = keyof typeof PACKS;

interface Job {
  /** The file written under `public/assets/audio`, without its extension. */
  readonly out: string;
  readonly pack: PackName;
  /** The source file's name inside the pack, without its extension. */
  readonly from: string;
  /** Seconds to drop off the front. */
  readonly start?: number;
  /** Seconds to keep. Omitted keeps the rest of the file. */
  readonly seconds?: number;
  /**
   * Make it loop without a seam: the first `crossfade` seconds are mixed
   * with the seconds that follow the cut, so the end runs into the start.
   * Only for the beds.
   */
  readonly crossfade?: number;
  /** Linear gain, where a source sits far from the rest of the set. */
  readonly gain?: number;
  /** Stereo and a higher bitrate. The music beds only. */
  readonly music?: true;
  /**
   * Low-pass corner in hertz, for anything heard through a wall.
   *
   * A television next door, the neighbours' voices, the music inside a
   * venue: what reaches you is the bottom half of it, because a wall eats
   * the top. Recording a second take would be the honest way; a filter is
   * the cheap way and, through a wall, an indistinguishable one.
   */
  readonly muffle?: number;
}

/**
 * The whole set.
 *
 * Ordered the way the game uses it rather than by pack, so a missing sound
 * is obvious: interface, money, the flat, water, the street, the beds.
 */
const JOBS: readonly Job[] = [
  // --- The interface answering a thumb. SFX Kit, CC0.
  { out: 'tap', pack: 'sfxkit', from: 'interface/click-tap-soft' },
  { out: 'select', pack: 'sfxkit', from: 'interface/click-toggle-on-soft' },
  { out: 'confirm', pack: 'sfxkit', from: 'notifications/notification-success-soft' },
  { out: 'cancel', pack: 'sfxkit', from: 'interface/click-toggle-off-soft' },
  { out: 'error', pack: 'sfxkit', from: 'notifications/notification-error-soft' },
  { out: 'success', pack: 'sfxkit', from: 'notifications/notification-success-chime' },
  { out: 'goal', pack: 'sfxkit', from: 'notifications/notification-success-fanfare' },
  { out: 'toast', pack: 'sfxkit', from: 'notifications/notification-message-in-soft' },
  { out: 'sheet-open', pack: 'sfxkit', from: 'interface/click-snap-soft' },
  { out: 'sheet-close', pack: 'sfxkit', from: 'interface/click-clip-soft' },
  { out: 'need-low', pack: 'sfxkit', from: 'notifications/notification-attention-soft' },
  { out: 'emote', pack: 'sfxkit', from: 'pops/pop-medium-bubble' },
  { out: 'hour', pack: 'sfxkit', from: 'tones/tone-ding-mid' },
  { out: 'day-good', pack: 'sfxkit', from: 'notifications/notification-success-flourish' },
  { out: 'day-soft', pack: 'sfxkit', from: 'notifications/notification-failure-minor' },
  { out: 'applause', pack: 'sfxkit', from: 'celebration/celebration-applause-small' },
  { out: 'confetti', pack: 'sfxkit', from: 'celebration/celebration-popper' },

  // --- Money. SFX Kit, CC0.
  { out: 'coin', pack: 'sfxkit', from: 'money/money-coin-drop' },
  { out: 'coins-pour', pack: 'sfxkit', from: 'money/money-coins-pour' },
  { out: 'till', pack: 'sfxkit', from: 'money/money-register' },
  { out: 'notes', pack: 'sfxkit', from: 'money/money-notes' },
  { out: 'shop-bell', pack: 'sfxkit', from: 'everyday-props/props-shop-bell' },

  // --- Things the flat is made of. SFX Kit, CC0.
  { out: 'switch', pack: 'sfxkit', from: 'mechanical/mechanical-switch-light' },
  { out: 'latch', pack: 'sfxkit', from: 'mechanical/mechanical-latch-light' },
  { out: 'lock', pack: 'sfxkit', from: 'mechanical/mechanical-lock-heavy' },
  { out: 'blind', pack: 'sfxkit', from: 'mechanical/mechanical-shutter-light' },
  { out: 'pick-up', pack: 'sfxkit', from: 'foley/foley-plastic-touch' },
  { out: 'put-down', pack: 'sfxkit', from: 'foley/foley-wood-touch' },
  { out: 'cloth', pack: 'sfxkit', from: 'foley/foley-fabric-slide' },
  { out: 'glass', pack: 'sfxkit', from: 'foley/foley-glass-touch' },
  { out: 'page-turn', pack: 'sfxkit', from: 'everyday-props/props-page-turn' },
  { out: 'book-close', pack: 'sfxkit', from: 'everyday-props/props-book-close' },
  { out: 'scrub', pack: 'sfxkit', from: 'foley/foley-card-slide' },
  { out: 'zip', pack: 'sfxkit', from: 'everyday-props/props-zip' },
  { out: 'drip', pack: 'sfxkit', from: 'everyday-props/props-drip' },
  { out: 'splash', pack: 'sfxkit', from: 'everyday-props/props-splash' },
  { out: 'doorbell', pack: 'sfxkit', from: 'everyday-props/props-doorbell' },
  { out: 'phone-ring', pack: 'sfxkit', from: 'phone/phone-ring-modern' },
  { out: 'phone-buzz', pack: 'sfxkit', from: 'phone/phone-vibrate-table' },
  { out: 'alarm', pack: 'sfxkit', from: 'time/time-alarm' },
  { out: 'typing', pack: 'sfxkit', from: 'keyboard/keyboard-typing-steady-short' },

  // --- The flat, recorded. Oculus Audio Pack 01, CC BY 4.0.
  { out: 'door-open', pack: 'oculus', from: 'DOORWood_FrontDoorOpen_OS_01' },
  { out: 'door-close', pack: 'oculus', from: 'DOORWood_FrontDoorClose_OS_01' },
  { out: 'knock', pack: 'oculus', from: 'DOORKnck_OfficeDoorKnock_OS_01' },
  { out: 'slide-open', pack: 'oculus', from: 'DOORSlid_SlidingDoorOpen_OS_01' },
  { out: 'slide-close', pack: 'oculus', from: 'DOORSlid_SlidingDoorClose_OS_01' },
  { out: 'drawer-open', pack: 'oculus', from: 'DRWRWood_DrawerOpen_OS_02' },
  { out: 'drawer-close', pack: 'oculus', from: 'DRWRWood_DrawerClose_OS_02' },
  { out: 'fridge-open', pack: 'oculus', from: 'DRWRWood_DrawerOpen_OS_01', gain: 0.9 },
  { out: 'fridge-close', pack: 'oculus', from: 'DOORWood_FrontDoorClose_OS_01', gain: 0.8 },
  { out: 'bin', pack: 'oculus', from: 'METLImpt_CanDrop_OS_01' },
  { out: 'bucket', pack: 'oculus', from: 'METLImpt_BucketDrop_OS_01' },
  { out: 'bed', pack: 'oculus', from: 'CLOTHMvmt_ClothingMovement_OS_03' },
  { out: 'sit', pack: 'oculus', from: 'CLOTHMvmt_ClothingMovement_OS_01' },
  { out: 'tap-on', pack: 'oculus', from: 'WATRPlmb_FaucetOn_OS_01' },
  { out: 'tap-off', pack: 'oculus', from: 'WATRPlmb_FaucetOff_OS_01' },
  { out: 'valve', pack: 'oculus', from: 'WATRPlmb_ValveTurn_OS_01' },
  { out: 'flush', pack: 'oculus', from: 'WATRPlmb_ToiletFlushEuropean_OS_01', seconds: 5 },

  // --- Footsteps, five a surface a gait. Oculus Audio Pack 01, CC BY 4.0.
  ...footstepJobs(),

  // --- The beds. Trimmed and cross-faded so each one loops without a seam.
  {
    out: 'tone-room',
    pack: 'oculus',
    from: 'AMBHome_RoomTone_LOOP_01',
    start: 4,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'tone-kitchen',
    pack: 'oculus',
    from: 'MACHMisc_MachineHum_LOOP_01',
    start: 2,
    seconds: 12,
    crossfade: 2,
    gain: 0.8,
  },
  {
    out: 'tone-bathroom',
    pack: 'oculus',
    from: 'WATRPlmb_FaucetWaterRun_LOOP_01',
    start: 6,
    seconds: 12,
    crossfade: 2,
    gain: 0.3,
  },
  {
    out: 'tone-balcony',
    pack: 'oculus',
    from: 'AMBUrbn_CityEuroDaytime_LOOP_01',
    start: 20,
    seconds: 14,
    crossfade: 2,
    gain: 0.7,
  },
  {
    out: 'tone-street',
    pack: 'oculus',
    from: 'AMBUrbn_CityEuroDaytime_LOOP_01',
    start: 40,
    seconds: 16,
    crossfade: 2,
  },
  {
    out: 'tone-market',
    pack: 'oculus',
    from: 'CRWDConv_Restaurant_LOOP_01',
    start: 10,
    seconds: 16,
    crossfade: 2,
  },
  {
    out: 'tone-rain',
    pack: 'oculus',
    from: 'RAIN_CityRain_LOOP_01',
    start: 8,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'tone-venue',
    pack: 'oculus',
    from: 'AMBInd_RoomToneMachineRoom_LOOP_01',
    start: 10,
    seconds: 12,
    crossfade: 2,
    gain: 0.7,
  },
  { out: 'tone-night', pack: 'foley', from: 'night', seconds: 10, crossfade: 1.5 },
  {
    out: 'fridge-hum',
    pack: 'oculus',
    from: 'MACHFan_Fan_LOOP_01',
    start: 2,
    seconds: 10,
    crossfade: 1.5,
    gain: 0.6,
  },
  { out: 'kettle', pack: 'oculus', from: 'WATRBubl_WaterBubbles_LOOP_01', start: 4, seconds: 8 },
  {
    out: 'water-run',
    pack: 'oculus',
    from: 'WATRPlmb_FaucetWaterRun_LOOP_01',
    start: 4,
    seconds: 10,
    crossfade: 1.5,
  },
  { out: 'tv', pack: 'foley', from: 'murmur', seconds: 10, crossfade: 1.5, gain: 0.8 },

  // --- Music. foley, CC0. Sixteen seconds, written to loop.
  { out: 'music-title', pack: 'foley', from: 'bright', music: true },
  { out: 'music-play', pack: 'foley', from: 'calm', music: true },

  /*
   * --- The living background: more beds, and the scattered life that goes
   * over them. The founder, 9 December: *"Game sound, different kind of
   * sound, on the background of the game background sound, different kind
   * of sound."* A bed alone loops audibly within a minute; what stops it
   * being a loop is a bird, a dog, a car, a crate, a creak — scattered on
   * timers over the top, at gains and pitches that are never the same
   * twice. These are those.
   */

  // Beds, by place and hour.
  { out: 'tone-crickets', pack: 'oculus', from: 'AMBForst_Night_LOOP_01', start: 6, seconds: 14, crossfade: 2 },
  {
    out: 'tone-birdsong',
    pack: 'oculus',
    from: 'WINDVege_LightWindTreesBirds_LOOP_01',
    start: 4,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'tone-rain-glass',
    pack: 'oculus',
    from: 'RAINInt_ForestCabinRain_LOOP_01',
    start: 6,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'tone-pipes',
    pack: 'oculus',
    from: 'MACHHvac_HVAC_LOOP_01',
    start: 4,
    seconds: 12,
    crossfade: 2,
    gain: 0.5,
  },
  {
    out: 'tone-next-door',
    pack: 'foley',
    from: 'murmur',
    seconds: 10,
    crossfade: 1.5,
    muffle: 700,
    gain: 1.6,
  },
  { out: 'tone-venue-music', pack: 'foley', from: 'bright', muffle: 500, gain: 1.8 },

  // The flat's own noises off.
  { out: 'clock-tick', pack: 'foley', from: 'tick' },
  { out: 'creak', pack: 'oculus', from: 'WOODFric_CreaksCreepy_OS_01', seconds: 2.5, gain: 0.7 },
  { out: 'pipe-knock', pack: 'oculus', from: 'MACHInd_Hydraulic_OS_01', seconds: 2, gain: 0.6 },
  { out: 'neighbour-laugh', pack: 'oculus', from: 'VOXLaff_Female01Laugh_OS_02', muffle: 800, gain: 1.4 },
  { out: 'neighbour-talk', pack: 'oculus', from: 'VOXLaff_Male01Laugh_OS_01', muffle: 700, gain: 1.4 },
  { out: 'kettle-click', pack: 'oculus', from: 'METLHndl_ElectricBoxOpen_OS_01', gain: 0.6 },

  // The street.
  { out: 'car-pass', pack: 'oculus', from: 'VEHCar_CarStartRunStop_OS_01', start: 1, seconds: 4, gain: 0.5 },
  { out: 'car-door', pack: 'oculus', from: 'VEHDoor_CarDoorClose_OS_01', gain: 0.45 },
  { out: 'tram-pass', pack: 'oculus', from: 'TRNElec_TrainPassby_OS_01', seconds: 6, gain: 0.45 },
  { out: 'bird-1', pack: 'oculus', from: 'AMBForst_ForestBirds_OS_01', seconds: 3, gain: 0.6 },
  { out: 'bird-2', pack: 'oculus', from: 'AMBForst_ForestBirds_OS_02', seconds: 3, gain: 0.6 },
  { out: 'bird-3', pack: 'oculus', from: 'AMBForst_ForestBirds_OS_03', seconds: 3, gain: 0.6 },
  { out: 'dog-1', pack: 'oculus', from: 'ANMLDog_DogBark_OS_01', gain: 0.4 },
  { out: 'dog-2', pack: 'oculus', from: 'ANMLDog_DogBark_OS_02', gain: 0.4 },
  { out: 'wind-gust', pack: 'foley', from: 'wind', start: 2, seconds: 4 },
  { out: 'leaves', pack: 'oculus', from: 'VEGELeaf_MovementThroughBushes_OS_02', gain: 0.5 },
  { out: 'works', pack: 'oculus', from: 'TOOLPowr_PowerTool_OS_03', seconds: 3, muffle: 1800, gain: 0.5 },

  // The market.
  { out: 'crate', pack: 'oculus', from: 'WOODImpt_LargeWoodDrop_OS_01', gain: 0.4 },
  { out: 'cart', pack: 'oculus', from: 'WOODFric_LargeWoodMetalDrag_OS_01', seconds: 3, gain: 0.4 },
  { out: 'clatter', pack: 'oculus', from: 'CERMImpt_CeramicSmallImpact_OS_01', gain: 0.45 },
  { out: 'bottle', pack: 'oculus', from: 'PLASImpt_PlasticBottleDrop_OS_01', gain: 0.45 },
  { out: 'stall-call-1', pack: 'oculus', from: 'VOXLaff_Male02Laugh_OS_02', gain: 0.5 },
  { out: 'stall-call-2', pack: 'oculus', from: 'VOXLaff_Female02Laugh_OS_01', gain: 0.5 },
  { out: 'keys', pack: 'oculus', from: 'OBJKey_KeyDrop_OS_01', gain: 0.45 },
];

/**
 * Three takes of each foot on each floor, so a walk across the room is never
 * the same sample twice in a row.
 *
 * The pack records shoes on wood, concrete and dirt; the flat has boards,
 * tile and rugs, and the street borrows the same three. Dirt is the rug: it
 * is the only soft, dull step in the pack.
 */
function footstepJobs(): readonly Job[] {
  const floors = [
    { out: 'step', source: 'Wood' },
    { out: 'step-tile', source: 'Concrete' },
    { out: 'step-rug', source: 'Dirt' },
  ] as const;
  const gaits = [
    { out: 'walk', source: 'Walk' },
    { out: 'run', source: 'Run' },
  ] as const;
  const jobs: Job[] = [];
  for (const floor of floors) {
    for (const gait of gaits) {
      for (let take = 1; take <= 3; take += 1) {
        jobs.push({
          out: `${floor.out}-${gait.out}-${take}`,
          pack: 'oculus',
          from: `FEETHmn_Shoe${floor.source}${gait.source}_OS_0${take}`,
          gain: 0.8,
        });
      }
    }
  }
  return jobs;
}

function ffmpeg(args: readonly string[]): void {
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

/** Cut one piece out of a source file, as a WAV in the scratch folder. */
function slice(input: string, start: number, seconds: number, out: string): void {
  ffmpeg(['-ss', String(start), '-t', String(seconds), '-i', input, '-ac', '1', out]);
}

/**
 * A seamless loop out of a long recording.
 *
 * Take the `seconds` we want, then mix its first `crossfade` seconds with
 * the `crossfade` seconds that follow the cut: the slice's end then runs
 * into its own beginning, because that is literally the audio that came
 * next. Done in two passes through three temporary files, because one
 * filter graph that reads three different places in one stream deadlocks —
 * `concat` waits for the slice that `atrim` will not release until the
 * reader has gone past it.
 */
function loopBody(job: Job, input: string, temp: string): string {
  const x = job.crossfade ?? 0;
  const body = job.seconds ?? 0;
  const start = job.start ?? 0;
  const head = join(temp, 'head.wav');
  const tail = join(temp, 'tail.wav');
  const rest = join(temp, 'rest.wav');
  const joined = join(temp, 'loop.wav');
  slice(input, start, x, head);
  slice(input, start + body, x, tail);
  slice(input, start + x, body - x, rest);
  ffmpeg([
    '-i',
    head,
    '-i',
    tail,
    '-i',
    rest,
    '-filter_complex',
    [
      `[0:a]afade=t=in:st=0:d=${x}[h]`,
      `[1:a]afade=t=out:st=0:d=${x}[t]`,
      `[h][t]amix=inputs=2:normalize=0[j]`,
      `[j][2:a]concat=n=2:v=0:a=1[out]`,
    ].join(';'),
    '-map',
    '[out]',
    joined,
  ]);
  return joined;
}

function encode(job: Job, temp: string): number {
  const pack = PACKS[job.pack];
  const input = join(pack.dir, `${job.from}${pack.extension}`);
  if (!existsSync(input)) throw new Error(`missing source: ${input}`);
  const output = join(OUT, `${job.out}.mp3`);
  const looped = job.crossfade !== undefined && job.seconds !== undefined;
  const source = looped ? loopBody(job, input, temp) : input;
  const gain = job.gain ?? 1;
  const shape =
    job.music === true
      ? ['-ac', '2', '-ar', '44100', '-b:a', '64k']
      : ['-ac', '1', '-ar', '32000', '-b:a', looped ? '40k' : '48k'];
  ffmpeg([
    // Trimming on the way in, where the loop pass has not already done it.
    ...(looped ? [] : trimArgs(job)),
    '-i',
    source,
    '-af',
    [
      // Through a wall, where the job asks for one.
      ...(job.muffle === undefined ? [] : [`lowpass=f=${job.muffle}`]),
      `volume=${gain}`,
      // Nothing may click at either end, whatever the source did.
      'afade=t=in:st=0:d=0.006',
      'areverse',
      'afade=t=in:st=0:d=0.006',
      'areverse',
    ].join(','),
    ...shape,
    '-codec:a',
    'libmp3lame',
    output,
  ]);
  return statSync(output).size;
}

/** `-ss` and `-t` for a job that is not a loop. */
function trimArgs(job: Job): readonly string[] {
  const args: string[] = [];
  if (job.start !== undefined) args.push('-ss', String(job.start));
  if (job.seconds !== undefined) args.push('-t', String(job.seconds));
  return args;
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  const temp = join(HERE, '.slices');
  rmSync(temp, { recursive: true, force: true });
  mkdirSync(temp, { recursive: true });
  let total = 0;
  const rows: string[] = [];
  for (const job of JOBS) {
    const bytes = encode(job, temp);
    total += bytes;
    const pack = PACKS[job.pack];
    rows.push(
      [
        `apps/client/public/assets/audio/${job.out}.mp3`,
        `${pack.source} (${job.from}${pack.extension})`,
        pack.licence,
        pack.author,
        `ffmpeg libmp3lame via tools/audio/import-sounds.ts`,
        new Date().toISOString().slice(0, 10),
        `${bytes} bytes`,
      ]
        // A field with a comma in it — "Oculus VR, LLC" — has to be quoted,
        // or it reads as two columns and the licence lands under the author.
        .map((field) => (field.includes(',') ? `"${field}"` : field))
        .join(','),
    );
  }
  rmSync(temp, { recursive: true, force: true });
  // Printed rather than written: `ASSETS.csv` is edited by hand, and a
  // generated row that quietly replaced a human one would lose provenance.
  process.stdout.write(`${rows.join('\n')}\n`);
  process.stdout.write(`\n${JOBS.length} files, ${(total / 1024).toFixed(0)} KB\n`);
}

main();
