/**
 * Each shop good as its maker really builds it: width, depth and height in
 * metres, then triangles near the lens.
 *
 * Written by `pnpm goods:measure`. Do not edit by hand.
 */
export const GOODS_MEASURES: Readonly<
  Record<string, readonly [width: number, depth: number, height: number, triangles: number]>
> = {
  'mug-set': [0.238, 0.141, 0.1, 1600],
  'bowl-set': [0.174, 0.174, 0.104, 1728],
  'plate-set': [0.239, 0.239, 0.066, 1528],
  'glass-set': [0.169, 0.104, 0.12, 880],
  'kettle-fast': [0.23, 0.167, 0.207, 1834],
  'toaster-two': [0.284, 0.163, 0.17, 1456],
  'sauce-pan': [0.339, 0.167, 0.101, 1124],
  'cook-pot-big': [0.281, 0.218, 0.165, 1616],
  'frying-pan': [0.444, 0.253, 0.074, 944],
  'lunch-flask': [0.077, 0.078, 0.242, 924],
  'washing-up-liquid': [0.091, 0.055, 0.237, 1072],
  'surface-spray': [0.117, 0.053, 0.242, 1078],
  'bleach-bottle': [0.103, 0.068, 0.21, 636],
  'laundry-powder': [0.171, 0.076, 0.203, 326],
  'dish-sponges': [0.108, 0.073, 0.113, 1334],
  'candle-set': [0.158, 0.093, 0.132, 952],
  'reed-diffuser': [0.152, 0.074, 0.208, 732],
  'vase-tall': [0.122, 0.123, 0.264, 1586],
  'wall-clock-round': [0.26, 0.04, 0.26, 1156],
  'photo-frames': [0.277, 0.156, 0.169, 440],
  'framed-print': [0.3, 0.148, 0.399, 220],
  'bedside-lamp': [0.214, 0.195, 0.33, 1792],
  'storage-boxes': [0.3, 0.22, 0.272, 1420],
  'cushion-pair': [0.49, 0.273, 0.322, 1600],
  'towel-set': [0.275, 0.192, 0.148, 1896],
  'small-succulent': [0.104, 0.104, 0.092, 1296],
  'desk-cactus': [0.1, 0.1, 0.211, 1928],
  'herb-pots': [0.36, 0.123, 0.216, 1946],
  'plant-pot-clay': [0.153, 0.154, 0.135, 962],
  'watering-can': [0.363, 0.109, 0.206, 956],
  'bluetooth-speaker-small': [0.206, 0.082, 0.084, 1296],
  'desk-radio-fm': [0.272, 0.097, 0.291, 1462],
};
