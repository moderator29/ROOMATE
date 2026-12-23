/**
 * Who is speaking, as a face.
 *
 * The playable cast and the Landlord are shown by `RaccoonMark`; a keeper by
 * `KeeperFace`, as the raccoon who stands at that counter; the Landlord's note
 * is a folded sheet, because a note has no face and a raccoon drawn for it
 * would be a lie about who is talking.
 */

import { StickyNote } from '../../ui/icons/index.ts';
import { KEEPERS, type CharacterId, type Speaker } from '@roomate/content';
import { RaccoonMark } from '../../ui/index.ts';
import { KeeperFace } from '../../world/venue/KeeperFace.tsx';
import styles from './missions.module.css';

export interface StoryFaceProps {
  readonly speaker: Speaker;
  /** The player's own raccoon, for the lines marked `you`. */
  readonly player: CharacterId;
  readonly size: number;
}

export function StoryFace({ speaker, player, size }: StoryFaceProps): React.JSX.Element {
  if (speaker === 'note') {
    return (
      <span className={styles.noteFace} style={{ width: size, height: size }}>
        <StickyNote size={Math.round(size * 0.55)} strokeWidth={2.4} aria-hidden="true" />
      </span>
    );
  }
  if (speaker === 'keeper-pell' || speaker === 'keeper-mirek') {
    const keeper = speaker === 'keeper-pell' ? KEEPERS.pell : KEEPERS.mirek;
    return (
      <span style={{ width: size, height: size }}>
        <KeeperFace keeper={keeper} />
      </span>
    );
  }
  return <RaccoonMark characterId={speaker === 'you' ? player : speaker} size={size} />;
}
