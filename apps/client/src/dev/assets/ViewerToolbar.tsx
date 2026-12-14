/** The viewer's controls: the four saved angles, the wireframe and the scale reference. */

import { Grid3x3, Paintbrush, Ruler } from 'lucide-react';
import { Chip } from '../../ui/Chip.tsx';
import { IconButton } from '../../ui/IconButton.tsx';
import { VIEW_LABELS, VIEW_NAMES, type ViewerSettings } from './ModelViewer.tsx';
import styles from './gallery.module.css';

export interface ViewerToolbarProps {
  readonly settings: ViewerSettings;
  readonly onChange: (settings: ViewerSettings) => void;
}

export function ViewerToolbar({ settings, onChange }: ViewerToolbarProps): React.JSX.Element {
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Viewer controls">
      <div className={styles.toolGroup}>
        {VIEW_NAMES.map((name) => (
          <Chip
            key={name}
            selected={settings.view.name === name}
            testId={`view-${name}`}
            onClick={() => {
              onChange({ ...settings, view: { name, nonce: settings.view.nonce + 1 } });
            }}
          >
            {VIEW_LABELS[name]}
          </Chip>
        ))}
      </div>
      <div className={styles.toolGroup}>
        <IconButton
          icon={<Grid3x3 aria-hidden />}
          label={settings.wireframe ? 'Wireframe on' : 'Wireframe off'}
          tone={settings.wireframe ? 'gold' : 'plain'}
          testId="toggle-wireframe"
          onClick={() => {
            onChange({ ...settings, wireframe: !settings.wireframe });
          }}
        />
        <IconButton
          icon={<Ruler aria-hidden />}
          label={settings.scaleReference ? 'Scale reference on' : 'Scale reference off'}
          tone={settings.scaleReference ? 'gold' : 'plain'}
          testId="toggle-scale"
          onClick={() => {
            onChange({ ...settings, scaleReference: !settings.scaleReference });
          }}
        />
        <IconButton
          icon={<Paintbrush aria-hidden />}
          label={settings.materialPass ? 'Material pass on' : 'Material pass off'}
          tone={settings.materialPass ? 'gold' : 'plain'}
          testId="toggle-material-pass"
          onClick={() => {
            onChange({ ...settings, materialPass: !settings.materialPass });
          }}
        />
      </div>
    </div>
  );
}
