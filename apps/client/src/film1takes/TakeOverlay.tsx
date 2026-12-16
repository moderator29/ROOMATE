/**
 * What the film draws over a slot take, drawn on the take's own page so the
 * take renders finished: the lower-left place card and the captions of its
 * voiced lines, in the film's own styles (`film1/overlay`), and a soft fade
 * in from black and out to it at the take's two ends, so a place cuts in
 * the way the film's other places do.
 */

import { MEET_FPS, MEET_SLOT_WORDS, MEET_TAKES, type MeetSlotTake } from '@roomate/content';
import { smooth, useFilmFrame, window01 } from '../film1/clock.ts';
import { accentOf, captionName, inkOn } from '../film1/overlay/Overlays.tsx';
import styles from '../film1/overlay/overlays.module.css';

/** How long the place card stays up, seconds, as the film's own titles do. */
const TITLE_SECONDS = 3.2;
/** The fades at a take's ends, seconds. */
const EDGE = 0.3;

export function TakeOverlay({ take }: { readonly take: MeetSlotTake }): React.JSX.Element {
  const t = useFilmFrame() / MEET_FPS;
  const end = take.scene.seconds;
  const title = take.title;
  /* A doorstep chat is bubbles over their heads: no captions under it. */
  const line =
    take.bubbles === true
      ? undefined
      : take.voices.find((v) => {
          const words = MEET_SLOT_WORDS[v.id];
          return words !== undefined && t >= v.at && t < v.at + (MEET_TAKES[v.id] ?? 2.4) + 0.25;
        });
  const black = Math.max(1 - smooth(t, 0, EDGE), smooth(t, end - EDGE, end));
  return (
    <div className={styles['layer']}>
      {title !== undefined && t >= title.at && t < title.at + TITLE_SECONDS ? (
        <div
          className={styles['title']}
          style={{
            opacity: window01(t, title.at, title.at + TITLE_SECONDS, 0.45),
            transform: `translateY(${String((1 - window01(t, title.at, title.at + TITLE_SECONDS, 0.45)) * 10)}px)`,
          }}
        >
          <span
            className={styles['titleRule']}
            style={{ transform: `scaleX(${String(smooth(t, title.at + 0.1, title.at + 0.6))})` }}
          />
          <p className={styles['titlePlace']}>{title.place}</p>
          <p className={styles['titleDetail']}>{title.detail}</p>
        </div>
      ) : null}
      {line === undefined ? null : (
        <Caption
          who={line.who}
          words={MEET_SLOT_WORDS[line.id] ?? ''}
          k={window01(t, line.at, line.at + (MEET_TAKES[line.id] ?? 2.4) + 0.25, 0.12)}
        />
      )}
      {black > 0.001 ? <div className={styles['black']} style={{ opacity: black }} /> : null}
    </div>
  );
}

function Caption({
  who,
  words,
  k,
}: {
  readonly who: string;
  readonly words: string;
  readonly k: number;
}): React.JSX.Element {
  const colour = accentOf(who);
  return (
    <div
      className={styles['caption']}
      style={{ opacity: k, transform: `translate(-50%, ${String((1 - k) * 8)}px)` }}
    >
      <span className={styles['captionName']} style={{ background: colour, color: inkOn(colour) }}>
        {captionName(who)}
      </span>
      <span className={styles['captionText']}>{words}</span>
    </div>
  );
}
