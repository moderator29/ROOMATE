/**
 * Loading lines, rotated while the flat assembles.
 *
 * Eight of them, so a slow connection does not repeat. Each one is a joke
 * about the world, never about the loading bar.
 */

import { type CopyGroup, type CopyList } from './types.js';

export const LOADING_LINES: CopyList = [
  { id: 'loading.1', text: 'Hiding the good snacks' },
  { id: 'loading.2', text: 'Counting whose turn it is' },
  { id: 'loading.3', text: 'Washing one mug, badly' },
  { id: 'loading.4', text: 'Losing the spare key again' },
  { id: 'loading.5', text: 'Arguing about the thermostat' },
  { id: 'loading.6', text: 'Pushing the bins behind the door' },
  { id: 'loading.7', text: 'Checking the rent calendar twice' },
  { id: 'loading.8', text: 'Waking the one on the sofa' },
];

export const LOADING_COPY = {
  joining: { id: 'loading.joining', text: 'Letting you in' },
  creatingFlat: { id: 'loading.creating', text: 'Opening a new flat' },
  savingCharacter: { id: 'loading.saving', text: 'Signing the tenancy' },
  loadingAssets: { id: 'loading.assets', text: 'Carrying the furniture up' },
  almostThere: { id: 'loading.almost', text: 'Nearly in' },
  slowConnection: {
    id: 'loading.slow',
    text: 'This is taking a while. Still trying.',
  },
} as const satisfies CopyGroup;
