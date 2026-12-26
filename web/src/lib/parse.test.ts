import { expect, it } from 'vitest';
import { parseNumber } from './parse';

it.each([
  ['', null],
  ['  ', null],
  ['0', 0],
  ['23480', 23480],
  ['23.480', 23480],
  ['23 480', 23480],
  ['98,5', 98.5],
  ['98.50', 98.5],
  ['1.234,50', 1234.5],
  ['1234,50', 1234.5],
  ['-5', NaN],
  ['1,2,3', NaN],
  ['98 €', NaN],
])('parseNumber(%j) → %s', (text, value) => {
  expect(parseNumber(text)).toBe(value);
});
