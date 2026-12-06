/**
 * The sound layer.
 *
 * One entry point, so a component asks for a sound by name and never knows
 * which file, which bus or which library plays it.
 */

export {
  audioIsUnlocked,
  getAudioSettings,
  onAudioSettingsChange,
  playSound,
  setAudioSettings,
  startMusic,
  stopSound,
  toggleMute,
  unlockAudio,
  type AudioSettings,
} from './bus.ts';
export { SOUNDS, type SoundDef, type SoundId } from './sounds.ts';

/*
 * `useGameSounds` is deliberately not re-exported here: it reaches into the
 * network layer, and the interface kit imports this barrel. Screens import
 * it from its own file.
 */
