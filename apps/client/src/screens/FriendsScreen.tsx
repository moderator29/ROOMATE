import { useState } from 'react';
import { ChevronRight, House, RefreshCw, ThumbsDown, ThumbsUp, Users } from './lifekit/icons.ts';
import {
  BOND_MOVERS,
  FLAT_3B,
  GOAL_LABEL,
  formatList,
  formatNumber,
  getRoommate,
  t,
  type BondBandId,
  type CharacterId,
  type Folk,
  type GoalId,
} from '@roomate/content';
import {
  Avatar,
  Badge,
  Button,
  Meter,
  Screen,
  Sheet,
  Spinner,
  TabBar,
  type MeterTone,
} from '../ui/index.ts';
import { usePresenceCheck } from '../state/presence.ts';
import { useHousehold } from '../state/household.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import shared from './emptyScreen.module.css';
import styles from './FriendsScreen.module.css';

/** How warm a bond reads, in the bar's own colours. */
const BAND_TONE: Record<BondBandId, MeterTone> = {
  cold: 'coral',
  wary: 'coral',
  civil: 'gold',
  warm: 'jade',
  thick: 'gold',
};

/** How many of a roommate's goals the sheet names. */
const GOALS_SHOWN = 3;

/** What this one spends his days on, read off his own weights. */
function leans(id: CharacterId): string {
  const mate = getRoommate(id);
  const goals = (Object.entries(mate.weights) as [GoalId, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, GOALS_SHOWN)
    .map(([goal]) => GOAL_LABEL[goal].toLowerCase());
  return formatList(goals);
}

/** The room his bed is in, from the apartment data rather than a guess. */
function bedRoom(id: CharacterId): string | null {
  const mate = getRoommate(id);
  const bed = FLAT_3B.objects.find((object) => object.id === mate.bedObjectId);
  if (bed === undefined) return null;
  return FLAT_3B.rooms.find((room) => room.id === bed.room)?.name ?? null;
}

/**
 * Friends: the raccoons you actually live with.
 *
 * The screen used to be one count from the server and an empty state. It now
 * leads with the three in the flat — where each of them stands with you, what
 * he notices first, and what moves the needle — all of it scored from the
 * days already played by `state/household.ts`. The server count stays, with
 * its loading state and its retry, because who else is about is worth
 * knowing; it is no longer the whole screen.
 */
export function FriendsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const { state, retry } = usePresenceCheck();
  const folk = useHousehold();
  const [open, setOpen] = useState<CharacterId | null>(null);
  const shown: Folk | undefined = folk.find((one) => one.id === open);

  return (
    <Screen
      wide
      testId="friends-screen"
      header={
        <SubHeader
          title={t('friends.title')}
          onBack={() => {
            back();
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="friends"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <LifeLayout
        summary={
          <LifeSection title={t('friends.flat.heading')}>
            <p className={styles.note}>{t('friends.flat.note')}</p>
            <ul className={styles.folk}>
              {folk.map((one) => (
                <li key={one.id} className={styles.person} data-testid={`friend-${one.id}`}>
                  <button
                    type="button"
                    className={styles.open}
                    onClick={() => {
                      setOpen(one.id);
                    }}
                    aria-label={t('friends.open.n', { name: one.name })}
                    data-testid={`friend-open-${one.id}`}
                  >
                    <Avatar characterId={one.id} size={48} />
                    <span className={styles.text}>
                      <span className={styles.name}>{one.name}</span>
                      <span className={styles.note}>{one.focus}</span>
                      <span className={styles.band}>
                        <Badge
                          tone={one.band.id === 'cold' ? 'coral' : 'jade'}
                          label={t('friends.standing')}
                        >
                          {one.band.name}
                        </Badge>
                      </span>
                    </span>
                    <span className={styles.chevron} aria-hidden="true">
                      <ChevronRight size={18} />
                    </span>
                  </button>
                  <div className={styles.bar}>
                    <Meter
                      label={t('friends.standing')}
                      value={one.bond / 100}
                      tone={BAND_TONE[one.band.id]}
                      slim
                      testId={`friend-bond-${one.id}`}
                    />
                  </div>
                  <span className={styles.note}>
                    {one.daysShared === 0
                      ? t('friends.days.none')
                      : t('friends.days.n', { days: formatNumber(one.daysShared) })}
                  </span>
                </li>
              ))}
            </ul>
          </LifeSection>
        }
      >
        <LifeSection title={t('friends.moves.heading')}>
          <ul className={styles.movers}>
            {BOND_MOVERS.map((mover) => (
              <li key={mover.id} className={styles.mover} data-testid={`bond-mover-${mover.id}`}>
                <span
                  className={mover.direction === 'up' ? styles.up : styles.down}
                  aria-hidden="true"
                >
                  {mover.direction === 'up' ? (
                    <ThumbsUp size={16} strokeWidth={2.6} />
                  ) : (
                    <ThumbsDown size={16} strokeWidth={2.6} />
                  )}
                </span>
                <span className={styles.moverLabel}>{mover.label}</span>
                <span className={styles.moverWay}>
                  {mover.direction === 'up' ? t('friends.moves.up') : t('friends.moves.down')}
                </span>
              </li>
            ))}
          </ul>
        </LifeSection>

        <LifeSection title={t('friends.about.heading')}>
          {state.status === 'loading' ? (
            <div className={shared.waiting} data-testid="friends-loading">
              <Spinner size={28} label={t('friends.about.loading')} />
              <span className={shared.waitingLine}>{t('friends.about.loading')}</span>
            </div>
          ) : null}

          {state.status === 'failed' ? (
            <div className={shared.waiting} data-testid="friends-failed">
              <span className={shared.failedTitle}>{t('friends.failed.title')}</span>
              <span className={shared.waitingLine}>{t('friends.failed.line')}</span>
              <Button
                size="s"
                variant="secondary"
                icon={<RefreshCw size={16} strokeWidth={2.6} />}
                onClick={retry}
                testId="friends-retry"
              >
                {t('friends.failed.retry')}
              </Button>
            </div>
          ) : null}

          {state.status === 'ready' ? (
            <div className={shared.counts} data-testid="friends-counts">
              <div className={shared.count}>
                <span className={shared.countIcon} aria-hidden="true">
                  <House size={18} strokeWidth={2.4} />
                </span>
                <span className={shared.countLabel}>{t('friends.about.flats')}</span>
                <span className={shared.countValue}>{state.presence.rooms}</span>
              </div>
              <div className={shared.count}>
                <span className={shared.countIcon} aria-hidden="true">
                  <Users size={18} strokeWidth={2.4} />
                </span>
                <span className={shared.countLabel}>{t('friends.about.players')}</span>
                <span className={shared.countValue}>{state.presence.players}</span>
              </div>
              <p className={shared.waitingLine}>
                {state.presence.players === 0 ? t('friends.about.alone') : t('friends.about.some')}
              </p>
              <Button
                size="s"
                variant="secondary"
                icon={<House size={18} strokeWidth={2.6} />}
                onClick={() => {
                  go('play');
                }}
                testId="friends-play"
              >
                {t('friends.empty.action')}
              </Button>
            </div>
          ) : null}
        </LifeSection>
      </LifeLayout>

      <Sheet
        open={shown !== undefined}
        title={shown?.name ?? t('friends.flat.heading')}
        onClose={() => {
          setOpen(null);
        }}
        testId="friend-sheet"
      >
        {shown === undefined ? null : (
          <div className={styles.sheet}>
            <div className={styles.sheetHead}>
              <Avatar characterId={shown.id} size={64} />
              <div className={styles.text}>
                <span className={styles.name}>{shown.name}</span>
                <span className={styles.note}>{shown.tagline}</span>
              </div>
            </div>
            <Meter
              label={t('friends.standing')}
              value={shown.bond / 100}
              tone={BAND_TONE[shown.band.id]}
              showValue
            />
            <p className={styles.sheetLine}>{shown.band.line}</p>
            <p className={styles.sheetLine}>{shown.focus}</p>
            <p className={styles.note}>{t('friends.sheet.leans', { goals: leans(shown.id) })}</p>
            {bedRoom(shown.id) === null ? null : (
              <p className={styles.note}>
                {t('friends.sheet.bed.n', { room: bedRoom(shown.id) ?? '' })}
              </p>
            )}
            <Button
              block
              onClick={() => {
                go('play');
              }}
              testId="friend-sheet-play"
            >
              {t('friends.empty.action')}
            </Button>
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
