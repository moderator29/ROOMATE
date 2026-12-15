/**
 * The hour's own grade, turned cold for winter (`WINTER.grade`). Pure, so
 * the street's look and its test read the same answer.
 */

import { WINTER, type Grade } from '@roomate/content';

export function winterGrade(grade: Grade): Grade {
  const lift = WINTER.grade.lift;
  return {
    ...grade,
    lift: [grade.lift[0] + lift[0], grade.lift[1] + lift[1], grade.lift[2] + lift[2]],
    gamma: grade.gamma * WINTER.grade.gamma,
    saturation: grade.saturation + WINTER.grade.saturation,
    temperature: grade.temperature + WINTER.grade.temperature,
  };
}
