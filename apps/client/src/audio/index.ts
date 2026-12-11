/**
 * The sound layer.
 *
 * One entry point, so a component asks for a sound by name and never knows
 * which file, which bus or which library plays it.
 */

export {
  audioIsUnlocked,
  audioProbe,
  getAudioSettings,
  fadeSoundGain,
  loopSound,
  musicPlaying,
  onAudioSettingsChange,
  playMusic,
  playSound,
  setAudioSettings,
  setSoundGain,
  stopMusic,
  stopSound,
  toggleMute,
  unlockAudio,
  type AudioProbe,
  type AudioSettings,
  type PlayOptions,
} from './bus.ts';
export { SOUND_IDS, SOUNDS, type SoundDef, type SoundId } from './sounds.ts';
export { surfaceAt, type Surface } from './surface.ts';
export { bathroomWet, TONES, toneWeights, type ToneId } from './roomTone.ts';
export { gradeSound, playDayGrade, type GradeSound } from './dayGrade.ts';
export { soundForVerb, VERB_SOUND } from './verbVoice.ts';
export { momentVoice, playMoment, type WorldMoment } from './momentVoice.ts';
export {
  bedsFor,
  inWindow,
  openingWait,
  scattersFor,
  sceneOf,
  shapeScatter,
  type ScatterShape,
} from './ambientLife.ts';

/*
 * `useGameSounds` is deliberately not re-exported here: it reaches into the
 * network layer, and the interface kit imports this barrel. Screens import
 * it from its own file.
 */
