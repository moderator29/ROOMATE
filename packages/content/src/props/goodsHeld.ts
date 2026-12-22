/**
 * Where a paw takes each shop good and the solid its fingers stop at, read off
 * the drawn models. Written by `pnpm goods:measure`. Do not edit by hand.
 */

import type { GoodsHeld } from './goodsHold.js';

export const GOODS_HELD: Readonly<Record<string, GoodsHeld>> = {
  'mug-set': {
    take: { by: 'two-paw', at: [0, 0.04, 0] },
    solid: { kind: 'block', size: [0.238, 0.1, 0.141], at: [0, 0, 0] },
  },
  'bowl-set': {
    take: { by: 'two-paw', at: [0, 0.042, 0] },
    solid: { kind: 'block', size: [0.174, 0.104, 0.174], at: [0, 0, 0] },
  },
  'plate-set': {
    take: { by: 'two-paw', at: [0, 0.027, 0] },
    solid: { kind: 'block', size: [0.239, 0.066, 0.239], at: [0, 0, 0] },
  },
  'glass-set': {
    take: { by: 'two-paw', at: [0, 0.048, 0] },
    solid: { kind: 'block', size: [0.169, 0.12, 0.104], at: [0, 0, 0] },
  },
  'kettle-fast': {
    take: { by: 'fisted', at: [0.072, 0.128, 0], height: 0.128 },
    solid: { kind: 'block', size: [0.086, 0.135, 0.026], at: [0.072, 0.066, 0] },
  },
  'toaster-two': {
    take: { by: 'two-paw', at: [0, 0.068, 0] },
    solid: { kind: 'block', size: [0.284, 0.17, 0.163], at: [0, 0, 0] },
  },
  'sauce-pan': {
    take: { by: 'byHandle', at: [0.112, 0.101, 0], along: 'x', back: 0.112, top: 0.101 },
    solid: { kind: 'block', size: [0.115, 0.03, 0.026], at: [0.112, 0.071, 0] },
  },
  'cook-pot-big': {
    take: { by: 'two-paw', at: [0, 0.066, 0] },
    solid: { kind: 'block', size: [0.281, 0.165, 0.218], at: [0, 0, 0] },
  },
  'frying-pan': {
    take: { by: 'byHandle', at: [0.149, 0.074, 0], along: 'x', back: 0.149, top: 0.074 },
    solid: { kind: 'block', size: [0.146, 0.035, 0.026], at: [0.149, 0.04, 0] },
  },
  'lunch-flask': {
    take: { by: 'wrapped', at: [0, 0.121, 0], radius: 0.039, height: 0.121 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.035],
        [0.012, 0.039],
        [0.157, 0.039],
        [0.169, 0.038],
        [0.181, 0.032],
        [0.236, 0.032],
        [0.242, 0.029],
      ],
    },
  },
  'washing-up-liquid': {
    take: { by: 'wrapped', at: [0, 0.119, 0], radius: 0.026, height: 0.119 },
    solid: { kind: 'block', size: [0.091, 0.149, 0.055], at: [0, 0.044, 0] },
  },
  'surface-spray': {
    take: { by: 'byHandle', at: [-0.002, 0.242, 0], along: 'x', back: -0.002, top: 0.242 },
    solid: { kind: 'block', size: [0.094, 0.046, 0.03], at: [-0.002, 0.196, 0] },
  },
  'bleach-bottle': {
    take: { by: 'wrapped', at: [0, 0.105, 0], radius: 0.034, height: 0.105 },
    solid: { kind: 'block', size: [0.103, 0.148, 0.068], at: [0, 0.031, 0] },
  },
  'laundry-powder': {
    take: { by: 'two-paw', at: [0, 0.081, 0] },
    solid: { kind: 'block', size: [0.171, 0.203, 0.076], at: [0, 0, 0] },
  },
  'dish-sponges': {
    take: { by: 'pinched', at: [0, 0.058, 0], back: 0, thick: 0.072, thin: 'z' },
    solid: { kind: 'block', size: [0.083, 0.085, 0.072], at: [0, 0.016, 0] },
  },
  'candle-set': {
    take: { by: 'two-paw', at: [0, 0.053, 0] },
    solid: { kind: 'block', size: [0.158, 0.132, 0.093], at: [0, 0, 0] },
  },
  'reed-diffuser': {
    take: { by: 'wrapped', at: [-0.002, 0.035, 0], radius: 0.037, height: 0.035 },
    solid: { kind: 'block', size: [0.078, 0.11, 0.074], at: [-0.002, 0, 0] },
  },
  'vase-tall': {
    take: { by: 'wrapped', at: [0, 0.132, 0], radius: 0.061, height: 0.132 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.033],
        [0.102, 0.061],
        [0.132, 0.061],
        [0.15, 0.057],
        [0.234, 0.029],
        [0.24, 0.029],
        [0.258, 0.034],
        [0.264, 0.034],
      ],
    },
  },
  'wall-clock-round': {
    take: { by: 'two-paw', at: [0, 0.104, 0] },
    solid: { kind: 'block', size: [0.26, 0.26, 0.04], at: [0, 0, 0] },
  },
  'photo-frames': {
    take: { by: 'pinched', at: [0, 0.081, -0.003], back: -0.003, thick: 0.074, thin: 'z' },
    solid: { kind: 'block', size: [0.079, 0.075, 0.074], at: [0, 0.044, -0.003] },
  },
  'framed-print': {
    take: { by: 'two-paw', at: [0, 0.16, 0] },
    solid: { kind: 'block', size: [0.3, 0.399, 0.148], at: [0, 0, 0] },
  },
  'bedside-lamp': {
    take: { by: 'fisted', at: [-0.014, 0.19, 0.005], height: 0.19 },
    solid: { kind: 'block', size: [0.032, 0.056, 0.032], at: [-0.014, 0.168, 0.005] },
  },
  'storage-boxes': {
    take: { by: 'two-paw', at: [0, 0.109, 0] },
    solid: { kind: 'block', size: [0.3, 0.272, 0.22], at: [0, 0, 0] },
  },
  'cushion-pair': {
    take: { by: 'two-paw', at: [0, 0.129, 0] },
    solid: { kind: 'block', size: [0.49, 0.322, 0.273], at: [0, 0, 0] },
  },
  'towel-set': {
    take: { by: 'two-paw', at: [0, 0.059, 0] },
    solid: { kind: 'block', size: [0.275, 0.148, 0.192], at: [0, 0, 0] },
  },
  'small-succulent': {
    take: { by: 'wrapped', at: [0, 0.046, 0], radius: 0.05, height: 0.046 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.042],
        [0.043, 0.049],
        [0.049, 0.052],
        [0.062, 0.052],
        [0.068, 0.046],
        [0.074, 0.051],
        [0.08, 0.033],
        [0.086, 0.035],
        [0.092, 0.035],
      ],
    },
  },
  'desk-cactus': {
    take: { by: 'wrapped', at: [0.007, 0.105, 0], radius: 0.029, height: 0.105 },
    solid: { kind: 'block', size: [0.1, 0.148, 0.1], at: [0, 0.03, 0] },
  },
  'herb-pots': {
    take: { by: 'two-paw', at: [0, 0.086, 0] },
    solid: { kind: 'block', size: [0.36, 0.216, 0.12], at: [0, 0, 0] },
  },
  'plant-pot-clay': {
    take: { by: 'two-paw', at: [0, 0.054, 0] },
    solid: { kind: 'block', size: [0.153, 0.135, 0.154], at: [0, 0, 0] },
  },
  'watering-can': {
    take: { by: 'fisted', at: [0.13, 0.113, 0], height: 0.113 },
    solid: { kind: 'block', size: [0.104, 0.146, 0.024], at: [0.13, 0.041, 0] },
  },
  'bluetooth-speaker-small': {
    take: { by: 'two-paw', at: [0, 0.034, 0] },
    solid: { kind: 'block', size: [0.206, 0.084, 0.082], at: [0, 0, 0] },
  },
  'desk-radio-fm': {
    take: { by: 'byHandle', at: [-0.016, 0.178, -0.006], along: 'x', back: -0.016, top: 0.178 },
    solid: { kind: 'block', size: [0.145, 0.036, 0.009], at: [-0.016, 0.142, -0.006] },
  },
  'good-soap-bar': {
    take: { by: 'pinched', at: [0, 0.027, 0], back: 0, thick: 0.054, thin: 'y' },
    solid: { kind: 'block', size: [0.084, 0.054, 0.084], at: [0, 0, 0] },
  },
  'shower-gel': {
    take: { by: 'wrapped', at: [0, 0.107, 0], radius: 0.03, height: 0.107 },
    solid: { kind: 'block', size: [0.099, 0.149, 0.062], at: [0, 0.032, 0] },
  },
  'shampoo-bottle': {
    take: { by: 'wrapped', at: [0, 0.105, 0], radius: 0.034, height: 0.105 },
    solid: { kind: 'block', size: [0.085, 0.148, 0.069], at: [0, 0.031, 0] },
  },
  'conditioner-bottle': {
    take: { by: 'wrapped', at: [0, 0.105, 0], radius: 0.028, height: 0.105 },
    solid: { kind: 'block', size: [0.087, 0.149, 0.061], at: [0, 0.031, 0] },
  },
  'hair-oil': {
    take: { by: 'pinched', at: [0, 0.087, 0], back: 0, thick: 0.066, thin: 'x' },
    solid: { kind: 'block', size: [0.066, 0.075, 0.067], at: [0, 0.049, 0] },
  },
  'body-lotion': {
    take: { by: 'wrapped', at: [0, 0.109, 0], radius: 0.043, height: 0.109 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.041],
        [0.139, 0.043],
        [0.151, 0.04],
        [0.157, 0.034],
        [0.163, 0.03],
        [0.175, 0.017],
        [0.187, 0.017],
        [0.193, 0.015],
        [0.199, 0.005],
        [0.205, 0.037],
        [0.218, 0.037],
      ],
    },
  },
  'face-wash': {
    take: { by: 'wrapped', at: [0, 0.096, 0.001], radius: 0.023, height: 0.096 },
    solid: { kind: 'block', size: [0.08, 0.149, 0.06], at: [0, 0.021, 0] },
  },
  'moisturiser-pot': {
    take: { by: 'pinched', at: [0, 0.034, 0], back: 0, thick: 0.067, thin: 'y' },
    solid: { kind: 'block', size: [0.088, 0.067, 0.089], at: [0, 0, 0] },
  },
  'sun-cream': {
    take: { by: 'wrapped', at: [0, 0.09, 0], radius: 0.027, height: 0.09 },
    solid: { kind: 'block', size: [0.107, 0.148, 0.054], at: [0, 0.017, 0] },
  },
  'lip-balm': {
    take: { by: 'pinched', at: [0, 0.048, 0], back: 0, thick: 0.051, thin: 'z' },
    solid: { kind: 'block', size: [0.08, 0.084, 0.051], at: [0, 0.006, 0] },
  },
  'toothbrush-set': {
    take: { by: 'wrapped', at: [-0.004, 0.045, 0.001], radius: 0.039, height: 0.045 },
    solid: { kind: 'block', size: [0.085, 0.12, 0.082], at: [-0.003, 0, 0] },
  },
  'toothpaste-tube': {
    take: { by: 'pinched', at: [0.002, 0.024, 0], back: 0, thick: 0.044, thin: 'y' },
    solid: { kind: 'block', size: [0.083, 0.044, 0.057], at: [0.002, 0.002, 0] },
  },
  'deodorant-stick': {
    take: { by: 'wrapped', at: [0, 0.075, 0], radius: 0.023, height: 0.075 },
    solid: { kind: 'block', size: [0.076, 0.149, 0.046], at: [0, 0, 0] },
  },
  'hair-brush': {
    take: { by: 'byHandle', at: [0, 0.024, 0.051], along: 'z', back: 0.051, top: 0.024 },
    solid: { kind: 'block', size: [0.022, 0.022, 0.12], at: [0, 0.001, 0.051] },
  },
  'hair-comb': {
    take: { by: 'pinched', at: [0, 0.028, 0], back: 0, thick: 0.034, thin: 'z' },
    solid: { kind: 'block', size: [0.09, 0.056, 0.034], at: [0, 0, 0] },
  },
  'nail-clippers': {
    take: { by: 'pinched', at: [0, 0.023, 0.001], back: 0.001, thick: 0.022, thin: 'x' },
    solid: { kind: 'block', size: [0.022, 0.045, 0.088], at: [0, 0, 0.001] },
  },
  'razor-pack': {
    take: { by: 'pinched', at: [0, 0.103, 0], back: 0, thick: 0.027, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.088, 0.027], at: [0, 0.06, 0] },
  },
  'shaving-cream': {
    take: { by: 'wrapped', at: [0, 0.096, 0], radius: 0.031, height: 0.096 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.03],
        [0.006, 0.031],
        [0.03, 0.03],
        [0.114, 0.031],
        [0.138, 0.029],
        [0.15, 0.024],
        [0.156, 0.022],
        [0.18, 0.021],
        [0.186, 0.019],
        [0.192, 0.015],
      ],
    },
  },
  'perfume-bottle': {
    take: { by: 'wrapped', at: [0, 0.069, -0.001], radius: 0.017, height: 0.069 },
    solid: { kind: 'block', size: [0.08, 0.138, 0.035], at: [0, 0, 0] },
  },
  'make-up-kit': {
    take: { by: 'onPalm', at: [0, 0, 0], back: 0 },
    solid: { kind: 'block', size: [0.207, 0.113, 0.14], at: [0, 0, 0] },
  },
  'hand-mirror': {
    take: { by: 'fisted', at: [0, 0.053, 0.019], height: 0.053 },
    solid: { kind: 'block', size: [0.024, 0.105, 0.043], at: [0, 0.001, 0.019] },
  },
  'hair-ties': {
    take: { by: 'pinched', at: [0, 0.065, -0.002], back: -0.002, thick: 0.015, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.015], at: [0, 0.021, -0.002] },
  },
  'cotton-pads': {
    take: { by: 'wrapped', at: [0, 0.084, 0], radius: 0.039, height: 0.084 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.034],
        [0.006, 0.037],
        [0.018, 0.036],
        [0.024, 0.038],
        [0.114, 0.039],
        [0.12, 0.037],
        [0.126, 0.037],
        [0.132, 0.034],
        [0.138, 0.038],
        [0.144, 0.038],
        [0.15, 0.034],
        [0.156, 0.013],
        [0.168, 0.011],
      ],
    },
  },
  'face-towel': {
    take: { by: 'two-paw', at: [0, 0.032, 0] },
    solid: { kind: 'block', size: [0.173, 0.081, 0.135], at: [0, 0, 0] },
  },
  'paper-lantern': {
    take: { by: 'two-paw', at: [0, 0.12, 0] },
    solid: { kind: 'block', size: [0.254, 0.3, 0.255], at: [0, 0, 0] },
  },
  'string-lights': {
    take: { by: 'two-paw', at: [0, 0.024, 0] },
    solid: { kind: 'block', size: [0.237, 0.061, 0.188], at: [0, 0, 0] },
  },
  'warm-bulb-pack': {
    take: { by: 'pinched', at: [0, 0.081, -0.001], back: -0.001, thick: 0.06, thin: 'y' },
    solid: { kind: 'block', size: [0.085, 0.06, 0.078], at: [0, 0.05, -0.001] },
  },
  'wall-poster-art': {
    take: { by: 'pinched', at: [0, 0.21, -0.003], back: -0.003, thick: 0.021, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.089, 0.021], at: [0, 0.165, -0.003] },
  },
  'throw-blanket': {
    take: { by: 'two-paw', at: [0, 0.042, 0] },
    solid: { kind: 'block', size: [0.32, 0.105, 0.239], at: [0, 0, 0] },
  },
  'curtains-pair': {
    take: { by: 'two-paw', at: [0, 0.159, 0] },
    solid: { kind: 'block', size: [0.46, 0.399, 0.12], at: [0, 0, 0] },
  },
  'blackout-blind': {
    take: { by: 'two-paw', at: [0, 0.096, 0] },
    solid: { kind: 'block', size: [0.33, 0.24, 0.09], at: [0, 0, 0] },
  },
  'fruit-bowl': {
    take: { by: 'two-paw', at: [0, 0.039, 0] },
    solid: { kind: 'block', size: [0.248, 0.096, 0.25], at: [0, 0, 0] },
  },
  'coat-hooks': {
    take: { by: 'two-paw', at: [0, 0.06, 0] },
    solid: { kind: 'block', size: [0.36, 0.149, 0.108], at: [0, 0, 0] },
  },
  'wastepaper-bin': {
    take: { by: 'two-paw', at: [0, 0.104, 0] },
    solid: { kind: 'block', size: [0.225, 0.26, 0.225], at: [0, 0, 0] },
  },
  'bathroom-set': {
    take: { by: 'two-paw', at: [0, 0.065, 0] },
    solid: { kind: 'block', size: [0.25, 0.163, 0.095], at: [0, 0, 0] },
  },
  'shower-curtain': {
    take: { by: 'two-paw', at: [0, 0.157, 0] },
    solid: { kind: 'block', size: [0.37, 0.392, 0.12], at: [0, 0, 0] },
  },
  'bath-mat': {
    take: { by: 'two-paw', at: [0, 0.041, 0] },
    solid: { kind: 'block', size: [0.31, 0.102, 0.182], at: [0, 0, 0] },
  },
  'ironing-board': {
    take: { by: 'two-paw', at: [0, 0.229, 0] },
    solid: { kind: 'block', size: [0.96, 0.573, 0.252], at: [0, 0, 0] },
  },
  'drying-rack': {
    take: { by: 'two-paw', at: [0, 0.186, 0] },
    solid: { kind: 'block', size: [0.695, 0.466, 0.421], at: [0, 0, 0] },
  },
  'door-stop': {
    take: { by: 'pinched', at: [0.003, 0.051, 0], back: 0, thick: 0.055, thin: 'y' },
    solid: { kind: 'block', size: [0.079, 0.055, 0.061], at: [0.003, 0.023, 0] },
  },
  'floor-lamp': {
    take: { by: 'two-paw', at: [0, 0.376, 0] },
    solid: { kind: 'block', size: [0.302, 0.941, 0.304], at: [0, 0, 0] },
  },
  'non-stick-pan': {
    take: { by: 'fisted', at: [0, 0.32, -0.026], height: 0.32 },
    solid: { kind: 'block', size: [0.03, 0.142, 0.048], at: [0, 0.246, -0.026] },
  },
  'baking-tray': {
    take: { by: 'two-paw', at: [0, 0.095, 0] },
    solid: { kind: 'block', size: [0.34, 0.238, 0.104], at: [0, 0, 0] },
  },
  'mixing-bowl': {
    take: { by: 'two-paw', at: [0, 0.072, 0] },
    solid: { kind: 'block', size: [0.267, 0.18, 0.255], at: [0, 0, 0] },
  },
  'chopping-board': {
    take: { by: 'pinched', at: [-0.001, 0.14, 0.003], back: 0.003, thick: 0.056, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.056], at: [-0.001, 0.096, 0.003] },
  },
  'kitchen-knife': {
    take: { by: 'pinched', at: [0, 0.149, 0], back: 0, thick: 0.034, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.089, 0.034], at: [0, 0.104, 0] },
  },
  'knife-block': {
    take: { by: 'two-paw', at: [0, 0.097, 0] },
    solid: { kind: 'block', size: [0.11, 0.241, 0.166], at: [0, 0, 0] },
  },
  'wooden-spoons': {
    take: { by: 'wrapped', at: [-0.004, 0.05, 0.002], radius: 0.052, height: 0.05 },
    solid: { kind: 'block', size: [0.111, 0.125, 0.112], at: [-0.004, 0, 0.002] },
  },
  'spatula-set': {
    take: { by: 'wrapped', at: [0, 0.05, 0], radius: 0.052, height: 0.05 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.049],
        [0.103, 0.055],
        [0.109, 0.056],
        [0.115, 0.054],
        [0.133, 0.055],
        [0.139, 0.045],
        [0.188, 0.056],
        [0.194, 0.073],
        [0.206, 0.078],
        [0.242, 0.091],
        [0.273, 0.09],
        [0.279, 0.078],
        [0.285, 0.06],
        [0.291, 0.059],
      ],
    },
  },
  'can-opener': {
    take: { by: 'byHandle', at: [-0.022, 0.019, 0.034], along: 'z', back: 0.034, top: 0.019 },
    solid: { kind: 'block', size: [0.029, 0.018, 0.11], at: [-0.022, 0.001, 0.034] },
  },
  'peeler-tool': {
    take: { by: 'byHandle', at: [0.005, 0.025, 0.03], along: 'z', back: 0.03, top: 0.025 },
    solid: { kind: 'block', size: [0.049, 0.025, 0.089], at: [0.005, 0, 0.03] },
  },
  'grater-box': {
    take: { by: 'byHandle', at: [0, 0.236, 0], along: 'x', back: 0, top: 0.236 },
    solid: { kind: 'block', size: [0.077, 0.046, 0.017], at: [0, 0.19, 0] },
  },
  'sieve-mesh': {
    take: { by: 'fisted', at: [0, 0.26, -0.044], height: 0.26 },
    solid: { kind: 'block', size: [0.028, 0.093, 0.05], at: [0, 0.208, -0.044] },
  },
  'colander-plastic': {
    take: { by: 'two-paw', at: [0, 0.044, 0] },
    solid: { kind: 'block', size: [0.323, 0.109, 0.243], at: [0, 0, 0] },
  },
  'measuring-jug': {
    take: { by: 'fisted', at: [0.067, 0.087, 0], height: 0.087 },
    solid: { kind: 'block', size: [0.064, 0.116, 0.017], at: [0.067, 0.03, 0] },
  },
  'kitchen-scales': {
    take: { by: 'two-paw', at: [0, 0.047, 0] },
    solid: { kind: 'block', size: [0.19, 0.118, 0.205], at: [0, 0, 0] },
  },
  'cutlery-set': {
    take: { by: 'two-paw', at: [0, 0.014, 0] },
    solid: { kind: 'block', size: [0.2, 0.034, 0.24], at: [0, 0, 0] },
  },
  'food-containers': {
    take: { by: 'two-paw', at: [0, 0.089, 0] },
    solid: { kind: 'block', size: [0.297, 0.222, 0.148], at: [0, 0, 0] },
  },
  'water-filter-jug': {
    take: { by: 'fisted', at: [0.099, 0.133, 0], height: 0.133 },
    solid: { kind: 'block', size: [0.033, 0.147, 0.019], at: [0.099, 0.06, 0] },
  },
  'bin-liners': {
    take: { by: 'wrapped', at: [0, 0.085, 0], radius: 0.042, height: 0.085 },
    solid: { kind: 'block', size: [0.123, 0.149, 0.084], at: [0, 0.011, 0] },
  },
  'foil-roll': {
    take: { by: 'two-paw', at: [0, 0.041, 0] },
    solid: { kind: 'block', size: [0.32, 0.103, 0.078], at: [0, 0, 0] },
  },
  'tea-towels': {
    take: { by: 'two-paw', at: [0, 0.031, 0] },
    solid: { kind: 'block', size: [0.207, 0.078, 0.159], at: [0, 0, 0] },
  },
  'single-duvet': {
    take: { by: 'two-paw', at: [0, 0.076, 0] },
    solid: { kind: 'block', size: [0.365, 0.189, 0.252], at: [0, 0, 0] },
  },
  'double-duvet': {
    take: { by: 'two-paw', at: [0, 0.104, 0] },
    solid: { kind: 'block', size: [0.426, 0.261, 0.282], at: [0, 0, 0] },
  },
  'duvet-cover': {
    take: { by: 'two-paw', at: [0, 0.038, 0] },
    solid: { kind: 'block', size: [0.284, 0.096, 0.225], at: [0, 0, 0] },
  },
  'fitted-sheet': {
    take: { by: 'two-paw', at: [0, 0.064, 0] },
    solid: { kind: 'block', size: [0.281, 0.161, 0.223], at: [0, 0, 0] },
  },
  'pillow-pair': {
    take: { by: 'two-paw', at: [0, 0.086, 0] },
    solid: { kind: 'block', size: [0.413, 0.216, 0.268], at: [0, 0, 0] },
  },
  'pillow-good': {
    take: { by: 'two-paw', at: [0, 0.083, 0] },
    solid: { kind: 'block', size: [0.412, 0.209, 0.277], at: [0, 0, 0] },
  },
  'pillow-cases': {
    take: { by: 'two-paw', at: [0, 0.026, 0] },
    solid: { kind: 'block', size: [0.283, 0.066, 0.225], at: [0, 0, 0] },
  },
  'wool-blanket': {
    take: { by: 'byHandle', at: [0, 0.187, -0.001], along: 'x', back: 0, top: 0.187 },
    solid: { kind: 'block', size: [0.13, 0.042, 0.013], at: [0, 0.145, -0.001] },
  },
  'mattress-topper': {
    take: { by: 'two-paw', at: [0, 0.081, 0] },
    solid: { kind: 'block', size: [0.368, 0.203, 0.204], at: [0, 0, 0] },
  },
  'spare-bedding': {
    take: { by: 'two-paw', at: [0, 0.085, 0] },
    solid: { kind: 'block', size: [0.284, 0.212, 0.225], at: [0, 0, 0] },
  },
  'sleep-mask': {
    take: { by: 'pinched', at: [0, 0.087, -0.001], back: -0.001, thick: 0.063, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.086, 0.063], at: [0, 0.044, -0.001] },
  },
  'hot-bottle': {
    take: { by: 'two-paw', at: [0, 0.101, 0] },
    solid: { kind: 'block', size: [0.164, 0.252, 0.081], at: [0, 0, 0] },
  },
  'bean-bag': {
    take: { by: 'two-paw', at: [0, 0.144, 0] },
    solid: { kind: 'block', size: [0.63, 0.359, 0.621], at: [0, 0, 0] },
  },
  'floor-cushion-big': {
    take: { by: 'two-paw', at: [0, 0.089, 0] },
    solid: { kind: 'block', size: [0.524, 0.223, 0.524], at: [0, 0, 0] },
  },
  'tall-palm': {
    take: { by: 'two-paw', at: [0, 0.412, 0] },
    solid: { kind: 'block', size: [0.887, 1.031, 0.918], at: [0, 0, 0] },
  },
  'hanging-plant': {
    take: { by: 'two-paw', at: [0, 0.172, 0] },
    solid: { kind: 'block', size: [0.235, 0.429, 0.231], at: [0, 0, 0] },
  },
  'flowering-plant': {
    take: { by: 'two-paw', at: [0, 0.101, 0] },
    solid: { kind: 'block', size: [0.169, 0.253, 0.173], at: [0, 0, 0] },
  },
  'bonsai-tree': {
    take: { by: 'two-paw', at: [0, 0.098, 0] },
    solid: { kind: 'block', size: [0.249, 0.246, 0.125], at: [0, 0, 0] },
  },
  'plant-pot-set': {
    take: { by: 'two-paw', at: [0, 0.056, 0] },
    solid: { kind: 'block', size: [0.275, 0.14, 0.218], at: [0, 0, 0] },
  },
  'potting-soil': {
    take: { by: 'two-paw', at: [0, 0.118, 0] },
    solid: { kind: 'block', size: [0.252, 0.294, 0.195], at: [0, 0, 0] },
  },
  'plant-food': {
    take: { by: 'wrapped', at: [0, 0.104, 0], radius: 0.039, height: 0.104 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.035],
        [0.018, 0.037],
        [0.106, 0.039],
        [0.124, 0.034],
        [0.136, 0.027],
        [0.142, 0.021],
        [0.148, 0.016],
        [0.154, 0.019],
        [0.177, 0.019],
        [0.183, 0.01],
        [0.189, 0.006],
        [0.207, 0.004],
      ],
    },
  },
  'window-box': {
    take: { by: 'two-paw', at: [0, 0.085, 0] },
    solid: { kind: 'block', size: [0.468, 0.212, 0.213], at: [0, 0, 0] },
  },
  'mop-and-bucket': {
    take: { by: 'fisted', at: [0.097, 0.55, -0.073], height: 0.55 },
    solid: { kind: 'block', size: [0.052, 0.145, 0.042], at: [0.097, 0.477, -0.073] },
  },
  'broom-stiff': {
    take: { by: 'fisted', at: [0, 0.55, 0], height: 0.55 },
    solid: { kind: 'block', size: [0.016, 0.147, 0.017], at: [0, 0.478, 0] },
  },
  'dustpan-brush': {
    take: { by: 'byHandle', at: [-0.045, 0.067, 0.081], along: 'x', back: -0.045, top: 0.067 },
    solid: { kind: 'block', size: [0.147, 0.022, 0.034], at: [-0.045, 0.045, 0.081] },
  },
  'scouring-pads': {
    take: { by: 'pinched', at: [0, 0.054, 0], back: 0, thick: 0.079, thin: 'z' },
    solid: { kind: 'block', size: [0.087, 0.086, 0.079], at: [0, 0.01, 0] },
  },
  'floor-cleaner': {
    take: { by: 'fisted', at: [0.044, 0.158, 0], height: 0.158 },
    solid: { kind: 'block', size: [0.05, 0.09, 0.017], at: [0.044, 0.113, 0] },
  },
  'glass-cleaner': {
    take: { by: 'fisted', at: [-0.014, 0.181, 0], height: 0.181 },
    solid: { kind: 'block', size: [0.028, 0.046, 0.015], at: [-0.014, 0.158, 0] },
  },
  'fabric-softener': {
    take: { by: 'wrapped', at: [0, 0.112, 0], radius: 0.032, height: 0.112 },
    solid: { kind: 'block', size: [0.111, 0.149, 0.075], at: [0, 0.037, 0] },
  },
  'stain-remover': {
    take: { by: 'wrapped', at: [0, 0.075, 0], radius: 0.055, height: 0.075 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.053],
        [0.102, 0.055],
        [0.108, 0.054],
        [0.114, 0.057],
        [0.138, 0.057],
        [0.144, 0.056],
        [0.15, 0.017],
      ],
    },
  },
  'clothes-pegs': {
    take: { by: 'two-paw', at: [0, 0.054, 0] },
    solid: { kind: 'block', size: [0.165, 0.134, 0.165], at: [0, 0, 0] },
  },
  'rubbish-bags': {
    take: { by: 'two-paw', at: [0, 0.035, 0] },
    solid: { kind: 'block', size: [0.242, 0.086, 0.118], at: [0, 0, 0] },
  },
  'cleaning-cloths': {
    take: { by: 'two-paw', at: [0, 0.033, 0] },
    solid: { kind: 'block', size: [0.166, 0.082, 0.137], at: [0, 0, 0] },
  },
  'toilet-cleaner': {
    take: { by: 'wrapped', at: [0.009, 0.113, 0], radius: 0.025, height: 0.113 },
    solid: { kind: 'block', size: [0.088, 0.15, 0.057], at: [0.009, 0.038, 0] },
  },
  'drain-unblocker': {
    take: { by: 'wrapped', at: [0, 0.099, 0], radius: 0.039, height: 0.099 },
    solid: { kind: 'block', size: [0.096, 0.148, 0.078], at: [0, 0.025, 0] },
  },
  'air-freshener': {
    take: { by: 'wrapped', at: [0, 0.104, 0], radius: 0.031, height: 0.104 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.031],
        [0.036, 0.03],
        [0.125, 0.031],
        [0.149, 0.029],
        [0.16, 0.025],
        [0.196, 0.025],
        [0.208, 0.013],
      ],
    },
  },
  'bunk-bed': {
    take: { by: 'two-paw', at: [0, 0.528, 0] },
    solid: { kind: 'block', size: [1.3, 1.32, 0.793], at: [0, 0, 0] },
  },
  'sofa-bed': {
    take: { by: 'two-paw', at: [0, 0.275, 0] },
    solid: { kind: 'block', size: [1.3, 0.688, 1.088], at: [0, 0, 0] },
  },
  'shoe-rack': {
    take: { by: 'two-paw', at: [0, 0.176, 0] },
    solid: { kind: 'block', size: [0.72, 0.44, 0.407], at: [0, 0, 0] },
  },
  'coat-stand': {
    take: { by: 'two-paw', at: [0, 0.5, 0] },
    solid: { kind: 'block', size: [0.327, 1.25, 0.308], at: [0, 0, 0] },
  },
  'room-divider': {
    take: { by: 'two-paw', at: [0, 0.484, 0] },
    solid: { kind: 'block', size: [1.133, 1.21, 0.164], at: [0, 0, 0] },
  },
  'mirror-full': {
    take: { by: 'two-paw', at: [0, 0.461, 0] },
    solid: { kind: 'block', size: [0.46, 1.153, 0.295], at: [0, 0, 0] },
  },
  'bookshelf-tall': {
    take: { by: 'two-paw', at: [0, 0.52, 0] },
    solid: { kind: 'block', size: [0.73, 1.3, 0.252], at: [0, 0, 0] },
  },
  'shelf-unit': {
    take: { by: 'two-paw', at: [0, 0.368, 0] },
    solid: { kind: 'block', size: [0.84, 0.92, 0.3], at: [0, 0, 0] },
  },
  'storage-trunk': {
    take: { by: 'two-paw', at: [0, 0.141, 0] },
    solid: { kind: 'block', size: [0.805, 0.352, 0.431], at: [0, 0, 0] },
  },
  'desk-chair': {
    take: { by: 'two-paw', at: [0, 0.305, 0] },
    solid: { kind: 'block', size: [0.504, 0.762, 0.472], at: [0, 0, 0] },
  },
  'biro-pack': {
    take: { by: 'pinched', at: [0, 0.084, -0.001], back: -0.001, thick: 0.031, thin: 'z' },
    solid: { kind: 'block', size: [0.09, 0.085, 0.031], at: [0, 0.041, -0.001] },
  },
  'good-pen': {
    take: { by: 'pinched', at: [0, 0.021, 0], back: 0, thick: 0.043, thin: 'y' },
    solid: { kind: 'block', size: [0.089, 0.043, 0.07], at: [0, 0, 0] },
  },
  'marker-set': {
    take: { by: 'onPalm', at: [0, 0, 0], back: 0 },
    solid: { kind: 'block', size: [0.162, 0.142, 0.036], at: [0, 0, 0] },
  },
  'highlighter-set': {
    take: { by: 'two-paw', at: [0, 0.018, 0] },
    solid: { kind: 'block', size: [0.102, 0.046, 0.144], at: [0, 0, 0] },
  },
  'paper-ream': {
    take: { by: 'two-paw', at: [0, 0.024, 0] },
    solid: { kind: 'block', size: [0.211, 0.06, 0.3], at: [0, 0, 0] },
  },
  'ring-binder': {
    take: { by: 'two-paw', at: [0, 0.108, 0] },
    solid: { kind: 'block', size: [0.127, 0.27, 0.241], at: [0, 0, 0] },
  },
  'document-wallet': {
    take: { by: 'pinched', at: [0, 0.108, -0.002], back: -0.002, thick: 0.038, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.038], at: [0, 0.063, -0.002] },
  },
  'sticky-notes': {
    take: { by: 'pinched', at: [0, 0.059, 0], back: 0, thick: 0.059, thin: 'y' },
    solid: { kind: 'block', size: [0.088, 0.059, 0.087], at: [0, 0.03, 0] },
  },
  'desk-calendar': {
    take: { by: 'two-paw', at: [0, 0.073, 0] },
    solid: { kind: 'block', size: [0.19, 0.182, 0.13], at: [0, 0, 0] },
  },
  'wall-planner': {
    take: { by: 'two-paw', at: [0, 0.107, 0] },
    solid: { kind: 'block', size: [0.36, 0.268, 0.071], at: [0, 0, 0] },
  },
  'stapler-desk': {
    take: { by: 'two-paw', at: [0, 0.028, 0] },
    solid: { kind: 'block', size: [0.165, 0.071, 0.036], at: [0, 0, 0] },
  },
  'scissors-pair': {
    take: { by: 'byHandle', at: [0.029, 0.02, 0.067], along: 'z', back: 0.067, top: 0.02 },
    solid: { kind: 'block', size: [0.062, 0.015, 0.097], at: [0.029, 0.005, 0.067] },
  },
  'sticky-tape': {
    take: { by: 'two-paw', at: [0, 0.037, 0] },
    solid: { kind: 'block', size: [0.154, 0.092, 0.05], at: [0, 0, 0] },
  },
  'envelope-pack': {
    take: { by: 'pinched', at: [0, 0.061, -0.001], back: -0.001, thick: 0.053, thin: 'z' },
    solid: { kind: 'block', size: [0.09, 0.089, 0.053], at: [0, 0.016, -0.001] },
  },
  'stamp-book': {
    take: { by: 'pinched', at: [0, 0.055, 0], back: 0, thick: 0.037, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.037], at: [0, 0.011, 0] },
  },
  'rubber-stamp': {
    take: { by: 'fisted', at: [-0.043, 0.08, -0.011], height: 0.08 },
    solid: { kind: 'block', size: [0.036, 0.072, 0.037], at: [-0.043, 0.03, -0.011] },
  },
  'desk-organiser': {
    take: { by: 'two-paw', at: [0, 0.071, 0] },
    solid: { kind: 'block', size: [0.208, 0.178, 0.105], at: [0, 0, 0] },
  },
  'whiteboard-small': {
    take: { by: 'two-paw', at: [0, 0.101, 0] },
    solid: { kind: 'block', size: [0.34, 0.254, 0.095], at: [0, 0, 0] },
  },
  'charging-cable': {
    take: { by: 'pinched', at: [-0.003, 0.013, 0], back: 0, thick: 0.026, thin: 'y' },
    solid: { kind: 'block', size: [0.046, 0.026, 0.088], at: [-0.003, 0, 0] },
  },
  'wall-charger': {
    take: { by: 'pinched', at: [-0.003, 0.031, -0.002], back: -0.002, thick: 0.062, thin: 'y' },
    solid: { kind: 'block', size: [0.07, 0.062, 0.066], at: [-0.003, 0, -0.002] },
  },
  'power-bank': {
    take: { by: 'pinched', at: [0, 0.076, 0], back: 0, thick: 0.029, thin: 'z' },
    solid: { kind: 'block', size: [0.082, 0.085, 0.029], at: [0, 0.034, 0] },
  },
  'extension-lead': {
    take: { by: 'two-paw', at: [0, 0.016, 0] },
    solid: { kind: 'block', size: [0.308, 0.039, 0.117], at: [0, 0, 0] },
  },
  'spare-batteries-pack': {
    take: { by: 'pinched', at: [0, 0.048, 0], back: 0, thick: 0.039, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.085, 0.039], at: [0, 0.006, 0] },
  },
  'hand-torch-led': {
    take: { by: 'byHandle', at: [-0.03, 0.059, 0], along: 'x', back: -0.03, top: 0.059 },
    solid: { kind: 'block', size: [0.141, 0.049, 0.05], at: [-0.03, 0.01, 0] },
  },
  'desk-fan-usb': {
    take: { by: 'two-paw', at: [0, 0.085, 0] },
    solid: { kind: 'block', size: [0.163, 0.213, 0.106], at: [0, 0, 0] },
  },
  'wired-headphones': {
    take: { by: 'pinched', at: [0, 0.013, -0.003], back: -0.003, thick: 0.025, thin: 'y' },
    solid: { kind: 'block', size: [0.086, 0.025, 0.084], at: [0, 0, -0.003] },
  },
  'wireless-earbuds': {
    take: { by: 'pinched', at: [0, 0.044, 0], back: 0, thick: 0.069, thin: 'z' },
    solid: { kind: 'block', size: [0.081, 0.088, 0.069], at: [0, 0, 0] },
  },
  'over-ear-cans': {
    take: { by: 'two-paw', at: [0, 0.079, 0] },
    solid: { kind: 'block', size: [0.2, 0.197, 0.085], at: [0, 0, 0] },
  },
  'old-camera-film': {
    take: { by: 'two-paw', at: [0, 0.049, 0] },
    solid: { kind: 'block', size: [0.213, 0.121, 0.12], at: [0, 0, 0] },
  },
  'digital-camera': {
    take: { by: 'two-paw', at: [0, 0.041, 0] },
    solid: { kind: 'block', size: [0.132, 0.102, 0.09], at: [0, 0, 0] },
  },
  'tripod-stand': {
    take: { by: 'fisted', at: [0.043, 0.36, 0], height: 0.36 },
    solid: { kind: 'block', size: [0.018, 0.149, 0.018], at: [0.043, 0.286, 0] },
  },
  'streaming-stick': {
    take: { by: 'pinched', at: [0, 0.01, 0], back: 0, thick: 0.021, thin: 'y' },
    solid: { kind: 'block', size: [0.088, 0.021, 0.082], at: [0, 0, 0] },
  },
  'games-controller': {
    take: { by: 'two-paw', at: [0, 0.021, 0] },
    solid: { kind: 'block', size: [0.184, 0.052, 0.104], at: [0, 0, 0] },
  },
  'tablet-screen': {
    take: { by: 'two-paw', at: [0, 0.075, 0] },
    solid: { kind: 'block', size: [0.24, 0.188, 0.079], at: [0, 0, 0] },
  },
  'phone-handset': {
    take: { by: 'pinched', at: [0, 0.088, -0.011], back: -0.011, thick: 0.055, thin: 'z' },
    solid: { kind: 'block', size: [0.082, 0.087, 0.055], at: [0, 0.045, -0.011] },
  },
  'phone-case': {
    take: { by: 'pinched', at: [0, 0.086, -0.003], back: -0.003, thick: 0.056, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.056], at: [0, 0.042, -0.003] },
  },
  'screen-protector': {
    take: { by: 'pinched', at: [0, 0.1, 0.005], back: 0.005, thick: 0.017, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.089, 0.017], at: [0, 0.056, 0.005] },
  },
  'computer-mouse': {
    take: { by: 'pinched', at: [-0.017, 0.021, 0.004], back: 0.004, thick: 0.043, thin: 'y' },
    solid: { kind: 'block', size: [0.052, 0.043, 0.08], at: [-0.017, 0, 0.004] },
  },
  'desk-microphone': {
    take: { by: 'two-paw', at: [0, 0.08, 0] },
    solid: { kind: 'block', size: [0.108, 0.2, 0.109], at: [0, 0, 0] },
  },
  'ring-light': {
    take: { by: 'fisted', at: [0, 0.15, -0.028], height: 0.15 },
    solid: { kind: 'block', size: [0.013, 0.143, 0.013], at: [0, 0.079, -0.028] },
  },
  'smart-plug': {
    take: { by: 'pinched', at: [0, 0.038, 0], back: 0, thick: 0.062, thin: 'z' },
    solid: { kind: 'block', size: [0.07, 0.075, 0.062], at: [0, 0, 0] },
  },
  'wifi-router': {
    take: { by: 'two-paw', at: [0, 0.071, 0] },
    solid: { kind: 'block', size: [0.2, 0.178, 0.138], at: [0, 0, 0] },
  },
  'memory-card': {
    take: { by: 'pinched', at: [0, 0.065, 0], back: 0, thick: 0.012, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.089, 0.012], at: [0, 0.021, 0] },
  },
  'usb-drive': {
    take: { by: 'pinched', at: [-0.002, 0.01, 0], back: 0, thick: 0.019, thin: 'y' },
    solid: { kind: 'block', size: [0.065, 0.019, 0.085], at: [-0.002, 0, 0] },
  },
  'hard-drive-ext': {
    take: { by: 'two-paw', at: [0, 0.01, 0] },
    solid: { kind: 'block', size: [0.132, 0.026, 0.179], at: [0, 0, 0] },
  },
  'electric-shaver': {
    take: { by: 'wrapped', at: [0, 0.09, 0.001], radius: 0.021, height: 0.09 },
    solid: { kind: 'block', size: [0.067, 0.148, 0.067], at: [0, 0.016, 0] },
  },
  'hair-clippers': {
    take: { by: 'wrapped', at: [-0.03, 0.086, -0.002], radius: 0.02, height: 0.086 },
    solid: { kind: 'block', size: [0.11, 0.15, 0.046], at: [-0.001, 0.011, -0.001] },
  },
  'torch-head': {
    take: { by: 'two-paw', at: [0, 0.02, 0] },
    solid: { kind: 'block', size: [0.157, 0.049, 0.208], at: [0, 0, 0] },
  },
  'big-speaker': {
    take: { by: 'two-paw', at: [0, 0.186, 0] },
    solid: { kind: 'block', size: [0.24, 0.466, 0.214], at: [0, 0, 0] },
  },
  'flat-television': {
    take: { by: 'two-paw', at: [0, 0.176, 0] },
    solid: { kind: 'block', size: [0.72, 0.44, 0.14], at: [0, 0, 0] },
  },
  'monitor-screen': {
    take: { by: 'two-paw', at: [0, 0.148, 0] },
    solid: { kind: 'block', size: [0.42, 0.37, 0.15], at: [0, 0, 0] },
  },
  'laptop-basic': {
    take: { by: 'two-paw', at: [0, 0.082, 0] },
    solid: { kind: 'block', size: [0.3, 0.206, 0.258], at: [0, 0, 0] },
  },
  'keyboard-small': {
    take: { by: 'two-paw', at: [0, 0.015, 0] },
    solid: { kind: 'block', size: [0.31, 0.037, 0.12], at: [0, 0, 0] },
  },
  'iron-steam': {
    take: { by: 'byHandle', at: [-0.009, 0.129, -0.019], along: 'x', back: -0.009, top: 0.129 },
    solid: { kind: 'block', size: [0.144, 0.062, 0.03], at: [-0.009, 0.068, -0.019] },
  },
  'vacuum-small': {
    take: { by: 'fisted', at: [-0.085, 0.504, -0.05], height: 0.504 },
    solid: { kind: 'block', size: [0.023, 0.07, 0.037], at: [-0.085, 0.432, -0.05] },
  },
  'sewing-machine': {
    take: { by: 'two-paw', at: [0, 0.102, 0] },
    solid: { kind: 'block', size: [0.351, 0.256, 0.144], at: [0, 0, 0] },
  },
  'electric-fan-tower': {
    take: { by: 'two-paw', at: [0, 0.226, 0] },
    solid: { kind: 'block', size: [0.198, 0.565, 0.198], at: [0, 0, 0] },
  },
  'fan-standing': {
    take: { by: 'two-paw', at: [0, 0.286, 0] },
    solid: { kind: 'block', size: [0.306, 0.715, 0.256], at: [0, 0, 0] },
  },
  'heater-small': {
    take: { by: 'two-paw', at: [0, 0.107, 0] },
    solid: { kind: 'block', size: [0.3, 0.267, 0.13], at: [0, 0, 0] },
  },
  'microwave-small': {
    take: { by: 'two-paw', at: [0, 0.087, 0] },
    solid: { kind: 'block', size: [0.36, 0.218, 0.264], at: [0, 0, 0] },
  },
  'blender-jug': {
    take: { by: 'two-paw', at: [0, 0.111, 0] },
    solid: { kind: 'block', size: [0.169, 0.278, 0.134], at: [0, 0, 0] },
  },
  'rice-cooker': {
    take: { by: 'two-paw', at: [0, 0.077, 0] },
    solid: { kind: 'block', size: [0.27, 0.192, 0.228], at: [0, 0, 0] },
  },
  'air-fryer': {
    take: { by: 'two-paw', at: [0, 0.102, 0] },
    solid: { kind: 'block', size: [0.213, 0.254, 0.27], at: [0, 0, 0] },
  },
  'coffee-maker': {
    take: { by: 'two-paw', at: [0, 0.114, 0] },
    solid: { kind: 'block', size: [0.177, 0.285, 0.203], at: [0, 0, 0] },
  },
  'tool-box-basic': {
    take: { by: 'byHandle', at: [0, 0.21, -0.004], along: 'x', back: 0, top: 0.21 },
    solid: { kind: 'block', size: [0.147, 0.021, 0.021], at: [0, 0.188, -0.004] },
  },
  'screwdriver-set': {
    take: { by: 'pinched', at: [0, 0.118, 0.002], back: 0.002, thick: 0.038, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.087, 0.038], at: [0, 0.075, 0.002] },
  },
  'claw-hammer': {
    take: { by: 'fisted', at: [0, 0.08, 0.013], height: 0.08 },
    solid: { kind: 'block', size: [0.028, 0.132, 0.033], at: [0, 0.021, 0.013] },
  },
  'adjustable-spanner': {
    take: { by: 'fisted', at: [0, 0.083, 0.01], height: 0.083 },
    solid: { kind: 'block', size: [0.026, 0.126, 0.03], at: [0, 0.031, 0.01] },
  },
  'pliers-pair': {
    take: { by: 'fisted', at: [-0.014, 0.09, 0.009], height: 0.09 },
    solid: { kind: 'block', size: [0.05, 0.125, 0.033], at: [-0.014, 0.028, 0.009] },
  },
  'tape-measure': {
    take: { by: 'pinched', at: [-0.002, 0.048, -0.002], back: -0.002, thick: 0.049, thin: 'z' },
    solid: { kind: 'block', size: [0.076, 0.072, 0.049], at: [-0.002, 0.012, -0.002] },
  },
  'spirit-level': {
    take: { by: 'two-paw', at: [0, 0.029, 0] },
    solid: { kind: 'block', size: [0.39, 0.073, 0.05], at: [0, 0, 0] },
  },
  'utility-knife': {
    take: { by: 'pinched', at: [0, 0.118, 0.001], back: 0.001, thick: 0.037, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.037], at: [0, 0.074, 0.001] },
  },
  'hand-saw': {
    take: { by: 'fisted', at: [-0.141, 0.1, -0.006], height: 0.1 },
    solid: { kind: 'block', size: [0.112, 0.132, 0.036], at: [-0.141, 0.026, -0.006] },
  },
  'power-drill': {
    take: { by: 'fisted', at: [-0.053, 0.1, 0], height: 0.1 },
    solid: { kind: 'block', size: [0.061, 0.1, 0.036], at: [-0.053, 0.05, 0] },
  },
  'drill-bits': {
    take: { by: 'onPalm', at: [0, 0, 0], back: 0 },
    solid: { kind: 'block', size: [0.17, 0.131, 0.136], at: [0, 0, 0] },
  },
  'wall-plugs': {
    take: { by: 'wrapped', at: [-0.005, 0.058, -0.002], radius: 0.056, height: 0.058 },
    solid: { kind: 'block', size: [0.138, 0.116, 0.123], at: [0, 0, 0] },
  },
  'screws-box': {
    take: { by: 'pinched', at: [-0.001, 0.056, 0], back: 0, thick: 0.052, thin: 'y' },
    solid: { kind: 'block', size: [0.087, 0.052, 0.085], at: [-0.001, 0.03, 0] },
  },
  'nails-box': {
    take: { by: 'pinched', at: [0, 0.056, 0.001], back: 0.001, thick: 0.053, thin: 'y' },
    solid: { kind: 'block', size: [0.087, 0.053, 0.086], at: [0, 0.03, 0.001] },
  },
  'duct-tape': {
    take: { by: 'two-paw', at: [0, 0.039, 0] },
    solid: { kind: 'block', size: [0.135, 0.098, 0.137], at: [0, 0, 0] },
  },
  'super-glue': {
    take: { by: 'pinched', at: [0.001, 0.081, 0], back: 0, thick: 0.045, thin: 'z' },
    solid: { kind: 'block', size: [0.083, 0.083, 0.045], at: [0.001, 0.04, 0] },
  },
  'sandpaper-pack': {
    take: { by: 'pinched', at: [0, 0.11, 0], back: 0, thick: 0.048, thin: 'z' },
    solid: { kind: 'block', size: [0.09, 0.089, 0.048], at: [0, 0.066, 0] },
  },
  'paint-tin': {
    take: { by: 'byHandle', at: [0, 0.154, 0.073], along: 'x', back: 0, top: 0.154 },
    solid: { kind: 'block', size: [0.134, 0.008, 0.035], at: [0, 0.146, 0.073] },
  },
  'paint-brushes': {
    take: { by: 'pinched', at: [-0.001, 0.119, 0], back: 0, thick: 0.034, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.088, 0.034], at: [-0.001, 0.075, 0] },
  },
  'paint-roller': {
    take: { by: 'byHandle', at: [0.053, 0.085, 0.099], along: 'z', back: 0.099, top: 0.085 },
    solid: { kind: 'block', size: [0.055, 0.039, 0.107], at: [0.053, 0.046, 0.099] },
  },
  'dust-sheet': {
    take: { by: 'two-paw', at: [0, 0.043, 0] },
    solid: { kind: 'block', size: [0.285, 0.107, 0.208], at: [0, 0, 0] },
  },
  'step-ladder': {
    take: { by: 'two-paw', at: [0, 0.217, 0] },
    solid: { kind: 'block', size: [0.371, 0.543, 0.372], at: [0, 0, 0] },
  },
  'work-light': {
    take: { by: 'byHandle', at: [0, 0.264, 0.01], along: 'x', back: 0, top: 0.264 },
    solid: { kind: 'block', size: [0.096, 0.043, 0.024], at: [0, 0.22, 0.01] },
  },
  'tool-belt': {
    take: { by: 'two-paw', at: [0, 0.09, 0] },
    solid: { kind: 'block', size: [0.283, 0.226, 0.141], at: [0, 0, 0] },
  },
  'bike-pump': {
    take: { by: 'fisted', at: [-0.012, 0.416, -0.006], height: 0.416 },
    solid: { kind: 'block', size: [0.013, 0.069, 0.013], at: [-0.012, 0.341, -0.006] },
  },
  'puncture-kit': {
    take: { by: 'pinched', at: [0, 0.033, -0.001], back: -0.001, thick: 0.065, thin: 'y' },
    solid: { kind: 'block', size: [0.084, 0.065, 0.083], at: [0, 0, -0.001] },
  },
  'padlock-steel': {
    take: { by: 'pinched', at: [-0.014, 0.071, 0.001], back: 0.001, thick: 0.04, thin: 'z' },
    solid: { kind: 'block', size: [0.058, 0.086, 0.04], at: [-0.014, 0.028, 0.001] },
  },
  'door-chain': {
    take: { by: 'pinched', at: [0, 0.073, 0.006], back: 0.006, thick: 0.048, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.087, 0.048], at: [0, 0.03, 0.006] },
  },
  'smoke-alarm': {
    take: { by: 'two-paw', at: [0, 0.048, 0] },
    solid: { kind: 'block', size: [0.121, 0.12, 0.065], at: [0, 0, 0] },
  },
  'fire-blanket': {
    take: { by: 'two-paw', at: [0, 0.094, 0] },
    solid: { kind: 'block', size: [0.176, 0.235, 0.054], at: [0, 0, 0] },
  },
  'first-aid-kit': {
    take: { by: 'byHandle', at: [0, 0.211, -0.002], along: 'x', back: 0, top: 0.211 },
    solid: { kind: 'block', size: [0.118, 0.042, 0.017], at: [0, 0.169, -0.002] },
  },
  'fridge-lock': {
    take: { by: 'pinched', at: [0, 0.046, 0.005], back: 0.005, thick: 0.06, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.087, 0.06], at: [0, 0.002, 0.005] },
  },
  'cabin-case': {
    take: { by: 'byHandle', at: [0, 0.387, 0.009], along: 'x', back: 0, top: 0.387 },
    solid: { kind: 'block', size: [0.095, 0.033, 0.015], at: [0, 0.354, 0.009] },
  },
  'large-suitcase': {
    take: { by: 'byHandle', at: [0, 0.527, 0.009], along: 'x', back: 0, top: 0.527 },
    solid: { kind: 'block', size: [0.095, 0.033, 0.015], at: [0, 0.494, 0.009] },
  },
  'duffel-bag': {
    take: { by: 'byHandle', at: [0, 0.246, -0.035], along: 'x', back: 0, top: 0.246 },
    solid: { kind: 'block', size: [0.149, 0.028, 0.023], at: [0, 0.219, -0.035] },
  },
  'rucksack-big': {
    take: { by: 'two-paw', at: [0, 0.181, 0] },
    solid: { kind: 'block', size: [0.31, 0.453, 0.234], at: [0, 0, 0] },
  },
  'luggage-tag': {
    take: { by: 'pinched', at: [0, 0.004, 0.006], back: 0.006, thick: 0.009, thin: 'y' },
    solid: { kind: 'block', size: [0.089, 0.009, 0.076], at: [0, 0, 0.006] },
  },
  'luggage-strap': {
    take: { by: 'pinched', at: [-0.004, 0.026, -0.001], back: -0.001, thick: 0.052, thin: 'y' },
    solid: { kind: 'block', size: [0.081, 0.052, 0.087], at: [-0.004, 0, -0.001] },
  },
  'packing-cubes': {
    take: { by: 'two-paw', at: [0, 0.08, 0] },
    solid: { kind: 'block', size: [0.262, 0.199, 0.185], at: [0, 0, 0] },
  },
  'travel-pillow': {
    take: { by: 'two-paw', at: [0, 0.116, 0] },
    solid: { kind: 'block', size: [0.268, 0.291, 0.121], at: [0, 0, 0] },
  },
  'eye-mask-travel': {
    take: { by: 'pinched', at: [0, 0.087, -0.001], back: -0.001, thick: 0.063, thin: 'z' },
    solid: { kind: 'block', size: [0.088, 0.086, 0.063], at: [0, 0.044, -0.001] },
  },
  'travel-bottles': {
    take: { by: 'pinched', at: [0, 0.057, 0], back: 0, thick: 0.052, thin: 'z' },
    solid: { kind: 'block', size: [0.083, 0.082, 0.052], at: [0, 0.016, 0] },
  },
  'wash-bag': {
    take: { by: 'two-paw', at: [0, 0.074, 0] },
    solid: { kind: 'block', size: [0.266, 0.185, 0.105], at: [0, 0, 0] },
  },
  'money-belt': {
    take: { by: 'two-paw', at: [0, 0.007, 0] },
    solid: { kind: 'block', size: [0.316, 0.019, 0.185], at: [0, 0, 0] },
  },
  'travel-adapter': {
    take: { by: 'pinched', at: [0, 0.066, 0], back: 0, thick: 0.062, thin: 'z' },
    solid: { kind: 'block', size: [0.082, 0.075, 0.062], at: [0, 0.028, 0] },
  },
  'neck-wallet': {
    take: { by: 'pinched', at: [0, 0.089, -0.024], back: -0.024, thick: 0.039, thin: 'z' },
    solid: { kind: 'block', size: [0.085, 0.083, 0.039], at: [0, 0.047, -0.024] },
  },
  'folding-bag': {
    take: { by: 'byHandle', at: [-0.014, 0.347, 0.007], along: 'x', back: -0.014, top: 0.347 },
    solid: { kind: 'block', size: [0.12, 0.083, 0.019], at: [-0.014, 0.265, 0.007] },
  },
  'water-flask-travel': {
    take: { by: 'wrapped', at: [0, 0.131, 0], radius: 0.038, height: 0.131 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.036],
        [0.042, 0.037],
        [0.048, 0.039],
        [0.149, 0.037],
        [0.19, 0.024],
        [0.196, 0.023],
        [0.202, 0.025],
        [0.25, 0.024],
        [0.256, 0.022],
        [0.262, 0.016],
      ],
    },
  },
  'sun-hat-travel': {
    take: { by: 'two-paw', at: [0, 0.041, 0] },
    solid: { kind: 'block', size: [0.347, 0.103, 0.348], at: [0, 0, 0] },
  },
  'beach-towel': {
    take: { by: 'byHandle', at: [0, 0.166, -0.016], along: 'x', back: 0, top: 0.166 },
    solid: { kind: 'block', size: [0.148, 0.026, 0.011], at: [0, 0.141, -0.016] },
  },
  'snorkel-set': {
    take: { by: 'two-paw', at: [0, 0.1, 0] },
    solid: { kind: 'block', size: [0.205, 0.251, 0.164], at: [0, 0, 0] },
  },
  'postcard-pack': {
    take: { by: 'pinched', at: [0, 0.073, -0.004], back: -0.004, thick: 0.061, thin: 'z' },
    solid: { kind: 'block', size: [0.085, 0.084, 0.061], at: [0, 0.031, -0.004] },
  },
  'camera-strap': {
    take: { by: 'two-paw', at: [0, 0.014, 0] },
    solid: { kind: 'block', size: [0.207, 0.034, 0.132], at: [0, 0, 0] },
  },
  'acoustic-guitar': {
    take: { by: 'fisted', at: [0, 0.42, -0.02], height: 0.42 },
    solid: { kind: 'block', size: [0.032, 0.149, 0.041], at: [0, 0.345, -0.02] },
  },
  'keyboard-music': {
    take: { by: 'two-paw', at: [0, 0.018, 0] },
    solid: { kind: 'block', size: [0.434, 0.045, 0.152], at: [0, 0, 0] },
  },
  'hand-drum': {
    take: { by: 'two-paw', at: [0, 0.11, 0] },
    solid: { kind: 'block', size: [0.248, 0.275, 0.25], at: [0, 0, 0] },
  },
  'paint-set': {
    take: { by: 'two-paw', at: [0, 0.047, 0] },
    solid: { kind: 'block', size: [0.24, 0.118, 0.164], at: [0, 0, 0] },
  },
  'sketch-pad': {
    take: { by: 'two-paw', at: [0, 0.101, 0] },
    solid: { kind: 'block', size: [0.2, 0.253, 0.182], at: [0, 0, 0] },
  },
  'pencil-set': {
    take: { by: 'two-paw', at: [0, 0.078, 0] },
    solid: { kind: 'block', size: [0.172, 0.194, 0.06], at: [0, 0, 0] },
  },
  'chess-set': {
    take: { by: 'two-paw', at: [0, 0.035, 0] },
    solid: { kind: 'block', size: [0.293, 0.087, 0.27], at: [0, 0, 0] },
  },
  'playing-cards': {
    take: { by: 'pinched', at: [0.002, 0.004, 0.001], back: 0.001, thick: 0.003, thin: 'y' },
    solid: { kind: 'block', size: [0.029, 0.003, 0.026], at: [0.002, 0.003, 0.001] },
  },
  'board-game': {
    take: { by: 'two-paw', at: [0, 0.082, 0] },
    solid: { kind: 'block', size: [0.28, 0.204, 0.123], at: [0, 0, 0] },
  },
  'jigsaw-puzzle': {
    take: { by: 'two-paw', at: [0, 0.036, 0] },
    solid: { kind: 'block', size: [0.262, 0.089, 0.241], at: [0, 0, 0] },
  },
  'paperback-novel': {
    take: { by: 'pinched', at: [0, 0.112, 0], back: 0, thick: 0.087, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.088, 0.087], at: [0, 0.068, 0] },
  },
  'cookery-book': {
    take: { by: 'two-paw', at: [0, 0.102, 0] },
    solid: { kind: 'block', size: [0.19, 0.255, 0.074], at: [0, 0, 0] },
  },
  'notebook-good': {
    take: { by: 'pinched', at: [0, 0.104, 0.001], back: 0.001, thick: 0.044, thin: 'z' },
    solid: { kind: 'block', size: [0.087, 0.089, 0.044], at: [0, 0.059, 0.001] },
  },
  'yoga-mat': {
    take: { by: 'byHandle', at: [0, 0.175, 0.005], along: 'x', back: 0, top: 0.175 },
    solid: { kind: 'block', size: [0.15, 0.015, 0.011], at: [0, 0.16, 0.005] },
  },
  'dumbbell-pair': {
    take: { by: 'byHandle', at: [0, 0.049, -0.053], along: 'x', back: 0, top: 0.049 },
    solid: { kind: 'block', size: [0.101, 0.025, 0.03], at: [0, 0.024, -0.053] },
  },
  'skipping-rope': {
    take: { by: 'two-paw', at: [0, 0.015, 0] },
    solid: { kind: 'block', size: [0.143, 0.038, 0.135], at: [0, 0, 0] },
  },
  'resistance-bands': {
    take: { by: 'pinched', at: [0.002, 0.03, -0.005], back: -0.005, thick: 0.06, thin: 'y' },
    solid: { kind: 'block', size: [0.087, 0.06, 0.08], at: [0.002, 0, -0.005] },
  },
  'football-ball': {
    take: { by: 'two-paw', at: [0, 0.087, 0] },
    solid: { kind: 'block', size: [0.199, 0.218, 0.2], at: [0, 0, 0] },
  },
  basketball: {
    take: { by: 'two-paw', at: [0, 0.093, 0] },
    solid: { kind: 'block', size: [0.21, 0.232, 0.216], at: [0, 0, 0] },
  },
  'tennis-racket': {
    take: { by: 'fisted', at: [-0.006, 0.1, -0.008], height: 0.1 },
    solid: { kind: 'block', size: [0.03, 0.145, 0.053], at: [-0.006, 0.027, -0.008] },
  },
  'swim-goggles': {
    take: { by: 'pinched', at: [-0.001, 0.031, 0.002], back: 0.002, thick: 0.062, thin: 'y' },
    solid: { kind: 'block', size: [0.081, 0.062, 0.08], at: [-0.001, 0, 0.002] },
  },
  'bicycle-basic': {
    take: { by: 'two-paw', at: [0, 0.187, 0] },
    solid: { kind: 'block', size: [0.876, 0.466, 0.286], at: [0, 0, 0] },
  },
  'bike-lock': {
    take: { by: 'byHandle', at: [0, 0.219, -0.001], along: 'x', back: 0, top: 0.219 },
    solid: { kind: 'block', size: [0.117, 0.082, 0.023], at: [0, 0.138, -0.001] },
  },
  'bike-lights': {
    take: { by: 'pinched', at: [0, 0.098, 0.004], back: 0.004, thick: 0.058, thin: 'z' },
    solid: { kind: 'block', size: [0.083, 0.085, 0.058], at: [0, 0.055, 0.004] },
  },
  skateboard: {
    take: { by: 'two-paw', at: [0, 0.179, 0] },
    solid: { kind: 'block', size: [0.13, 0.446, 0.165], at: [0, 0, 0] },
  },
  'fishing-rod': {
    take: { by: 'fisted', at: [0, 0.11, 0.02], height: 0.11 },
    solid: { kind: 'block', size: [0.023, 0.145, 0.043], at: [0, 0.037, 0.02] },
  },
  binoculars: {
    take: { by: 'two-paw', at: [0, 0.058, 0] },
    solid: { kind: 'block', size: [0.232, 0.144, 0.12], at: [0, 0, 0] },
  },
  'telescope-small': {
    take: { by: 'two-paw', at: [0, 0.235, 0] },
    solid: { kind: 'block', size: [0.31, 0.586, 0.373], at: [0, 0, 0] },
  },
  'camping-tent': {
    take: { by: 'two-paw', at: [0, 0.121, 0] },
    solid: { kind: 'block', size: [0.687, 0.302, 0.668], at: [0, 0, 0] },
  },
  'sleeping-bag': {
    take: { by: 'two-paw', at: [0, 0.072, 0] },
    solid: { kind: 'block', size: [0.267, 0.18, 0.188], at: [0, 0, 0] },
  },
  'picnic-blanket': {
    take: { by: 'byHandle', at: [0, 0.168, -0.002], along: 'x', back: 0, top: 0.168 },
    solid: { kind: 'block', size: [0.144, 0.042, 0.015], at: [0, 0.125, -0.002] },
  },
  'traffic-cone-orange': {
    take: { by: 'two-paw', at: [0, 0.153, 0] },
    solid: { kind: 'block', size: [0.24, 0.382, 0.24], at: [0, 0, 0] },
  },
  'lucky-key-old': {
    take: { by: 'pinched', at: [-0.024, 0.009, 0.024], back: 0.024, thick: 0.016, thin: 'y' },
    solid: { kind: 'block', size: [0.04, 0.016, 0.037], at: [-0.024, 0.001, 0.024] },
  },
  'stopped-clock-old': {
    take: { by: 'two-paw', at: [0, 0.089, 0] },
    solid: { kind: 'block', size: [0.161, 0.222, 0.065], at: [0, 0, 0] },
  },
  'bottle-cap-jar': {
    take: { by: 'wrapped', at: [-0.021, 0.082, -0.009], radius: 0.057, height: 0.082 },
    solid: { kind: 'block', size: [0.141, 0.15, 0.12], at: [-0.007, 0.007, -0.007] },
  },
  'old-ticket-stub': {
    take: { by: 'pinched', at: [0, 0.043, 0], back: 0, thick: 0.044, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.085, 0.044], at: [0, 0, 0] },
  },
  'snow-globe': {
    take: { by: 'two-paw', at: [0, 0.061, 0] },
    solid: { kind: 'block', size: [0.124, 0.152, 0.124], at: [0, 0, 0] },
  },
  'rubber-duck': {
    take: { by: 'two-paw', at: [0, 0.057, 0] },
    solid: { kind: 'block', size: [0.127, 0.143, 0.154], at: [0, 0, 0] },
  },
  'garden-gnome': {
    take: { by: 'two-paw', at: [0, 0.1, 0] },
    solid: { kind: 'block', size: [0.15, 0.25, 0.175], at: [0, 0, 0] },
  },
  'lava-lamp': {
    take: { by: 'wrapped', at: [0, 0.138, 0], radius: 0.047, height: 0.138 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.049],
        [0.006, 0.049],
        [0.054, 0.036],
        [0.066, 0.037],
        [0.102, 0.047],
        [0.138, 0.047],
        [0.276, 0.02],
      ],
    },
  },
  'disco-ball': {
    take: { by: 'two-paw', at: [0, 0.1, 0] },
    solid: { kind: 'block', size: [0.189, 0.251, 0.19], at: [0, 0, 0] },
  },
  'neon-sign': {
    take: { by: 'two-paw', at: [0, 0.072, 0] },
    solid: { kind: 'block', size: [0.303, 0.18, 0.098], at: [0, 0, 0] },
  },
  'fake-plant': {
    take: { by: 'two-paw', at: [0, 0.074, 0] },
    solid: { kind: 'block', size: [0.161, 0.185, 0.158], at: [0, 0, 0] },
  },
  'novelty-mug': {
    take: { by: 'fisted', at: [0.047, 0.053, 0], height: 0.053 },
    solid: { kind: 'block', size: [0.052, 0.072, 0.016], at: [0.047, 0.017, 0] },
  },
  'fridge-magnets': {
    take: { by: 'two-paw', at: [0, 0.087, 0] },
    solid: { kind: 'block', size: [0.2, 0.218, 0.044], at: [0, 0, 0] },
  },
  'wind-chime': {
    take: { by: 'byHandle', at: [0, 0.369, -0.021], along: 'z', back: -0.021, top: 0.369 },
    solid: { kind: 'block', size: [0.011, 0.071, 0.094], at: [0, 0.298, -0.021] },
  },
  'piggy-bank': {
    take: { by: 'wrapped', at: [0, 0.091, 0], radius: 0.059, height: 0.091 },
    solid: {
      kind: 'round',
      profile: [
        [0, 0.054],
        [0.012, 0.057],
        [0.037, 0.057],
        [0.043, 0.059],
        [0.116, 0.059],
        [0.134, 0.052],
        [0.14, 0.048],
        [0.152, 0.051],
        [0.164, 0.051],
        [0.171, 0.027],
        [0.177, 0.025],
        [0.183, 0.021],
      ],
    },
  },
  'vinyl-record': {
    take: { by: 'pinched', at: [0, 0.117, -0.01], back: -0.01, thick: 0.022, thin: 'z' },
    solid: { kind: 'block', size: [0.089, 0.087, 0.022], at: [0, 0.074, -0.01] },
  },
  'cassette-tape': {
    take: { by: 'pinched', at: [0, 0.044, -0.013], back: -0.013, thick: 0.051, thin: 'z' },
    solid: { kind: 'block', size: [0.09, 0.079, 0.051], at: [0, 0.004, -0.013] },
  },
  'old-map-print': {
    take: { by: 'two-paw', at: [0, 0.114, 0] },
    solid: { kind: 'block', size: [0.355, 0.284, 0.09], at: [0, 0, 0] },
  },
  'spare-doorbell': {
    take: { by: 'pinched', at: [0, 0.094, -0.002], back: -0.002, thick: 0.036, thin: 'z' },
    solid: { kind: 'block', size: [0.087, 0.089, 0.036], at: [0, 0.05, -0.002] },
  },
  'welcome-sign': {
    take: { by: 'two-paw', at: [0, 0.083, 0] },
    solid: { kind: 'block', size: [0.28, 0.208, 0.07], at: [0, 0, 0] },
  },
  'coin-tray': {
    take: { by: 'two-paw', at: [0, 0.011, 0] },
    solid: { kind: 'block', size: [0.175, 0.026, 0.129], at: [0, 0, 0] },
  },
  'dice-set': {
    take: { by: 'pinched', at: [0, 0.031, -0.001], back: -0.001, thick: 0.063, thin: 'y' },
    solid: { kind: 'block', size: [0.075, 0.063, 0.075], at: [0, 0, -0.001] },
  },
};
