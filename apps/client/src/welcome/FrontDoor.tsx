/**
 * The front door (WELCOME-V2.md): the first screen a player meets, built as
 * a studio game's title in interface v2 (VISUAL-REBOOT §2.6).
 *
 * The live seafront and the city stand behind every beat (`TitleScene`).
 * Over them, in order: the first-run intro (two captions and the motto, once a device),
 * the wordmark's reveal, "Tap anywhere to start" (the tap that unlocks
 * audio), then the menu. The wordmark is one element throughout: it
 * resolves in the middle and travels to the top left, it never jumps.
 *
 * The menu keeps to the edges: the gold key and two quiet ones on the left,
 * Friends, Leaderboard and Settings in the top right, the household at a
 * glance in the bottom right. The middle is the scene.
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CHARACTER_ID,
  FRONT_DOOR,
  MOTTO_TIMING,
  frontLine,
  type CharacterId,
  type WelcomeCopyId,
} from '@roomate/content';
import {
  ArrowRight,
  Map as MapIcon,
  Palette,
  Settings,
  Trophy,
  Users,
  WifiOff,
} from '../ui/icons/index.ts';
import { NightCity, Wordmark, cx, tap, vars } from '../ui/index.ts';
import { readFlatSave } from '../state/flatSave.ts';
import { useDailyStreak } from '../state/dailyStreak.ts';
import { useProfile } from '../state/profile.ts';
import { useStartRoute } from '../state/welcome.ts';
import { Threshold } from '../threshold/Threshold.tsx';
import { MottoIntro } from '../motto/MottoIntro.tsx';
import { MottoLine } from '../motto/MottoLine.tsx';
import { DaysCard } from './DaysCard.tsx';
import { frontGlance } from './glance.ts';
import { startFrontDoor, useFrontDoor } from './frontDoorState.ts';
import { loadChunk } from '../platform/loadChunk.ts';
import type { TitleSceneProps } from './TitleScene.tsx';
import styles from './frontDoor.module.css';
import { useLeaving } from '../ui/leaving.ts';

/**
 * The live seafront brings three.js with it, so the still stands until it is
 * here. If its code never comes the still simply stays: the menu over it
 * works without it.
 */
const TitleScene = lazy(async () => {
  try {
    const module = await loadChunk(() => import('./TitleScene.tsx'));
    return { default: module.TitleScene };
  } catch {
    return { default: ({ fallback }: TitleSceneProps) => <>{fallback}</> };
  }
});

export interface FrontDoorProps {
  readonly onPlay: () => void;
  readonly onCreate: () => void;
  readonly onMap: () => void;
  readonly onFriends: () => void;
  readonly onLeaderboard: () => void;
  readonly onSettings: () => void;
}

const INTRO: readonly WelcomeCopyId[] = ['front.intro.1', 'front.intro.2'];

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = (): void => {
      setOnline(navigator.onLine);
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/** The intro's beats: two captions, then the motto with its twist. */
const BEATS: readonly (WelcomeCopyId | 'motto')[] = [...INTRO, 'motto'];

/** Steps through the intro's captions, then hands on to the reveal. */
function Intro(): React.JSX.Element {
  const endIntro = useFrontDoor((s) => s.endIntro);
  const characterId = useProfile((s) => s.characterId);
  const [index, setIndex] = useState(0);
  const beat = BEATS[index] ?? 'motto';
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (index + 1 < BEATS.length) setIndex(index + 1);
        else endIntro();
      },
      beat === 'motto' ? MOTTO_TIMING.introMottoMs : FRONT_DOOR.introBeatMs,
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [index, beat, endIntro]);
  return (
    <div className={styles.intro} data-testid="front-intro">
      {beat === 'motto' ? (
        <MottoIntro characterId={characterId} />
      ) : (
        <p key={beat} className={styles.caption} aria-live="polite">
          {frontLine(beat)}
        </p>
      )}
      <button
        type="button"
        className={styles.skip}
        onClick={() => {
          tap();
          endIntro();
        }}
        data-testid="front-skip"
      >
        {frontLine('front.skip')}
      </button>
    </div>
  );
}

/** The whole screen is the start key until it is pressed. */
function Press(): React.JSX.Element {
  const pressed = useFrontDoor((s) => s.pressed);
  const leaving = useLeaving();
  useEffect(() => {
    if (leaving) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      pressed();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [pressed, leaving]);
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return (
    <button
      type="button"
      className={styles.press}
      aria-label={frontLine('front.press.aria')}
      onClick={pressed}
      data-testid="front-press"
    >
      <span className={styles.pressLine}>
        {frontLine(coarse ? 'front.press' : 'front.press.keys')}
      </span>
    </button>
  );
}

interface MenuProps extends FrontDoorProps {
  readonly online: boolean;
  readonly onLeave: () => void;
}

function Menu({
  onCreate,
  onMap,
  onFriends,
  onLeaderboard,
  onSettings,
  online,
  onLeave,
}: MenuProps): React.JSX.Element {
  const name = useProfile((s) => s.name);
  const created = useProfile((s) => s.created);
  const streak = useDailyStreak((s) => s.streak);
  const glance = useMemo(
    () => frontGlance({ name, created, save: readFlatSave(), streak }),
    [name, created, streak],
  );

  return (
    <>
      <nav
        className={styles.menu}
        aria-label={frontLine('front.menu.aria')}
        data-testid="front-menu"
      >
        <button
          type="button"
          className={styles.gold}
          style={vars({ '--i': '0' })}
          onClick={onLeave}
          data-testid="play-button"
        >
          <span className={styles.goldText}>
            <span className={styles.goldLabel}>
              {frontLine(glance.primary === 'continue' ? 'front.continue' : 'front.start')}
            </span>
            <span className={styles.goldLine} data-testid="front-line">
              {glance.line}
            </span>
          </span>
          <ArrowRight size={22} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.row}
          style={vars({ '--i': '1' })}
          onClick={onCreate}
          data-testid="create-button"
        >
          <Palette size={18} aria-hidden />
          {frontLine(created ? 'front.look' : 'front.create')}
        </button>
        <button
          type="button"
          className={styles.row}
          style={vars({ '--i': '2' })}
          onClick={onMap}
          data-testid="front-map"
        >
          <MapIcon size={18} aria-hidden />
          {frontLine('front.map')}
        </button>
      </nav>

      <div className={styles.corner}>
        {online ? null : (
          <span className={styles.offline} role="status" data-testid="front-offline">
            <WifiOff size={16} aria-hidden />
            {frontLine('front.offline')}
          </span>
        )}
        <button
          type="button"
          className={styles.key}
          aria-label={frontLine('front.friends')}
          title={frontLine('front.friends')}
          disabled={!online}
          onClick={onFriends}
          data-testid="front-friends"
        >
          <Users size={18} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.key}
          aria-label={frontLine('front.ranks')}
          title={frontLine('front.ranks')}
          disabled={!online}
          onClick={onLeaderboard}
          data-testid="front-ranks"
        >
          <Trophy size={18} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.key}
          aria-label={frontLine('front.settings')}
          title={frontLine('front.settings')}
          onClick={onSettings}
          data-testid="front-settings"
        >
          <Settings size={18} aria-hidden />
        </button>
      </div>

      <div className={styles.glance} data-testid="front-glance">
        <section
          className={cx(styles.card, glance.rentWarning && styles.cardWarm)}
          aria-label={frontLine('front.flat.heading')}
        >
          <h2 className={styles.cardHead}>{frontLine('front.flat.heading')}</h2>
          {glance.flat.map((line) => (
            <p key={line} className={styles.cardLine}>
              {line}
            </p>
          ))}
        </section>
        <DaysCard lines={glance.nights} />
      </div>
    </>
  );
}

/**
 * Over the dimmed scene while the flat is on its way. Loading is the calm
 * half of the motto: it heads the card, and calm lines turn under it.
 */
function Loading({ onPlay }: { readonly onPlay: () => void }): React.JSX.Element {
  const name = useProfile((s) => s.name);
  const created = useProfile((s) => s.created);
  const streak = useDailyStreak((s) => s.streak);
  const line = useMemo(
    () => frontGlance({ name, created, save: readFlatSave(), streak }).line,
    [name, created, streak],
  );
  useEffect(() => {
    const go = window.setTimeout(onPlay, FRONT_DOOR.loadingFloorMs);
    return () => {
      window.clearTimeout(go);
    };
  }, [onPlay]);
  return (
    <div
      className={styles.loading}
      role="status"
      aria-label={frontLine('front.loading.aria')}
      data-testid="front-loading"
    >
      <Threshold door="home" named>
        {line}
      </Threshold>
    </div>
  );
}

export function FrontDoor(props: FrontDoorProps): React.JSX.Element {
  const beat = useFrontDoor((s) => s.beat);
  const revealed = useFrontDoor((s) => s.revealed);
  const leave = useFrontDoor((s) => s.leave);
  const characterId = useProfile((s) => s.characterId);
  const created = useProfile((s) => s.created);
  /* One question first, for somebody new: that is a page, not a wait. */
  const asked = useStartRoute() === 'choose';
  const online = useOnline();
  /* The intro ended on the motto: it is not said again under the mark a moment later. */
  const heard = useRef(false);
  if (beat === 'intro') heard.current = true;
  const [sceneFailed, setSceneFailed] = useState(false);

  useEffect(() => {
    startFrontDoor();
  }, []);

  useEffect(() => {
    if (beat !== 'reveal') return;
    const timer = window.setTimeout(revealed, FRONT_DOOR.revealMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [beat, revealed]);

  const player: CharacterId = created ? characterId : DEFAULT_CHARACTER_ID;
  const still = (
    <>
      <NightCity />
      <SceneFailed onShown={setSceneFailed} />
    </>
  );

  return (
    <div className={styles.door} data-beat={beat} data-testid="title-screen">
      <div className={styles.world} aria-hidden>
        <Suspense fallback={<NightCity />}>
          <TitleScene player={player} fallback={still} />
        </Suspense>
      </div>
      <span className={styles.shade} aria-hidden />

      <div className={styles.mark} data-testid="front-mark">
        <Wordmark width={300} idle={false} />
        {/* The motto arrives once the mark has resolved, and stays mounted
            after so it can fade with the mark instead of popping out. */}
        {beat === 'intro' || beat === 'reveal' || heard.current ? null : (
          <div className={styles.slogan}>
            <MottoLine />
          </div>
        )}
      </div>

      {beat === 'intro' ? <Intro /> : null}
      {beat === 'press' ? <Press /> : null}
      {beat === 'menu' ? (
        <Menu {...props} online={online} onLeave={asked ? props.onPlay : leave} />
      ) : null}
      {beat === 'leaving' ? <Loading onPlay={props.onPlay} /> : null}
      {sceneFailed && beat === 'menu' ? (
        <p className={styles.sceneNote} role="status">
          {frontLine('front.scene.failed')}
        </p>
      ) : null}
    </div>
  );
}

/** Says, once, that the still is standing in for the scene. */
function SceneFailed({ onShown }: { readonly onShown: (failed: boolean) => void }): null {
  useEffect(() => {
    onShown(true);
  }, [onShown]);
  return null;
}
