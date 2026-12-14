/** The viewer's controls: the four saved angles, zoom, wireframe and the scale reference. */

import { Grid3x3, Ruler, ZoomIn, ZoomOut } from 'lucide-react';
import { VIEW_LABELS, VIEW_NAMES, type ViewerSettings } from './ModelViewer.tsx';
import styles from './gallery.module.css';

export interface ViewerToolbarProps {
  readonly settings: ViewerSettings;
  readonly onChange: (settings: ViewerSettings) => void;
}

export function ViewerToolbar({ settings, onChange }: ViewerToolbarProps): React.JSX.Element {
  const step = (direction: -1 | 1): void => {
    onChange({ ...settings, zoom: { direction, nonce: settings.zoom.nonce + 1 } });
  };
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Viewer controls">
      <div className={styles.toolGroup}>
        {VIEW_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            className={styles.toolKey}
            aria-pressed={settings.view.name === name}
            onClick={() => {
              onChange({ ...settings, view: { name, nonce: settings.view.nonce + 1 } });
            }}
          >
            {VIEW_LABELS[name]}
          </button>
        ))}
      </div>
      <div className={styles.toolGroup}>
        <button
          type="button"
          className={styles.toolIcon}
          aria-label="Zoom in"
          onClick={() => {
            step(-1);
          }}
        >
          <ZoomIn size={20} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.toolIcon}
          aria-label="Zoom out"
          onClick={() => {
            step(1);
          }}
        >
          <ZoomOut size={20} aria-hidden />
        </button>
        <button
          type="button"
          className={styles.toolKey}
          aria-pressed={settings.wireframe}
          onClick={() => {
            onChange({ ...settings, wireframe: !settings.wireframe });
          }}
        >
          <Grid3x3 size={18} aria-hidden />
          Wireframe
        </button>
        <button
          type="button"
          className={styles.toolKey}
          aria-pressed={settings.scaleReference}
          onClick={() => {
            onChange({ ...settings, scaleReference: !settings.scaleReference });
          }}
        >
          <Ruler size={18} aria-hidden />
          Scale
        </button>
      </div>
    </div>
  );
}
