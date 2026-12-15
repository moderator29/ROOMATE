/**
 * The game's own interface over a film reel: the HUD, the stick, the phone,
 * with the player's thumbs on the glass.
 *
 * The HUD asks a `GameApi` for what its buttons do; in a film nothing is
 * running behind it, so every intent is heard and dropped, and what the
 * player sees happen is the reel's direction. The phone and the counter are
 * the real ones and do their own work.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ContactKey } from '@roomate/sim';
import type { ReelScript } from '@roomate/content';
import { Hud } from '../../hud/Hud.tsx';
import { Joystick } from '../../input/Joystick.tsx';
import { NetProvider } from '../../net/NetProvider.tsx';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { useProfile } from '../../state/profile.ts';
import type { GameApi } from '../../game/types.ts';
import { castAsRoommates, interfaceAt } from './filmClock.ts';
import { forgivePointerCapture, thumbsFor, type ThumbMark, type Tilt } from './thumbs.ts';
import styles from './film.module.css';

/** Every intent heard and dropped: the reel is the director, not a game. */
const STILL_GAME = new Proxy({} as GameApi, {
  get: () => () => null,
});

/** Seconds the interface takes to step out of a close-up, and back. */
const FADE = 0.3;

function shownAt(script: ReelScript, time: number): number {
  let shown = 1;
  for (const close of script.closeUps) {
    const into = Math.min(1, Math.max(0, (time - close.from) / FADE));
    const out = Math.min(1, Math.max(0, (close.to - time) / FADE));
    shown = Math.min(shown, 1 - Math.min(into, out));
  }
  return shown;
}

function castKey(id: string): ContactKey {
  return `cast:${id}`;
}

/** The group chat as the reel finds it: empty, the flat in it, nobody typing yet. */
function useChat(script: ReelScript): string | null {
  const [thread, setThread] = useState<string | null>(null);
  useEffect(() => {
    const book = usePhoneBook.getState();
    book.reset();
    usePhone.getState().reset();
    castAsRoommates(script);
    if (script.chat === undefined) return;
    const made = book.createGroup(script.chat.name, script.chat.members.map(castKey));
    if (made.ok) setThread(made.id);
  }, [script]);
  return thread;
}

export interface FilmInterfaceProps {
  readonly script: ReelScript;
  readonly seconds: number;
  readonly time: () => number;
  /** Which way the stick is pushed this moment, or null to leave it be. */
  readonly tilt: () => Tilt | null;
  /** Drawn with the interface, under the thumbs: a counter, a drive cluster. */
  readonly children?: React.ReactNode;
  /** The flat's HUD; out of doors the street has its own. */
  readonly hud?: boolean;
}

export function FilmInterface({
  script,
  seconds,
  time,
  tilt,
  children,
  hud = true,
}: FilmInterfaceProps): React.JSX.Element {
  const thread = useChat(script);
  const thumbs = useMemo(() => thumbsFor(script), [script]);
  const layer = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<readonly ThumbMark[]>([]);

  useEffect(() => {
    useProfile.setState({ coinsMinor: script.purseMinor });
  }, [script]);
  useEffect(() => forgivePointerCapture(), []);

  useEffect(() => {
    let frame = 0;
    const posted = new Set<number>();
    const loop = (): void => {
      const now = time();
      interfaceAt(script, seconds, now)();
      if (layer.current !== null) layer.current.style.opacity = String(shownAt(script, now));
      const chat = script.chat;
      if (thread !== null && chat !== undefined) {
        const book = usePhoneBook.getState();
        chat.posts.forEach((post, index) => {
          const typingFrom = post.t - chat.typingLead;
          if (now >= typingFrom && now < post.t && book.typing[castKey(post.from)] === undefined) {
            book.castTyping(castKey(post.from), Number.MAX_SAFE_INTEGER);
          }
          if (now >= post.t && !posted.has(index)) {
            posted.add(index);
            book.castReply(thread, castKey(post.from), `film-${String(index)}`, post.text);
          }
        });
      }
      setMarks(thumbs.step(now, tilt()));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [script, seconds, time, tilt, thread, thumbs]);

  return (
    <NetProvider name="Film" characterId="nightowl" code={null} off>
      <div ref={layer} className={styles.interface}>
        <Joystick onChange={() => undefined} />
        {hud ? <Hud game={STILL_GAME} /> : null}
        {children}
      </div>
      <div className={styles.thumbs} aria-hidden>
        {marks.map((mark, i) => (
          <span
            key={i}
            className={mark.down ? styles.thumbDown : styles.thumbHover}
            style={{
              left: mark.x,
              top: mark.y,
              ['--ring' as string]: String(mark.ring),
            }}
          />
        ))}
      </div>
    </NetProvider>
  );
}
