/**
 * Clip it: the chip on the left edge after a bit, the "Rolling" mark while
 * the bit is re-staged and recorded, and the sheet that shares or saves the
 * clip (`docs/design/COMEDY.md` §4). Nothing is uploaded.
 */

import { useEffect } from 'react';
import { t } from '@roomate/content';
import { Button, IconButton } from '../ui/index.ts';
import { MottoSignOff } from '../motto/MottoSignOff.tsx';
import { Clapperboard, Download, RotateCcw, Share2, X } from '../ui/icons/index.ts';
import { replayLast } from './stage.ts';
import { canRecordClips, recordClip } from './clip/recordClip.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './comedy.module.css';

async function makeClip(): Promise<void> {
  const comedy = useComedyView.getState();
  const last = comedy.last;
  if (last === null) return;
  comedy.set({ clip: { kind: 'recording' } });
  try {
    const file = await recordClip(replayLast, last.title);
    useComedyView.getState().set({ clip: { kind: 'ready', file, url: URL.createObjectURL(file) } });
  } catch {
    useComedyView.getState().set({ clip: { kind: 'failed' } });
  }
}

function closeClip(): void {
  const clip = useComedyView.getState().clip;
  if (clip.kind === 'ready') URL.revokeObjectURL(clip.url);
  useComedyView.getState().set({ clip: { kind: 'idle' } });
}

/** Share through the device's own sheet where it takes files; else save. */
function canShare(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

function save(url: string, name: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
}

export function ClipIt(): React.JSX.Element | null {
  const offer = useComedyView((s) => s.clipOffer);
  const clip = useComedyView((s) => s.clip);

  useEffect(() => closeClip, []);

  if (clip.kind === 'recording') {
    return (
      <div className={styles.rolling} role="status" data-testid="comedy-rolling">
        <span className={styles.dot} aria-hidden />
        {t('comedy.clip.recording')}
      </div>
    );
  }

  if (clip.kind === 'ready' || clip.kind === 'failed') {
    return (
      <section
        className={styles.clipSheet}
        aria-label={t('comedy.clip.title')}
        data-testid="comedy-clip"
      >
        <div className={styles.clipHead}>
          <h2 className={styles.ask}>{t('comedy.clip.title')}</h2>
          <IconButton
            icon={<X size={20} aria-hidden />}
            label={t('comedy.clip.close')}
            onClick={closeClip}
            testId="comedy-clip-close"
          />
        </div>
        {clip.kind === 'ready' ? (
          <>
            <video className={styles.preview} src={clip.url} controls playsInline muted loop />
            <div className={styles.row}>
              {canShare(clip.file) ? (
                <Button
                  icon={<Share2 size={18} aria-hidden />}
                  onClick={() => {
                    void navigator.share({ files: [clip.file] }).catch(() => undefined);
                  }}
                  testId="comedy-clip-share"
                >
                  {t('comedy.clip.share')}
                </Button>
              ) : null}
              <Button
                variant="secondary"
                icon={<Download size={18} aria-hidden />}
                onClick={() => {
                  save(clip.url, clip.file.name);
                }}
                testId="comedy-clip-save"
              >
                {t('comedy.clip.save')}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.note}>{t('comedy.clip.failed')}</p>
            <Button
              variant="secondary"
              icon={<RotateCcw size={18} aria-hidden />}
              onClick={() => {
                void makeClip();
              }}
              testId="comedy-clip-retry"
            >
              {t('comedy.clip.retry')}
            </Button>
          </>
        )}
        <MottoSignOff />
      </section>
    );
  }

  /* Where this browser cannot record, there is no chip at all: a key that
     can only ever be grey is a promise the game cannot keep. */
  if (!offer || !canRecordClips()) return null;
  return (
    <div className={styles.clipChip}>
      <button
        type="button"
        className={styles.clipKey}
        aria-label={t('comedy.clip.label')}
        onClick={() => {
          void makeClip();
        }}
        data-testid="comedy-clip-it"
      >
        <Clapperboard size={18} aria-hidden />
        {t('comedy.clip')}
      </button>
    </div>
  );
}
