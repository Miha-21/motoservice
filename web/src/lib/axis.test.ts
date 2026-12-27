import { expect, it } from 'vitest';
import { niceAxis } from './axis';

it.each([
  [303.5, [0, 100, 200, 300, 400]],
  [100, [0, 25, 50, 75, 100]],
  [20, [0, 5, 10, 15, 20]],
  [3, [0, 1, 2, 3]],
])('niceAxis(%d) → %j', (max, ticks) => {
  expect(niceAxis(max)).toEqual(ticks);
});
