/**
 * One component per row kind, and nothing more.
 *
 * `DEN` decides what rows exist, in what order, with what words; these draw
 * them. No component here knows the name of a single setting — it is handed
 * a row and the value that row holds, so a new row in the tree needs a
 * binding in `denBindings.ts` and no new markup at all.
 *
 * Weight is honoured here rather than at the call site: `asks` confirms
 * once, `grave` is red and confirms twice, and plain does it on the press.
 */

import { useState } from 'react';
import { Check, ChevronRight } from '../../ui/icons/index.ts';
import { t, type DenRow } from '@roomate/content';
import { Button, Modal, Sheet, Toggle, cx, feedback } from '../../ui/index.ts';
import styles from './rows.module.css';

export interface SwitchRowProps {
  readonly row: DenRow;
  readonly checked: boolean;
  readonly onChange: (value: boolean) => void;
  readonly disabled?: boolean;
  /** Replaces the row's own hint, when the device has something to say. */
  readonly hint?: string;
}

/** On or off. The whole row is the target; the switch only shows which. */
export function SwitchRow({
  row,
  checked,
  onChange,
  disabled = false,
  hint,
}: SwitchRowProps): React.JSX.Element {
  const line = hint ?? row.hint;
  return (
    <li className={cx(styles.row, styles.still)}>
      <Toggle
        label={row.label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        {...(line === undefined ? {} : { hint: line })}
        testId={`den-switch-${row.id}`}
      />
    </li>
  );
}

export interface ChoiceRowProps {
  readonly row: DenRow;
  /** The option id currently held, as `DEN` spells it. */
  readonly value: string;
  readonly onChange: (optionId: string) => void;
}

/**
 * One of a few named choices.
 *
 * The picker is a sheet rather than a segmented control: four options and a
 * label like "Decide for me" do not fit across 390 pixels without dropping
 * under the 14px floor, and a sheet is a side panel on a tablet for free.
 */
export function ChoiceRow({ row, value, onChange }: ChoiceRowProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const options = row.options ?? [];
  const current = options.find((option) => option.id === value) ?? options[0];

  return (
    <li>
      <button
        type="button"
        className={styles.row}
        onClick={() => {
          feedback('tap');
          setOpen(true);
        }}
        data-testid={`den-choice-${row.id}`}
      >
        <span className={styles.text}>
          <span className={styles.label}>{row.label}</span>
          {row.hint === undefined ? null : <span className={styles.hint}>{row.hint}</span>}
        </span>
        <span className={styles.value} data-testid={`den-choice-${row.id}-value`}>
          {current?.label ?? ''}
        </span>
        <ChevronRight className={styles.chevron} size={20} strokeWidth={2.6} aria-hidden="true" />
      </button>

      <Sheet
        open={open}
        title={row.label}
        onClose={() => {
          setOpen(false);
        }}
        testId={`den-picker-${row.id}`}
      >
        <ul className={styles.options}>
          {options.map((option) => {
            const picked = option.id === value;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  className={cx(styles.option, picked && styles.picked)}
                  aria-pressed={picked}
                  onClick={() => {
                    feedback('select');
                    onChange(option.id);
                    setOpen(false);
                  }}
                  data-testid={`den-option-${row.id}-${option.id}`}
                >
                  {option.label}
                  {picked ? (
                    <Check className={styles.tick} size={20} strokeWidth={3} aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </li>
  );
}

export interface OpenRowProps {
  readonly row: DenRow;
  readonly onOpen: () => void;
  /** What is behind the row today: a handle, a count, a name. */
  readonly value?: string;
}

/** Goes somewhere: another screen, or a sheet over this one. */
export function OpenRow({ row, onOpen, value }: OpenRowProps): React.JSX.Element {
  return (
    <li>
      <button
        type="button"
        className={styles.row}
        onClick={() => {
          feedback('tap');
          onOpen();
        }}
        data-testid={`den-open-${row.id}`}
      >
        <span className={styles.text}>
          <span className={styles.label}>{row.label}</span>
          {row.hint === undefined ? null : <span className={styles.hint}>{row.hint}</span>}
        </span>
        {value === undefined ? null : <span className={styles.value}>{value}</span>}
        <ChevronRight className={styles.chevron} size={20} strokeWidth={2.6} aria-hidden="true" />
      </button>
    </li>
  );
}

export interface DoRowProps {
  readonly row: DenRow;
  readonly onDo: () => void;
  /** The question, when the row's weight means it asks. */
  readonly ask?: { readonly title: string; readonly body: string };
  /** The second question, for a row that cannot be undone. */
  readonly askAgain?: { readonly title: string; readonly body: string; readonly go: string };
}

/**
 * Does something once, now.
 *
 * A `grave` row asks twice and is red; an `asks` row asks once. Both
 * questions are handed in, because the words belong to whoever owns the
 * thing being done, not to the row.
 */
export function DoRow({ row, onDo, ask, askAgain }: DoRowProps): React.JSX.Element {
  const [asking, setAsking] = useState(false);
  const [asking2, setAsking2] = useState(false);
  const grave = row.weight === 'grave';
  const needsAsking = ask !== undefined && (row.weight === 'asks' || grave);

  const run = (): void => {
    setAsking(false);
    setAsking2(false);
    onDo();
  };

  return (
    <li>
      <button
        type="button"
        className={cx(styles.row, grave && styles.grave, row.weight === 'asks' && styles.asks)}
        onClick={() => {
          feedback(grave ? 'open' : 'tap');
          if (needsAsking) setAsking(true);
          else onDo();
        }}
        data-testid={`den-do-${row.id}`}
      >
        <span className={styles.text}>
          <span className={styles.label}>{row.label}</span>
          {row.hint === undefined ? null : <span className={styles.hint}>{row.hint}</span>}
        </span>
      </button>

      {ask === undefined ? null : (
        <Modal
          open={asking}
          title={ask.title}
          onClose={() => {
            setAsking(false);
          }}
          actions={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setAsking(false);
                }}
                testId={`den-do-${row.id}-keep`}
              >
                {t('den.ask.keep')}
              </Button>
              <Button
                variant={grave ? 'danger' : 'primary'}
                onClick={() => {
                  if (grave && askAgain !== undefined) {
                    setAsking(false);
                    setAsking2(true);
                    return;
                  }
                  run();
                }}
                testId={`den-do-${row.id}-go`}
              >
                {t('den.ask.go')}
              </Button>
            </>
          }
          testId={`den-ask-${row.id}`}
        >
          {ask.body}
        </Modal>
      )}

      {askAgain === undefined ? null : (
        <Modal
          open={asking2}
          title={askAgain.title}
          onClose={() => {
            setAsking2(false);
          }}
          actions={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setAsking2(false);
                }}
                testId={`den-do-${row.id}-keep-2`}
              >
                {t('den.ask.keep')}
              </Button>
              <Button variant="danger" onClick={run} testId={`den-do-${row.id}-go-2`}>
                {askAgain.go}
              </Button>
            </>
          }
          testId={`den-ask-again-${row.id}`}
        >
          {askAgain.body}
        </Modal>
      )}
    </li>
  );
}

export interface ReadRowProps {
  readonly row: DenRow;
  readonly value: string;
}

/** Says something. Not touchable, and drawn so it does not look pressable. */
export function ReadRow({ row, value }: ReadRowProps): React.JSX.Element {
  return (
    <li className={cx(styles.row, styles.still)} data-testid={`den-read-${row.id}`}>
      <span className={styles.text}>
        <span className={styles.label}>{row.label}</span>
        {row.hint === undefined ? null : <span className={styles.hint}>{row.hint}</span>}
      </span>
      <span className={styles.value}>{value}</span>
    </li>
  );
}
