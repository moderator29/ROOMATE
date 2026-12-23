/**
 * Where each raccoon's glasses stand, measured off his model: for the lens
 * over each eye, his right (+x) first, the plane `z = a + b·x + c·y` in the
 * model's metres, how far behind it the fur is bare of an eye, and the height
 * over which the eye is on the fur itself. Not tuned by hand:
 * `onePairOfEyes.test.ts` in the client measures the files and holds this to them.
 */
type Lens = readonly [number, number, number, number, number];

export const LENS_PLANES: Readonly<Record<string, readonly [Lens, Lens]>> = {
  billpayer: [
    [0.5392, -0.0084, 0.0266, 0.0145, 0.571],
    [0.5462, 0.0053, 0.0172, 0.016, 0.571],
  ],
  freeloader: [
    [0.6066, 0.0154, 0.0536, 0.0413, 0.6657],
    [0.6203, -0.021, 0.0293, 0.0411, 0.6657],
  ],
  bosslady: [
    [0.6039, -0.0586, -0.0015, 0.0242, 0.6587],
    [0.6021, 0.033, -0.0039, 0.0233, 0.6587],
  ],
  landlord: [
    [0.4648, -0.0451, 0.019, 0.0078, 0.6725],
    [0.4541, -0.1209, 0.0281, 0.0074, 0.6725],
  ],
  nightowl: [
    [0.5357, -0.1087, 0.0257, 0.0159, 0.62],
    [0.5349, 0.0939, 0.0246, 0.0161, 0.62],
  ],
  nurse: [
    [0.4459, -0.096, -0.0509, 0.021, 0.689],
    [0.4463, 0.0921, -0.0521, 0.0209, 0.689],
  ],
  student: [
    [0.6036, -0.0586, -0.0011, 0.0242, 0.6587],
    [0.6018, 0.0329, -0.0035, 0.0233, 0.6587],
  ],
  banker: [
    [0.6035, -0.0763, -0.1309, 0.0278, 0.7283],
    [0.6165, 0.0645, -0.1528, 0.0279, 0.7283],
  ],
};
