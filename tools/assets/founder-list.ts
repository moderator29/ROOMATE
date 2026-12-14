/**
 * Write the founder's list from the register.
 *
 *   pnpm assets:founder-list           writes docs/design/ASSET-FOUNDER-LIST.md
 *   pnpm assets:founder-list --check   exit 1 if the file is out of date
 *
 * Two sections: candidates whose download needs his account, and candidates
 * that cost money, with the price. `tools/guards/asset-register.test.ts`
 * runs the same comparison, so the document cannot drift from the register.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { founderListMarkdown } from '../../packages/shared/src/assetLists.ts';
import { readRegister, repoFile } from './register-file.ts';

export const FOUNDER_LIST_PATH = 'docs/design/ASSET-FOUNDER-LIST.md';

export async function founderListFile(): Promise<string> {
  const path = repoFile(FOUNDER_LIST_PATH);
  const config = await resolveConfig(path);
  return format(founderListMarkdown(readRegister().assets), { ...config, filepath: path });
}

if (process.argv[1]?.endsWith('founder-list.ts') === true) {
  const wanted = await founderListFile();
  const path = repoFile(FOUNDER_LIST_PATH);
  const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (process.argv.includes('--check')) {
    if (current !== wanted) {
      console.error(`${FOUNDER_LIST_PATH} is out of date. Run pnpm assets:founder-list.`);
      process.exit(1);
    }
    console.log(`${FOUNDER_LIST_PATH} is current.`);
  } else {
    writeFileSync(path, wanted);
    console.log(`${FOUNDER_LIST_PATH} written.`);
  }
}
