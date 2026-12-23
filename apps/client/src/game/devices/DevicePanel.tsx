/**
 * The devices in the room the raccoon is standing in, and how it feels.
 *
 * One chip on the right edge under the top row while he stands at the fan or
 * the AC, saying how the room feels.
 * A tap opens a row per device in this room (a fan's speed, the AC's power
 * and degrees); another tap, or the next room, puts them away, so the room
 * itself is what the player sees. It is the working control until Lane 4's radial on
 * the object's tag replaces it (`docs/design/HOMES.md` §15); both send the
 * same intent, `setDevice`, and the flat decides.
 *
 * Silent, like every control: the AC beeps from the wall, not from here.
 */

import { useState } from 'react';
import { ChevronDown, Fan, Minus, Plus, Power, Snowflake } from '../../ui/icons/index.ts';
import { COMFORT_WORD, DEVICES, HOME_COMFORT, t } from '@roomate/content';
import type { DeviceState } from '@roomate/sim';
import { feedback } from '../../ui/feedback.ts';
import { cx } from '../../ui/cx.ts';
import { useGameStore } from '../store.ts';
import type { GameApi } from '../types.ts';
import styles from './devicePanel.module.css';

export interface DevicePanelProps {
  readonly game: Pick<GameApi, 'setDevice'>;
}

export function DevicePanel({ game }: DevicePanelProps): React.JSX.Element | null {
  const roomId = useGameStore((s) => s.roomId);
  const devices = useGameStore((s) => s.devices);
  const climate = useGameStore((s) => s.climate);
  const near = useGameStore((s) => s.deviceNear);
  /* Open for one room only: walking out of it closes the rows. */
  const [openRoom, setOpenRoom] = useState<string | null>(null);
  if (roomId === null) return null;
  const here = devices.filter((d) => d.room === roomId && d.kind !== 'tv');
  /* Offered where the fan or the AC is, and nowhere else. */
  if (here.length === 0 || !near) return null;
  const air = climate.find((c) => c.room === roomId);
  const open = openRoom === roomId;

  return (
    <div
      className={styles.plate}
      data-testid="device-panel"
      data-room={roomId}
      data-hud-rest="aside"
      data-due="phone"
    >
      <button
        type="button"
        className={cx(styles.comfort, air !== undefined && styles[air.band])}
        aria-label={t(open ? 'hud.devices.close' : 'hud.devices.open')}
        aria-expanded={open}
        data-testid="comfort-word"
        data-band={air?.band}
        data-felt={air?.feltC.toFixed(1)}
        onClick={() => {
          setOpenRoom(open ? null : roomId);
        }}
      >
        <Fan size={16} aria-hidden />
        {air === undefined ? null : COMFORT_WORD[air.band]}
        <ChevronDown size={16} className={cx(styles.turn, open && styles.turned)} aria-hidden />
      </button>
      {(open ? here : []).map((device) =>
        device.kind === 'ac-split' ? (
          <AcRow key={device.objectId} device={device} game={game} />
        ) : (
          <FanRow key={device.objectId} device={device} game={game} />
        ),
      )}
    </div>
  );
}

interface RowProps {
  readonly device: DeviceState;
  readonly game: Pick<GameApi, 'setDevice'>;
}

function FanRow({ device, game }: RowProps): React.JSX.Element {
  const top = DEVICES[device.kind].settings.length - 1;
  const on = device.setting > 0;
  const set = (setting: number): void => {
    feedback('select');
    game.setDevice(device.objectId, setting);
  };
  return (
    <div
      className={styles.row}
      data-testid={`device-${device.objectId}`}
      data-setting={device.setting}
    >
      <span className={cx(styles.icon, on && styles.running)}>
        <Fan size={18} strokeWidth={2.6} aria-hidden />
      </span>
      <button
        type="button"
        className={styles.key}
        aria-label="Fan slower"
        disabled={device.setting === 0}
        onClick={() => {
          set(device.setting - 1);
        }}
      >
        <Minus size={16} strokeWidth={3} aria-hidden />
      </button>
      <span className={styles.value}>{on ? `Fan ${String(device.setting)}` : 'Fan off'}</span>
      <button
        type="button"
        className={styles.key}
        aria-label="Fan faster"
        data-testid={`device-${device.objectId}-up`}
        disabled={device.setting === top}
        onClick={() => {
          set(device.setting + 1);
        }}
      >
        <Plus size={16} strokeWidth={3} aria-hidden />
      </button>
    </div>
  );
}

function AcRow({ device, game }: RowProps): React.JSX.Element {
  const on = device.setting > 0;
  const send = (setting: number, targetC: number): void => {
    feedback('select');
    game.setDevice(device.objectId, setting, targetC);
  };
  return (
    <div
      className={styles.row}
      data-testid={`device-${device.objectId}`}
      data-setting={device.setting}
    >
      <button
        type="button"
        className={cx(styles.key, styles.power, on && styles.powerOn)}
        aria-label={on ? 'Turn the AC off' : 'Turn the AC on'}
        aria-pressed={on}
        data-testid={`device-${device.objectId}-power`}
        onClick={() => {
          send(on ? 0 : 1, device.targetC);
        }}
      >
        <Power size={16} strokeWidth={3} aria-hidden />
      </button>
      <button
        type="button"
        className={styles.key}
        aria-label="AC cooler"
        data-testid={`device-${device.objectId}-down`}
        disabled={!on || device.targetC <= HOME_COMFORT.acMinC}
        onClick={() => {
          send(1, device.targetC - 1);
        }}
      >
        <Minus size={16} strokeWidth={3} aria-hidden />
      </button>
      <span className={cx(styles.value, !on && styles.dim)}>
        <Snowflake size={14} strokeWidth={2.6} aria-hidden />
        {on ? `${String(device.targetC)}°` : 'AC off'}
      </span>
      <button
        type="button"
        className={styles.key}
        aria-label="AC warmer"
        disabled={!on || device.targetC >= HOME_COMFORT.acMaxC}
        onClick={() => {
          send(1, device.targetC + 1);
        }}
      >
        <Plus size={16} strokeWidth={3} aria-hidden />
      </button>
    </div>
  );
}
