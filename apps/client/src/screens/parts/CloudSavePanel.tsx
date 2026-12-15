/**
 * The cloud save on the Profile: where this device's save stands against
 * the player's account, and the choice when two devices disagree.
 *
 * Every state is drawn on purpose: not set up, signed out, saving, saved,
 * offline, failed, and the conflict, which shows both saves side by side
 * (level and day) and changes nothing until the player picks.
 * The flow is `state/cloudSave.ts`.
 */

import { useEffect, useState } from 'react';
import { CloudOff, CloudUpload, Laptop, UserRound } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { Button, Modal, Panel } from '../../ui/index.ts';
import { useSession } from '../../auth/index.ts';
import { useCloudSave } from '../../state/cloudSave.ts';
import { when } from '../../support/when.ts';
import styles from './cloudSave.module.css';

export function CloudSavePanel(): React.JSX.Element {
  const signedIn = useSession((s) => s.status === 'signedIn');
  const state = useCloudSave((s) => s.state);
  const sync = useCloudSave((s) => s.sync);
  const keepDevice = useCloudSave((s) => s.keepDevice);
  const useCloud = useCloudSave((s) => s.useCloud);
  const [asking, setAsking] = useState<'device' | 'cloud' | null>(null);

  useEffect(() => {
    if (signedIn) void sync();
  }, [signedIn, sync]);

  const line = ((): string => {
    switch (state.status) {
      case 'saved':
        return t('cloud.saved', { when: when(state.at) });
      case 'syncing':
        return t('cloud.saving');
      case 'conflict':
        return t('cloud.conflict.line');
      case 'idle':
        return signedIn ? t('cloud.idle') : t('cloud.signedout');
      default:
        return t(`cloud.${state.status}`);
    }
  })();

  const failed = state.status === 'offline' || state.status === 'failed';

  return (
    <Panel title={t('cloud.title')} testId="cloud-save">
      <div className={styles.stack}>
        <p className={styles.line} role="status" data-testid="cloud-save-line">
          {failed ? <CloudOff size={18} aria-hidden="true" /> : null}
          {line}
        </p>

        {state.status === 'conflict' ? (
          <div className={styles.choice} data-testid="cloud-save-conflict">
            <h3 className={styles.title}>{t('cloud.conflict.title')}</h3>
            <div className={styles.sides}>
              <div className={styles.side}>
                <span className={styles.sideName}>
                  <Laptop size={18} aria-hidden="true" />
                  {t('cloud.conflict.device')}
                </span>
                <span>
                  {t('cloud.conflict.summary', {
                    level: state.device.level,
                    day: state.device.day,
                  })}
                </span>
                <Button
                  variant="secondary"
                  block
                  onClick={() => {
                    setAsking('device');
                  }}
                  testId="cloud-keep-device"
                >
                  {t('cloud.conflict.keepDevice')}
                </Button>
              </div>
              <div className={styles.side}>
                <span className={styles.sideName}>
                  <UserRound size={18} aria-hidden="true" />
                  {t('cloud.conflict.cloud')}
                </span>
                <span>
                  {t('cloud.conflict.summary', { level: state.cloud.level, day: state.cloud.day })}
                </span>
                <span className={styles.meta}>{when(state.cloudAt)}</span>
                <Button
                  variant="secondary"
                  block
                  onClick={() => {
                    setAsking('cloud');
                  }}
                  testId="cloud-use-cloud"
                >
                  {t('cloud.conflict.useCloud')}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {signedIn && state.status !== 'conflict' ? (
          <Button
            variant={failed ? 'primary' : 'secondary'}
            icon={<CloudUpload size={18} aria-hidden="true" />}
            loading={state.status === 'syncing'}
            disabled={state.status === 'syncing' || state.status === 'unconfigured'}
            onClick={() => {
              void sync();
            }}
            testId="cloud-save-now"
          >
            {failed ? t('cloud.retry') : t('cloud.save')}
          </Button>
        ) : null}
      </div>

      <Modal
        open={asking !== null}
        title={asking === 'cloud' ? t('cloud.conflict.useCloud') : t('cloud.conflict.keepDevice')}
        onClose={() => {
          setAsking(null);
        }}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setAsking(null);
              }}
            >
              {t('admin.confirm.keep')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const choice = asking;
                setAsking(null);
                if (choice === 'device') {
                  void keepDevice();
                  return;
                }
                void useCloud().then((loaded) => {
                  // The game's stores read their files once, on load.
                  if (loaded) window.location.reload();
                });
              }}
              testId="cloud-confirm"
            >
              {asking === 'cloud' ? t('cloud.conflict.useCloud') : t('cloud.conflict.keepDevice')}
            </Button>
          </>
        }
      >
        <p>{t('cloud.conflict.note')}</p>
      </Modal>
    </Panel>
  );
}
