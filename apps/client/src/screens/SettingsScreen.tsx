import { useState } from 'react';
import { Info, Music, Speaker, Volume2 } from 'lucide-react';
import {
  Button,
  Modal,
  Panel,
  Screen,
  SegmentedControl,
  Toggle,
  Slider,
  feedback,
  hapticsSupported,
} from '../ui/index.ts';
import { t } from '@roomate/content';
import { unlockAudio } from '../audio/index.ts';
import {
  GRAPHICS_QUALITIES,
  TEXT_SIZES,
  useProfile,
  type GraphicsQuality,
  type TextSize,
} from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './SettingsScreen.module.css';

const QUALITY_LABEL: Record<GraphicsQuality, string> = {
  low: t('settings.quality.low'),
  medium: t('settings.quality.medium'),
  high: t('settings.quality.high'),
  auto: t('settings.quality.auto'),
};

const TEXT_LABEL: Record<TextSize, string> = {
  regular: t('settings.text.regular'),
  large: t('settings.text.large'),
  larger: t('settings.text.larger'),
};

/**
 * Every setting the game has, in five groups, written to localStorage the
 * moment it changes and acted on at once: the volumes drive the sound bus,
 * the display group drives the document element, and the vibration switch
 * gates every buzz the shell makes.
 */
export function SettingsScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const settings = useProfile((s) => s.settings);
  const setSetting = useProfile((s) => s.setSetting);
  const reset = useProfile((s) => s.reset);
  const resetWelcome = useProfile((s) => s.resetWelcome);
  const setCoached = useProfile((s) => s.setCoached);
  const pushToast = useToasts((s) => s.push);
  const [confirming, setConfirming] = useState(false);
  const [about, setAbout] = useState(false);
  const vibration = hapticsSupported();

  /** A slider is only believable if you can hear what it did. */
  const preview = (): void => {
    void unlockAudio().then(() => {
      feedback('select');
    });
  };

  return (
    <Screen
      wide
      testId="settings-screen"
      header={
        <SubHeader
          title={t('settings.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
    >
      <div className={styles.columns}>
        <Panel title={t('settings.sound.heading')}>
          <div className={styles.group}>
            <Slider
              label={t('settings.audio.master')}
              icon={<Speaker size={18} strokeWidth={2.4} />}
              value={settings.masterVolume}
              disabled={settings.muted}
              onChange={(value) => {
                setSetting('masterVolume', value);
                preview();
              }}
              testId="master-volume"
            />
            <Slider
              label={t('settings.sound.effects')}
              icon={<Volume2 size={18} strokeWidth={2.4} />}
              value={settings.soundVolume}
              disabled={settings.muted}
              onChange={(value) => {
                setSetting('soundVolume', value);
                preview();
              }}
              testId="sound-volume"
            />
            <Slider
              label={t('settings.sound.music')}
              icon={<Music size={18} strokeWidth={2.4} />}
              value={settings.musicVolume}
              disabled={settings.muted}
              onChange={(value) => {
                setSetting('musicVolume', value);
              }}
              testId="music-volume"
            />
            <div className={styles.divider} />
            <Toggle
              label={t('settings.sound.mute')}
              hint={t('settings.sound.mute.hint')}
              checked={settings.muted}
              onChange={(value) => {
                setSetting('muted', value);
              }}
              testId="mute-toggle"
            />
            <div className={styles.row}>
              <Button
                variant="secondary"
                size="s"
                feedback="none"
                disabled={settings.muted}
                onClick={preview}
                testId="sound-preview"
              >
                {t('settings.audio.preview')}
              </Button>
            </div>
            <p className={styles.note}>{t('settings.audio.note')}</p>
          </div>
        </Panel>

        <Panel title={t('settings.display.heading')}>
          <div className={styles.group}>
            <span className={styles.label}>{t('settings.quality.label')}</span>
            <div className={styles.segments}>
              <SegmentedControl
                label={t('settings.quality.label')}
                options={GRAPHICS_QUALITIES.map((quality) => ({
                  id: quality,
                  label: QUALITY_LABEL[quality],
                }))}
                value={settings.quality}
                onChange={(quality) => {
                  setSetting('quality', quality);
                }}
                block
                testId="quality-control"
              />
            </div>
            <p className={styles.note}>{t('settings.picture.note')}</p>
            <div className={styles.divider} />
            <span className={styles.label}>{t('settings.text.heading')}</span>
            <div className={styles.segments}>
              <SegmentedControl
                label={t('settings.text.heading')}
                options={TEXT_SIZES.map((size) => ({ id: size, label: TEXT_LABEL[size] }))}
                value={settings.textSize}
                onChange={(size) => {
                  setSetting('textSize', size);
                }}
                block
                testId="text-size-control"
              />
            </div>
            <p className={styles.note}>{t('settings.text.note')}</p>
            <div className={styles.divider} />
            <Toggle
              label={t('settings.contrast.label')}
              hint={t('settings.contrast.hint')}
              checked={settings.highContrast}
              onChange={(value) => {
                setSetting('highContrast', value);
              }}
              testId="contrast-toggle"
            />
            <Toggle
              label={t('settings.motion.label')}
              hint={t('settings.motion.hint')}
              checked={settings.reducedMotion}
              onChange={(value) => {
                setSetting('reducedMotion', value);
              }}
              testId="reduced-motion-toggle"
            />
          </div>
        </Panel>
      </div>

      <div className={styles.columns}>
        <Panel title={t('settings.feel.heading')}>
          <div className={styles.group}>
            <span className={styles.label}>{t('settings.stick.heading')}</span>
            <div className={styles.segments}>
              <SegmentedControl
                label={t('settings.stick.heading')}
                options={[
                  { id: 'left', label: t('settings.stick.left') },
                  { id: 'right', label: t('settings.stick.right') },
                ]}
                value={settings.stickSide}
                onChange={(stickSide) => {
                  setSetting('stickSide', stickSide);
                }}
                block
                testId="stick-side-control"
              />
            </div>
            <p className={styles.note}>{t('settings.stick.note')}</p>
            <div className={styles.divider} />
            <Toggle
              label={t('settings.haptics.label')}
              hint={vibration ? t('settings.haptics.hint') : t('settings.haptics.unsupported')}
              checked={settings.haptics && vibration}
              disabled={!vibration}
              onChange={(value) => {
                setSetting('haptics', value);
                if (value) feedback('confirm');
              }}
              testId="haptics-toggle"
            />
          </div>
        </Panel>

        <Panel title={t('settings.coach.heading')}>
          <p className={styles.note}>{t('settings.coach.note')}</p>
          <div className={styles.danger}>
            <Button
              variant="secondary"
              onClick={() => {
                setCoached(false);
                pushToast(t('settings.coach.toast'));
              }}
              testId="replay-tips-button"
            >
              {t('settings.coach.action')}
            </Button>
          </div>
        </Panel>

        <Panel title={t('settings.tour.heading')}>
          <p className={styles.note}>{t('settings.tour.note')}</p>
          <div className={styles.danger}>
            <Button
              variant="secondary"
              onClick={() => {
                resetWelcome();
                pushToast(t('welcome.replay.toast'));
              }}
              testId="replay-tour-button"
            >
              {t('welcome.replay')}
            </Button>
          </div>
        </Panel>
      </div>

      <Panel title={t('settings.about.heading')}>
        <div className={styles.about}>
          <div className={styles.aboutText}>
            <span className={styles.label}>{t('settings.about.row.title')}</span>
            <span className={styles.note}>{t('settings.about.row.subtitle')}</span>
          </div>
          <Button
            variant="secondary"
            size="s"
            icon={<Info size={16} strokeWidth={2.6} />}
            onClick={() => {
              setAbout(true);
            }}
            testId="about-button"
          >
            {t('action.open')}
          </Button>
        </div>
      </Panel>

      <Panel title={t('settings.reset.heading')}>
        <p className={styles.note}>{t('settings.reset.note')}</p>
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setConfirming(true);
            }}
            testId="reset-button"
          >
            {t('settings.reset.action')}
          </Button>
        </div>
      </Panel>

      <Modal
        open={about}
        title={t('settings.about.row.title')}
        onClose={() => {
          setAbout(false);
        }}
        actions={
          <Button
            onClick={() => {
              setAbout(false);
            }}
            testId="about-close"
          >
            {t('action.close')}
          </Button>
        }
        testId="about-modal"
      >
        <div className={styles.group}>
          <p className={styles.note}>{t('settings.about.body')}</p>
          <div className={styles.meta}>
            <span className={styles.label}>{t('settings.about.version')}</span>
            <span className={styles.note}>{t('settings.about.build')}</span>
          </div>
          <div className={styles.meta}>
            <span className={styles.label}>{t('settings.about.studio')}</span>
          </div>
          <div className={styles.divider} />
          <span className={styles.label}>{t('settings.about.credits')}</span>
          <p className={styles.note}>{t('settings.about.credits.art')}</p>
          <p className={styles.note}>{t('settings.about.credits.sound')}</p>
          <p className={styles.note}>{t('settings.about.credits.fonts')}</p>
          <p className={styles.note}>{t('settings.about.assets')}</p>
        </div>
      </Modal>

      <Modal
        open={confirming}
        title={t('settings.reset.confirm.title')}
        onClose={() => {
          setConfirming(false);
        }}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t('settings.reset.confirm.keep')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                reset();
                setConfirming(false);
                pushToast(t('settings.reset.toast'), 'warning');
                go('create');
              }}
              testId="confirm-reset"
            >
              {t('settings.reset.confirm.go')}
            </Button>
          </>
        }
        testId="reset-modal"
      >
        {t('settings.reset.confirm.body')}
      </Modal>
    </Screen>
  );
}
