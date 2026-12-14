/** A command line to copy. The page never runs it: the register moves through the tools. */

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '../../ui/IconButton.tsx';
import styles from './gallery.module.css';

export function Command({ text }: { readonly text: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const copy = (): void => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    });
  };
  return (
    <div className={styles.command}>
      <code>{text}</code>
      <IconButton
        icon={copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        label={copied ? 'Copied' : 'Copy the command'}
        tone={copied ? 'gold' : 'plain'}
        onClick={copy}
      />
    </div>
  );
}
