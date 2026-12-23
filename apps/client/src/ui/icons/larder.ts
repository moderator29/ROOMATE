/** Two things from a kitchen shelf that Lucide has no drawing of, on its own grid and in its own line. */

import { createLucideIcon } from 'lucide-react';
import { familyIcon } from './family.tsx';

export const Shaker = familyIcon(
  createLucideIcon('shaker', [
    [
      'path',
      { d: 'M8 8 6.4 19.6A1.2 1.2 0 0 0 7.6 21h8.8a1.2 1.2 0 0 0 1.2-1.4L16 8', key: 'jar' },
    ],
    ['path', { d: 'M7 8h10V6.5A3.5 3.5 0 0 0 13.5 3h-3A3.5 3.5 0 0 0 7 6.5Z', key: 'cap' }],
    ['path', { d: 'M10.5 5.6h.01', key: 'hole-left' }],
    ['path', { d: 'M13.5 5.6h.01', key: 'hole-right' }],
    ['path', { d: 'M7.2 14h9.6', key: 'fill' }],
  ]),
);

export const Loaf = familyIcon(
  createLucideIcon('loaf', [
    [
      'path',
      {
        d: 'M5 11.5A3.5 3.5 0 0 1 6 4.7h12a3.5 3.5 0 0 1 1 6.8V18a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18Z',
        key: 'crust',
      },
    ],
    ['path', { d: 'M9.5 9.5v6', key: 'cut-left' }],
    ['path', { d: 'M14.5 9.5v6', key: 'cut-right' }],
  ]),
);
