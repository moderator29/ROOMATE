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
  voiceLevel,
} from './bus.ts';
export { SOUND_IDS, SOUNDS, type SoundDef, type SoundId } from './sounds.ts';
export { surfaceAt, type Surface } from './surface.ts';
export { bathroomWet, TONES, toneWeights, type ToneId } from './roomTone.ts';
export { gradeSound, playDayGrade, type GradeSound } from './dayGrade.ts';
export { soundForVerb, VERB_SOUND } from './verbVoice.ts';
export { momentVoice, playMoment, type WorldMoment } from './momentVoice.ts';
export { inWindow, sceneOf } from './ambientLife.ts';
export { playEvent } from './events.ts';
export {
  announce,
  playAt,
  registerClubRig,
  registerEmitter,
  registerPortal,
  setSoundInput,
  setSubZone,
  setWeatherAudio,
  soundProbe,
  type ClubRigPlace,
  type EmitterHandle,
  type EmitterOptions,
  type PortalHandle,
  type PortalOptions,
  type SoundProbe,
} from './engine/engine.ts';
export { useSoundEmitter, useSoundZone, type SoundEmitterOptions } from './engine/hooks.ts';
export type { Vec3, WeatherAudio } from './engine/rules.ts';

/*
 * `useGameSounds` is deliberately not re-exported here: it reaches into the
 * network layer, and the interface kit imports this barrel. Screens import
 * it from its own file.
 */
