/**
 * The phone: the one way out of the room.
 *
 * Its home screen is the five places and nothing else, with Nosy and the
 * gear in the header (`docs/team/places-sheet-contract.md`). What lives on
 * the phone itself is Messages and Notices, inside Mates, and Nosy; every
 * other tile hands over to a place's own screen.
 *
 * Held upright it is a bottom sheet under the status row; on a wider window,
 * a side one. Every row in it clears 44px.
 */

import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Ear,
  PiggyBank,
  Settings,
  UserPlus,
  X,
} from '../../ui/icons/index.ts';
import { formatCoins, t, type CharacterId } from '@roomate/content';
import { cx } from '../../ui/cx.ts';
import { IconButton, Tabs, useGround } from '../../kit/index.ts';
import { SheetHandle, feedback, tap } from '../../ui/index.ts';
import { useHearRoommates } from './lastSaid.ts';
import { motionMs } from '../../ui/motion.ts';
import { useDismissable } from '../../ui/useDismissable.ts';
import { usePresence } from '../../ui/usePresence.ts';
import { useGameStore } from '../../game/store.ts';
import { useMinute } from '../../game/steady.ts';
import { useRouter, type Route } from '../../state/router.ts';
import { usePlayNet } from '../../net/play/playStore.ts';
import { usePhone, unreadCount, type PhoneApp } from '../../state/phone.ts';
import { useNotices } from '../../state/notices.ts';
import { Notices } from './Notices.tsx';
import { roomGroupId, usePhoneBook } from '../../state/phoneBook.ts';
import { findThread, formatClock, hasEnded, unreadTotal } from '@roomate/sim';
import { useActivityTheme } from '../../theme/contextTheme.ts';
import { useFlatThread } from './useFlatThread.ts';
import { Messages } from './Messages.tsx';
import { Nosy } from './Nosy.tsx';
import { useContacts } from './useContacts.ts';
import { useCastReplies } from './useCastReplies.ts';
import { useArrivalNotice } from './useArrivalNotice.ts';
import { useKeyboardInset } from './useKeyboardInset.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import msg from './messages.module.css';
import { MatesHome } from './MatesHome.tsx';
import { PLACES, usePlacesBadge } from './placesHome.ts';
import { usePhoneBack } from './usePhoneBack.ts';
import styles from './phone.module.css';

/** Where Back goes from each of the phone's own screens. */
const ABOVE: Readonly<Record<PhoneApp, PhoneApp>> = {
  home: 'home',
  mates: 'home',
  nosy: 'home',
  messages: 'home',
  notices: 'home',
};

/** The three sections of Mates. Inside a conversation there are none to change. */
const MATES_TABS = ['mates', 'messages', 'notices'] as const;
type MatesTab = (typeof MATES_TABS)[number];

/** Arrow keys walk the row of places. */
const STEP: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** "Messages 3": the count in the word, so the ear gets it too. */
function counted(word: string, count: number): string {
  return count > 0 ? `${word} ${String(count)}` : word;
}

function walkTiles(event: React.KeyboardEvent<HTMLDivElement>): void {
  const step = STEP[event.key];
  if (step === undefined) return;
  const tiles = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
  const at = tiles.findIndex((tile) => tile === document.activeElement);
  event.preventDefault();
  tiles[(at + step + tiles.length) % tiles.length]?.focus({ preventScroll: true });
}

export interface PhoneProps {
  /** Walks him over to a roommate. Only the flat has one to walk to. */
  readonly onWalkTo?: (id: CharacterId) => void;
}

export function Phone({ onWalkTo }: PhoneProps): React.JSX.Element | null {
  const open = usePhone((s) => s.open);
  const app = usePhone((s) => s.app);
  const seen = usePhone((s) => s.read);
  const goTo = usePhone((s) => s.goTo);
  const hide = usePhone((s) => s.hide);
  const markRead = usePhone((s) => s.markRead);
  const chat = usePhone((s) => s.chat);
  const openChat = usePhone((s) => s.openChat);
  const book = usePhoneBook((s) => s.book);
  const setMuted = usePhoneBook((s) => s.setMuted);
  const contacts = useContacts();
  const go = useRouter((s) => s.go);
  const clock = useMinute();
  const balance = useGameStore((s) => s.household.balance);
  const thread = useFlatThread();
  const ground = useGround('clock', open);
  useHearRoommates();
  /* The phone's own OS look, while it is out. */
  useActivityTheme('phone', open);
  const panel = useDismissable(open, hide);
  /* Asked of the page only as it opens or closes: every message drew it again, and asked again. */
  const exitMs = useMemo(() => motionMs('--motion-exit'), [open]);
  const { mounted, state } = usePresence(open, exitMs);
  const inset = useKeyboardInset(open);
  useCastReplies();
  useArrivalNotice();
  /* Above the early return below: a hook after it ran only once the phone
     opened, and React threw on the first press of the phone key. */
  const unseenNotices = useNotices((s) => s.unseen);

  const badge = usePlacesBadge();
  usePhoneBack(open);
  /* Styling anywhere in the game reads this, with no React (the HUD steps out). */
  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset['places'] = 'open';
    return () => {
      delete document.documentElement.dataset['places'];
    };
  }, [open]);
  /* After `useDismissable` has taken the focus: the first place is the start. */
  const firstTile = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (open && mounted && app === 'home') firstTile.current?.focus({ preventScroll: true });
  }, [open, mounted, app]);

  /* Opening the flat's news is reading it. Done here rather than in the list so
     the mark happens once per visit, not once per render of a bubble. */
  useEffect(() => {
    if (!open || app !== 'messages' || chat.kind !== 'flat') return;
    markRead(thread.map((message) => message.id));
  }, [open, app, chat.kind, thread, markRead]);

  if (!mounted) return null;
  const leaving = state === 'leaving';
  const flatUnread = unreadCount(
    thread.map((message) => message.id),
    seen,
  );
  const unread = flatUnread + unreadTotal(book);
  const tab = MATES_TABS.find((one) => one === app && chat.kind === 'list');
  const inChat = app === 'messages' && chat.kind !== 'list';
  const openThread =
    app === 'messages' && chat.kind === 'thread' ? findThread(book, chat.id) : undefined;
  const openContact =
    openThread?.kind === 'direct'
      ? (contacts.find((contact) => contact.key === openThread.members[0]) ?? null)
      : null;

  const leave = (route: Route): void => {
    tap();
    hide();
    go(route);
  };

  const title =
    app === 'home'
      ? t('phone.home')
      : app === 'messages' && chat.kind === 'flat'
        ? t('phone.thread.flat')
        : app === 'messages' && chat.kind === 'new'
          ? t('phone.contacts.title')
          : app === 'messages' && chat.kind === 'invite'
            ? t('phone.invite.title')
            : app === 'messages' && chat.kind === 'group'
              ? t('phone.msgs.group')
              : app === 'nosy'
                ? t('phone.app.nosy')
                : t('phone.place.mates');

  return createPortal(
    <>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={hide}
        aria-hidden="true"
      />
      <div
        className={cx(styles.phone, app === 'home' && styles.home, leaving && styles.leaving)}
        {...ground}
        role="dialog"
        aria-modal="true"
        aria-label={t('phone.open')}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        style={inset > 0 ? { bottom: `${String(inset)}px` } : undefined}
        data-testid="phone"
      >
        <SheetHandle onClose={hide} />
        <div className={styles.status}>
          <span className={styles.clock}>{formatClock(clock)}</span>
          {/* The flat's Jar, never the player's own coins (those are the
              HUD's crown coin): the piggy bank and the word, every time. */}
          <span className={styles.statusCoins} data-testid="phone-status-jar">
            <PiggyBank size={14} strokeWidth={2} aria-hidden />
            {t('phone.status.jar', { amount: formatCoins(balance) })}
          </span>
        </div>

        <header className={styles.bar}>
          {app === 'home' ? (
            <span className={styles.heading}>{title}</span>
          ) : (
            <button
              type="button"
              className={styles.back}
              onClick={() => {
                feedback('close');
                if (inChat) openChat({ kind: 'list' });
                else goTo(ABOVE[app]);
              }}
              aria-label={t('phone.back')}
              data-testid="phone-back"
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden />
              {openThread === undefined ? (
                <span className={styles.heading}>{title}</span>
              ) : (
                <span className={msg.who} data-testid="phone-chat-who">
                  <ContactAvatar contact={openContact} group={openThread.kind === 'group'} />
                  <span className={msg.whoText}>
                    <span className={msg.name}>{openContact?.name ?? openThread.name}</span>
                    <span className={msg.line} data-testid="phone-chat-presence">
                      {openContact === null
                        ? hasEnded(openThread)
                          ? t('phone.group.left')
                          : openThread.members.length === 0
                            ? t('phone.group.waiting')
                            : t('phone.presence.members', { count: openThread.members.length + 1 })
                        : presenceLabel(openContact)}
                    </span>
                  </span>
                </span>
              )}
            </button>
          )}
          {openThread !== undefined &&
          roomGroupId(openThread.id) !== null &&
          !hasEnded(openThread) ? (
            <IconButton
              icon={UserPlus}
              label={t('phone.invite.title')}
              feedback="open"
              onClick={() => {
                openChat({ kind: 'invite', id: openThread.id });
              }}
              testId="phone-group-add"
            />
          ) : null}
          {openThread === undefined ? null : (
            <IconButton
              icon={openThread.muted ? BellOff : Bell}
              label={openThread.muted ? t('phone.thread.unmute') : t('phone.thread.mute')}
              pressed={openThread.muted}
              feedback="select"
              onClick={() => {
                setMuted(openThread.id, !openThread.muted);
              }}
              testId="phone-mute"
            />
          )}
          {app === 'home' ? (
            <>
              <IconButton
                icon={Ear}
                label={t('phone.app.nosy')}
                onClick={() => {
                  goTo('nosy');
                }}
                testId="phone-app-nosy"
              />
              <IconButton
                icon={Settings}
                label={t('hud.settings')}
                feedback="none"
                onClick={() => {
                  leave('settings');
                }}
                testId="phone-settings"
              />
            </>
          ) : null}
          <IconButton
            icon={X}
            label={t('phone.close')}
            feedback="none"
            onClick={hide}
            testId="phone-close"
          />
        </header>

        {tab === undefined ? null : (
          <div className={styles.tabs}>
            <Tabs<MatesTab>
              items={[
                { id: 'mates', label: t('phone.mates.people') },
                { id: 'messages', label: counted(t('phone.app.messages'), unread) },
                { id: 'notices', label: counted(t('phone.app.notices'), unseenNotices) },
              ]}
              value={tab}
              onChange={goTo}
              label={t('phone.mates.sections')}
              testId="phone-mates-tabs"
            />
          </div>
        )}

        <div
          className={cx(
            styles.screen,
            (app === 'messages' || app === 'nosy') && styles.screenFlush,
          )}
        >
          {app === 'home' ? (
            <div className={styles.places} data-testid="phone-places" onKeyDown={walkTiles}>
              {PLACES.map(({ id, word, icon: Icon, route }, index) => (
                <button
                  key={id}
                  ref={index === 0 ? firstTile : undefined}
                  type="button"
                  className={styles.tile}
                  data-testid={`phone-place-${id}`}
                  onClick={() => {
                    if (id !== 'mates') {
                      leave(route);
                      return;
                    }
                    tap();
                    goTo('mates');
                  }}
                >
                  <span className={styles.tileIcon}>
                    <Icon size={22} strokeWidth={2} aria-hidden />
                  </span>
                  <span className={styles.tileLabel}>{word}</span>
                  {id === 'mates' && badge > 0 ? (
                    <span
                      className={styles.badge}
                      data-testid="phone-mates-count"
                      aria-label={t('phone.unread', { count: badge })}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}

          {app === 'mates' ? (
            <MatesHome
              contacts={contacts}
              onFriends={() => {
                leave('friends');
              }}
              onTogether={() => {
                hide();
                usePlayNet.getState().host();
              }}
              onWalkTo={
                onWalkTo === undefined
                  ? undefined
                  : (id) => {
                      hide();
                      onWalkTo(id);
                    }
              }
            />
          ) : null}

          {app === 'messages' ? (
            <Messages flat={thread} flatUnread={flatUnread} contacts={contacts} />
          ) : null}
          {app === 'nosy' ? (
            <Nosy
              onRoute={leave}
              onWallet={() => {
                leave('jar');
              }}
            />
          ) : null}
          {app === 'notices' ? <Notices /> : null}
        </div>
      </div>
    </>,
    document.body,
  );
}
