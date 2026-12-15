import { useState } from 'react';
import { Trash2 } from '../ui/icons/index.ts';
import { COPILOT_UI } from '@roomate/content';
import { Toggle } from '../ui/index.ts';
import { useNosySettings, type NosySettings } from './settings.ts';
import { useNosy } from './nosyStore.ts';
import styles from './nosy.module.css';

const ROWS: readonly { key: keyof NosySettings; label: string; hint: string }[] = [
  { key: 'hints', label: COPILOT_UI.hints, hint: COPILOT_UI.hintsLine },
  { key: 'where', label: COPILOT_UI.shareWhere, hint: COPILOT_UI.shareWhereLine },
  { key: 'money', label: COPILOT_UI.shareMoney, hint: COPILOT_UI.shareMoneyLine },
  { key: 'work', label: COPILOT_UI.shareWork, hint: COPILOT_UI.shareWorkLine },
  { key: 'keepHistory', label: COPILOT_UI.keepHistory, hint: COPILOT_UI.keepHistoryLine },
  { key: 'smarter', label: COPILOT_UI.smarter, hint: COPILOT_UI.smarterLine },
];

/** What Nosy may read, and the chat it keeps (`COPILOT.md` §8). */
export function NosyPrivacy(): React.JSX.Element {
  const settings = useNosySettings();
  const clear = useNosy((s) => s.clear);
  const hasTurns = useNosy((s) => s.turns.length > 0);
  const [cleared, setCleared] = useState(false);

  return (
    <div className={styles.privacy} data-testid="nosy-privacy">
      <p className={styles.cardLine} data-testid="nosy-privacy-line">
        {settings.smarter ? COPILOT_UI.privacyLineSmarter : COPILOT_UI.privacyLine}
      </p>
      {ROWS.map((row) => (
        <Toggle
          key={row.key}
          label={row.label}
          hint={row.hint}
          checked={settings[row.key]}
          onChange={(value) => {
            settings.set(row.key, value);
          }}
          testId={`nosy-switch-${row.key}`}
        />
      ))}
      <button
        type="button"
        className={styles.quiet}
        disabled={!hasTurns}
        onClick={() => {
          clear();
          setCleared(true);
        }}
        data-testid="nosy-clear"
      >
        <Trash2 size={18} strokeWidth={2.4} aria-hidden />
        <span>{COPILOT_UI.clearHistory}</span>
      </button>
      {cleared ? (
        <p className={styles.cardNote} role="status">
          {COPILOT_UI.clearHistoryDone}
        </p>
      ) : null}
    </div>
  );
}
