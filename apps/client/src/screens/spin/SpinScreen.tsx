import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  KeyRound,
  LayoutGrid,
  Play,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
} from '../../shell/icons.ts';
import {
  RARITIES,
  SPIN_TOTAL_WEIGHT,
  formatCoins,
  formatPercent,
  getCharacter,
  lifeOf,
  t,
  type CharacterId,
} from '@roomate/content';
import { Button, Modal } from '../../ui/index.ts';
import { RaccoonPreview } from '../RaccoonPreview.tsx';
import { SubHeader } from '../SubHeader.tsx';
import { WorldBackdrop } from '../../shell/WorldBackdrop.tsx';
import { useWorldPhase } from '../../shell/useWorldPhase.ts';
import { useRouter } from '../../state/router.ts';
import { chanceOf, rarityLabel, rarityOf } from './odds.ts';
import {
  deviceSpin,
  newClientSeed,
  verifySpin,
  type SpinResult,
  type SpinService,
} from './spinService.ts';
import styles from './SpinScreen.module.css';

type Phase =
  | { readonly kind: 'loading' }
  | { readonly kind: 'advert' }
  | { readonly kind: 'turning' }
  | { readonly kind: 'door'; readonly result: SpinResult; readonly checked: boolean }
  | {
      readonly kind: 'you';
      readonly characterId: CharacterId;
      readonly checked: boolean | null;
      /** Dealt on this phone rather than by the hosted spin. */
      readonly onDevice: boolean;
      /** Device milliseconds a re-spin opens at, or null when open or unknown. */
      readonly respinAt: number | null;
    }
  | { readonly kind: 'closed' };

/**
 * How long the door holds before the reveal: a beat past `--motion-reveal`
 * (760 ms), which its swing runs on, so the light has filled the frame.
 */
const DOOR_MS = 900;

export interface SpinScreenProps {
  /** The server's spin. A development build may pass a stand-in. */
  readonly service?: SpinService;
}

/**
 * The character spin (docs/design/SPIN.md §5): framed as a tenancy, never a
 * wheel. A room is going, you take the keys (your device adds its seed to
 * the draw), the door opens, and it is you, named honestly with the harder
 * part of being you. The result is decided and committed by the server
 * before a frame of the door plays; this screen only shows it, and checks
 * it on the device.
 */
/**
 * The deal runs on this device until the hosted spin is approved (DECISIONS,
 * 16 December): one service for the app, so its pending promise survives a
 * re-render.
 */
const ON_DEVICE = deviceSpin();

export function SpinScreen({ service = ON_DEVICE }: SpinScreenProps): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const phase0 = useWorldPhase();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [odds, setOdds] = useState(false);
  const [respin, setRespin] = useState(false);

  const load = useCallback((): void => {
    setPhase({ kind: 'loading' });
    service
      .standing()
      .then((standing) => {
        setPhase(
          standing.kind === 'spun'
            ? {
                kind: 'you',
                characterId: standing.characterId,
                checked: null,
                onDevice: service === ON_DEVICE,
                respinAt: standing.respinAt,
              }
            : { kind: 'advert' },
        );
      })
      .catch(() => {
        setPhase({ kind: 'closed' });
      });
  }, [service]);

  useEffect(load, [load]);

  const takeKeys = (): void => {
    setPhase({ kind: 'turning' });
    const seed = newClientSeed();
    service
      .commit()
      .then((promise) => service.reveal(promise.ticket, seed))
      .then(async (result) => {
        const checked = await verifySpin(result);
        setPhase({ kind: 'door', result, checked });
      })
      .catch(() => {
        setPhase({ kind: 'closed' });
      });
  };

  useEffect(() => {
    if (phase.kind !== 'door') return;
    const timer = window.setTimeout(() => {
      setPhase({
        kind: 'you',
        characterId: phase.result.characterId,
        checked: phase.checked,
        onDevice: phase.result.onDevice === true,
        respinAt: null,
      });
    }, DOOR_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [phase]);

  return (
    <div className={styles.spin} data-testid="spin-screen" data-phase={phase.kind}>
      <WorldBackdrop phase={phase0} />
      <span className={styles.vignette} aria-hidden="true" />
      <div className={styles.head}>
        <SubHeader
          title={t('spin.title')}
          onBack={() => {
            back();
          }}
        />
      </div>

      {phase.kind === 'loading' || phase.kind === 'turning' ? (
        <div className={styles.centre} role="status" aria-live="polite">
          <span className={styles.key}>
            <KeyRound className="art" size={40} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className={styles.wait}>{t('spin.turning')}</span>
        </div>
      ) : null}

      {phase.kind === 'advert' ? (
        <div className={styles.advert} data-testid="spin-advert">
          <span className={styles.kicker}>{t('spin.advert.kicker')}</span>
          <h1 className={styles.advertTitle}>{t('spin.advert.title')}</h1>
          <p className={styles.line}>{t('spin.advert.line')}</p>
          <p className={styles.free}>{t('spin.advert.free')}</p>
          <div className={styles.actions}>
            <Button
              size="l"
              onClick={takeKeys}
              icon={<KeyRound size={18} aria-hidden="true" />}
              testId="spin-keys"
            >
              {t('spin.action.keys')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setOdds(true);
              }}
              testId="spin-odds"
            >
              {t('spin.action.odds')}
            </Button>
          </div>
        </div>
      ) : null}

      {phase.kind === 'door' ? (
        <div className={styles.doorway} aria-hidden="true">
          <span className={styles.leaf} />
          <span className={styles.light} />
        </div>
      ) : null}

      {phase.kind === 'you' ? (
        <Reveal
          characterId={phase.characterId}
          checked={phase.checked}
          onDevice={phase.onDevice}
          canRespin={!phase.onDevice || (phase.respinAt !== null && Date.now() >= phase.respinAt)}
          onMoveIn={() => {
            go('play');
          }}
          onCast={() => {
            go('cast');
          }}
          onRespin={() => {
            setRespin(true);
          }}
        />
      ) : null}

      {phase.kind === 'closed' ? (
        <div className={styles.advert} role="alert" data-testid="spin-closed">
          <span className={styles.closedMark}>
            <CalendarClock className="art" size={28} strokeWidth={2} aria-hidden="true" />
          </span>
          <h1 className={styles.advertTitle}>{t('spin.closed.title')}</h1>
          <p className={styles.line}>{t('spin.closed.line')}</p>
          <div className={styles.actions}>
            <Button
              onClick={load}
              icon={<RotateCcw size={18} aria-hidden="true" />}
              testId="spin-retry"
            >
              {t('error.action.retry')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                go('cast');
              }}
              icon={<LayoutGrid size={18} aria-hidden="true" />}
            >
              {t('spin.action.cast')}
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={odds}
        title={t('spin.odds.title')}
        onClose={() => {
          setOdds(false);
        }}
        actions={
          <Button
            onClick={() => {
              setOdds(false);
            }}
          >
            {t('action.close')}
          </Button>
        }
      >
        <ul className={styles.odds}>
          {RARITIES.map((band) => (
            <li key={band.id}>
              {t('spin.odds.line', {
                label: band.label,
                each: formatPercent((band.weight / SPIN_TOTAL_WEIGHT) * 100),
                note: band.note,
              })}
            </li>
          ))}
        </ul>
      </Modal>

      <Modal
        open={respin}
        title={t('spin.respin.title')}
        onClose={() => {
          setRespin(false);
        }}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setRespin(false);
              }}
            >
              {t('action.close')}
            </Button>
            <Button
              onClick={() => {
                setRespin(false);
                takeKeys();
              }}
              testId="spin-respin-go"
            >
              {t('spin.respin.go')}
            </Button>
          </>
        }
      >
        <p className={styles.line}>{t('spin.respin.body')}</p>
      </Modal>
    </div>
  );
}

interface RevealProps {
  readonly characterId: CharacterId;
  /** null when the result came from the saved standing, not a fresh draw. */
  readonly checked: boolean | null;
  /** Dealt on this phone: the proof line says so instead of claiming a check. */
  readonly onDevice: boolean;
  /** A re-spin is offered only once the wait after a deal has passed. */
  readonly canRespin: boolean;
  readonly onMoveIn: () => void;
  readonly onCast: () => void;
  readonly onRespin: () => void;
}

/** It is you: the raccoon front on, and the card that names the life. */
function Reveal({
  characterId,
  checked,
  onDevice,
  canRespin,
  onMoveIn,
  onCast,
  onRespin,
}: RevealProps): React.JSX.Element {
  const character = getCharacter(characterId);
  const life = lifeOf(characterId);
  const rarity = rarityOf(characterId);

  return (
    <div className={styles.reveal} data-testid="spin-reveal">
      <div className={styles.stage}>
        <span className={styles.pool} aria-hidden="true" />
        <RaccoonPreview
          characterId={characterId}
          grow
          height={300}
          interactive
          testId="spin-raccoon"
        />
      </div>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.kicker}>
            {t('spin.reveal.kicker')}
            {rarity === null ? null : (
              <span className={styles.rarity}>
                {rarityLabel(rarity)} · {chanceOf(characterId)}
              </span>
            )}
          </span>
          {/* Quiet, in the header row: never the thing the eye lands on. */}
          {canRespin ? (
            <Button
              variant="ghost"
              size="s"
              onClick={onRespin}
              icon={<RotateCcw size={18} aria-hidden="true" />}
              testId="spin-respin"
            >
              {t('spin.action.respin')}
            </Button>
          ) : null}
        </div>
        <h1 className={styles.name}>{character.name}</h1>
        <p className={styles.line}>{life.teaser}</p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('spin.reveal.harder')}</dt>
            <dd>{life.harder}</dd>
          </div>
          <div>
            <dt>{t('spin.reveal.easier')}</dt>
            <dd>{life.easier}</dd>
          </div>
          <div>
            <dt>{t('spin.reveal.start')}</dt>
            <dd className={styles.coins}>{formatCoins(life.startCoinsMinor)}</dd>
          </div>
        </dl>
        {onDevice ? (
          <p className={styles.checked} data-testid="spin-proof">
            <KeyRound size={18} aria-hidden="true" />
            {t('spin.reveal.device')}
          </p>
        ) : checked === null ? null : (
          <p className={checked ? styles.checked : styles.unchecked} data-testid="spin-proof">
            {checked ? (
              <ShieldCheck size={18} aria-hidden="true" />
            ) : (
              <ShieldAlert size={18} aria-hidden="true" />
            )}
            {checked ? t('spin.reveal.checked') : t('spin.reveal.unchecked')}
          </p>
        )}
        <div className={styles.actions}>
          <Button
            size="l"
            onClick={onMoveIn}
            icon={<Play size={18} aria-hidden="true" />}
            testId="spin-movein"
          >
            {t('spin.action.movein')}
          </Button>
          <Button variant="secondary" onClick={onCast} testId="spin-cast">
            {t('spin.action.cast')}
          </Button>
        </div>
      </div>
    </div>
  );
}
