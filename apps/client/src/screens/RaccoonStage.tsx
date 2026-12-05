/**
 * The shell's raccoon stage.
 *
 * The 3D itself moved to `scene/studio`, where the lighting, the backdrop
 * and the character materials live: a canvas is scene work, not shell
 * layout, and keeping it here meant two owners editing one file. This is
 * the seam the screens still import, so nothing above it had to change.
 */

export {
  RaccoonStage,
  type RaccoonStageProps,
  type StageClip,
  type StageStats,
  type StageTurn,
} from '../scene/studio/RaccoonStage.tsx';
