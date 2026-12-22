/** Prints what three scripted thumbs make of the porter: `pnpm tsx tools/games/porter-thumbs.ts [runs]`. */

import { THUMBS, averagePorter } from '../../packages/sim/src/games/thumbs.testkit.ts';

const runs = Number(process.argv[2] ?? 400);
console.log(
  '| Thumb | Van | Carried | Topples | Duck on top | Score | Something spilt | Nothing left | Good |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [name, thumb] of Object.entries(THUMBS)) {
  averagePorter(thumb, runs).forEach((van, i) => {
    const share = (value: number): string => `${String(Math.round(value * 100))}%`;
    console.log(
      `| ${name} | ${String(i + 1)} | ${van.carried.toFixed(1)} of ${van.thrown.toFixed(0)} | ${van.topples.toFixed(2)} | ${share(van.ducks)} | ${van.score.toFixed(0)} | ${share(van.spilt)} | ${share(van.empty)} | ${share(van.good)} |`,
    );
  });
}
