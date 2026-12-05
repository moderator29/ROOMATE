import { useState } from 'react';
import { Music, Volume2 } from 'lucide-react';
import { Button, Chip, Modal, Panel, Screen, Toggle, Slider } from '../ui/index.ts';
import { t } from '@roomate/content';
import { GRAPHICS_QUALITIES, useProfile, type GraphicsQuality } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './SettingsScreen.module.css';

const QUALITY_LABEL: Record<GraphicsQuality, string> = {
  auto: t('settings.quality.auto'),
  high: t('settings.quality.high'),
  low: t('settings.quality.low'),
};

/** Every setting here is written to localStorage the moment it changes. */
export function SettingsScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const settings = useProfile((s) => s.settings);
  const setSetting = useProfile((s) => s.setSetting);
  const reset = useProfile((s) => s.reset);
  const resetWelcome = useProfile((s) => s.resetWelcome);
  const pushToast = useToasts((s) => s.push);
  const [confirming, setConfirming] = useState(false);

  return (
    <Screen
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
              label={t('settings.sound.effects')}
              icon={<Volume2 size={18} strokeWidth={2.4} />}
              value={settings.soundVolume}
              disabled={settings.muted}
              onChange={(value) => {
                setSetting('soundVolume', value);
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
          </div>
        </Panel>

        <Panel title={t('settings.picture.heading')}>
          <div className={styles.group}>
            <p className={styles.note}>{t('settings.picture.note')}</p>
            <div className={styles.quality} role="group" aria-label="Graphics quality">
              {GRAPHICS_QUALITIES.map((quality) => (
                <Chip
                  key={quality}
                  selected={settings.quality === quality}
                  onClick={() => {
                    setSetting('quality', quality);
                  }}
                  testId={`quality-${quality}`}
                >
                  {QUALITY_LABEL[quality]}
                </Chip>
              ))}
            </div>
            <div className={styles.divider} />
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
