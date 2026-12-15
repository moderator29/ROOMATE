import type { CharacterClip } from '../clips/authored.js';

/**
 * Clips that may keep playing while the raccoon walks: you can carry a box
 * across a room. Every other clip gives way to the walk (`Motion.clip`).
 */
export const MOVING_CLIPS: readonly CharacterClip[] = ['carry'];
