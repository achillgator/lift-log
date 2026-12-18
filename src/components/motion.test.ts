import { expect, test } from 'vitest';
import { parseMs } from './motion';

test('reads the motion token in ms or s (the CSS minifier turns 250ms into .25s)', () => {
  expect(parseMs('250ms')).toBe(250);
  expect(parseMs('.25s')).toBe(250);
  expect(parseMs('0ms')).toBe(0);
  expect(parseMs('0s')).toBe(0);
  expect(parseMs('')).toBeUndefined();
});
