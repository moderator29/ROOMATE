/**
 * Everything about the movement stick, in one panel, with the stick itself
 * at the top to try each answer on.
 */

import {
  STICK_FEELS,
  STICK_LOOKS,
  STICK_MODES,
  STICK_SIZES,
  t,
  type CopyId,
} from '@roomate/content';
import { STICK_SIDES, useProfile, type Settings } from '../../state/profile.ts';
import { Panel, SegmentedControl } from '../../ui/index.ts';
import { StickTrial } from './StickTrial.tsx';
import styles from './StickSettings.module.css';

interface RowProps<Id extends string> {
  readonly label: CopyId;
  readonly options: readonly Id[];
  readonly name: (id: Id) => CopyId;
  readonly value: Id;
  readonly onChange: (id: Id) => void;
  readonly testId: string;
  readonly disabled?: boolean;
  /** Said by the panel's own title: kept for a screen reader, not drawn. */
  readonly bare?: boolean;
}

function Row<Id extends string>({
  label,
  options,
  name,
  value,
  onChange,
  testId,
  disabled = false,
  bare = false,
}: RowProps<Id>): React.JSX.Element {
  return (
    <div className={styles.row}>
      {bare ? null : <span className={styles.label}>{t(label)}</span>}
      <SegmentedControl
        label={t(label)}
        options={options.map((id) => ({ id, label: t(name(id)), disabled }))}
        value={value}
        onChange={onChange}
        block
        testId={testId}
      />
    </div>
  );
}

export function StickSettings(): React.JSX.Element {
  const settings = useProfile((s) => s.settings);
  const setSetting = useProfile((s) => s.setSetting);
  const put =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]): void => {
      setSetting(key, value);
    };

  return (
    <Panel title={t('settings.stick.heading')}>
      <div className={styles.group}>
        <StickTrial />
        <Row
          bare
          label="settings.stick.heading"
          options={STICK_MODES}
          name={(id) => `settings.stick.mode.${id}`}
          value={settings.stickMode}
          onChange={put('stickMode')}
          testId="stick-mode-control"
        />
        <p className={styles.note} data-testid="stick-mode-note" aria-live="polite">
          {t(`settings.stick.mode.${settings.stickMode}.note`)}
        </p>
        <Row
          label="settings.stick.side"
          options={STICK_SIDES}
          name={(id) => `settings.stick.${id}`}
          value={settings.stickSide}
          onChange={put('stickSide')}
          testId="stick-side-control"
        />
        <p className={styles.note}>{t('settings.stick.note')}</p>
        <Row
          label="settings.stick.size"
          options={STICK_SIZES}
          name={(id) => `settings.stick.size.${id}`}
          value={settings.stickSize}
          onChange={put('stickSize')}
          testId="stick-size-control"
        />
        <Row
          label="settings.stick.feel"
          options={STICK_FEELS}
          name={(id) => `settings.stick.feel.${id}`}
          value={settings.stickFeel}
          onChange={put('stickFeel')}
          testId="stick-feel-control"
        />
        {/* Nothing is drawn, so there is nothing to make stronger. */}
        <Row
          label="settings.stick.look"
          options={STICK_LOOKS}
          name={(id) => `settings.stick.look.${id}`}
          value={settings.stickLook}
          onChange={put('stickLook')}
          disabled={settings.stickMode === 'off'}
          testId="stick-look-control"
        />
      </div>
    </Panel>
  );
}
