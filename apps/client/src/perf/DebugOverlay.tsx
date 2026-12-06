/**
 * The developer read-out, behind `?debug=1` and nothing else.
 *
 * A player never sees this: without the flag the component is not rendered at
 * all, which is the rule in CLAUDE.md about debug text on a player screen.
 */

import { useEffect, useState } from 'react';
import { formatNumber } from '@roomate/content';
import { useNetStore } from '../net/store.ts';
import { debugEnabled, perfStats } from './stats.ts';
import './debug.css';

interface Reading {
  readonly fps: number;
  readonly dpr: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly where: string;
  /** How far back the camera is sitting, in metres. */
  readonly camera: string;
}

export function DebugOverlay(): React.JSX.Element | null {
  const enabled = debugEnabled();
  const ping = useNetStore((s) => s.ping);
  const players = useNetStore((s) => s.roommates.filter((mate) => mate.connected).length);
  const status = useNetStore((s) => s.status);
  const [reading, setReading] = useState<Reading>({
    fps: 0,
    dpr: 1,
    drawCalls: 0,
    triangles: 0,
    where: '0.0, 0.0',
    camera: 'room 0.0',
  });

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      setReading({
        fps: perfStats.fps,
        dpr: perfStats.dpr,
        drawCalls: perfStats.drawCalls,
        triangles: perfStats.triangles,
        where: `${perfStats.x.toFixed(1)}, ${perfStats.z.toFixed(1)}`,
        camera: `${perfStats.cameraLevel} ${perfStats.cameraDistance.toFixed(1)}`,
      });
    }, 500);
    return () => clearInterval(timer);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <dl className="debug-overlay" data-testid="debug-overlay">
      <div>
        <dt>fps</dt>
        <dd data-testid="debug-fps">{reading.fps}</dd>
      </div>
      <div>
        <dt>ping</dt>
        <dd data-testid="debug-ping">{ping} ms</dd>
      </div>
      <div>
        <dt>players</dt>
        <dd data-testid="debug-players">{players}</dd>
      </div>
      <div>
        <dt>draws</dt>
        <dd>{reading.drawCalls}</dd>
      </div>
      <div>
        <dt>tris</dt>
        <dd>{formatNumber(reading.triangles)}</dd>
      </div>
      <div>
        <dt>dpr</dt>
        <dd>{reading.dpr}</dd>
      </div>
      <div>
        <dt>at</dt>
        <dd data-testid="debug-position">{reading.where}</dd>
      </div>
      <div>
        <dt>cam</dt>
        <dd data-testid="debug-camera">{reading.camera} m</dd>
      </div>
      <div>
        <dt>net</dt>
        <dd data-testid="debug-net">{status}</dd>
      </div>
    </dl>
  );
}
