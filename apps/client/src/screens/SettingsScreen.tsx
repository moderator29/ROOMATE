import { useState } from 'react';
import { Music, Volume2 } from 'lucide-react';
import { Button, Chip, Modal, Panel, Screen, Toggle, Slider } from '../ui/index.ts';
import { GRAPHICS_QUALITIES, useProfile, type GraphicsQuality } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './SettingsScreen.module.css';

const QUALITY_LABEL: Record<GraphicsQuality, string> = {
  auto: 'Auto',
  high: 'High',
  low: 'Low',
};

/** Every setting here is written to localStorage the moment it changes. */
export function SettingsScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const settings = useProfile((s) => s.settings);
  const setSetting = useProfile((s) => s.setSetting);
  const reset = useProfile((s) => s.reset);
  const pushToast = useToasts((s) => s.push);
  const [confirming, setConfirming] = useState(false);

  return (
    <Screen
      testId="settings-screen"
      header={
        <SubHeader
          title="Settings"
          onBack={() => {
            back('home');
          }}
        />
      }
    >
      <div className={styles.columns}>
        <Panel title="Sound">
          <div className={styles.group}>
            <Slider
              label="Sound"
              icon={<Volume2 size={18} strokeWidth={2.4} />}
              value={settings.soundVolume}
              disabled={settings.muted}
              onChange={(value) => {
                setSetting('soundVolume', value);
              }}
              testId="sound-volume"
            />
            <Slider
              label="Music"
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
              label="Mute everything"
              hint="Silence the flat without losing your levels."
              checked={settings.muted}
              onChange={(value) => {
                setSetting('muted', value);
              }}
              testId="mute-toggle"
            />
          </div>
        </Panel>

        <Panel title="Picture">
          <div className={styles.group}>
            <p className={styles.note}>
              Auto watches the frame rate and drops detail when your phone needs it.
            </p>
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
              label="Reduced motion"
              hint="Stops the bouncing and sliding across the whole game."
              checked={settings.reducedMotion}
              onChange={(value) => {
                setSetting('reducedMotion', value);
              }}
              testId="reduced-motion-toggle"
            />
          </div>
        </Panel>
      </div>

      <Panel title="Your raccoon">
        <p className={styles.note}>
          This clears your name, your look and your coins. The flat stays where it is.
        </p>
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setConfirming(true);
            }}
            testId="reset-button"
          >
            Reset my raccoon
          </Button>
        </div>
      </Panel>

      <Modal
        open={confirming}
        title="Start again?"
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
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                reset();
                setConfirming(false);
                pushToast('Your raccoon has moved out.', 'warning');
                go('create');
              }}
              testId="confirm-reset"
            >
              Reset
            </Button>
          </>
        }
        testId="reset-modal"
      >
        Your name, your look and your coins go. There is no undo.
      </Modal>
    </Screen>
  );
}
