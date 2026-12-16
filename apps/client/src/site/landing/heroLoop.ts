/**
 * The hero's film loop (docs/LANDING-BRIEF.md, Next 6): a short, silent,
 * seamless clip cut from Film 4 that can stand behind the headline in place
 * of the live street. Null until the clip is delivered and approved; then
 * fill in its files here and nothing else changes.
 *
 * Kept under `/media/` (not `/assets/`) so a re-cut is never stuck behind an
 * immutable cache. Each file is meant to be under 2.5 MB.
 */

export interface HeroLoopClip {
  /** Landscape cut, VP9 or AV1 in WebM. */
  readonly webm: string;
  /** Landscape cut, H.264 in MP4, for browsers without WebM. */
  readonly mp4: string;
  /** Portrait cut for a phone held upright, MP4. */
  readonly tall: string;
}

export const HERO_LOOP: HeroLoopClip | null = null;
