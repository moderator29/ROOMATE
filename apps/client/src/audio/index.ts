/**
 * The sound layer.
 *
 * One entry point, so a component asks for a sound by name and never knows
 * which file, which bus or which library plays it.
 */

export {
  audioIsUnlocked,
  getAudioSettings,
  loopSound,
  onAudioSettingsChange,
  playSound,
  setAudioSettings,
  setSoundGain,
  startMusic,
  stopSound,
  toggleMute,
  unlockAudio,
  type AudioSettings,
  type PlayOptions,
} from './bus.ts';
export { SOUNDS, type SoundDef, type SoundId } from './sounds.ts';
export { surfaceAt, type Surface } from './surface.ts';
export { bathroomWet, TONES, toneWeights, type ToneId } from './roomTone.ts';
export { gradeSound, playDayGrade, type GradeSound } from './dayGrade.ts';

/*
 * `useGameSounds` is deliberately not re-exported here: it reaches into the
 * network layer, and the interface kit imports this barrel. Screens import
 * it from its own file.
 */
