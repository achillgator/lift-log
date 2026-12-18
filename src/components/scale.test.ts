import { expect, test } from 'vitest';
import { multiples, niceTicks, pct, rulerDomain, spaced } from './scale';

test('ticks land on round numbers with minors between', () => {
  const t = niceTicks(148, 222, 3);
  expect(t.major).toEqual([150, 200]);
  expect(t.minor).toContain(160);
  expect(t.minor).not.toContain(150);
  expect(niceTicks(155.1, 158.7, 3).major).toEqual([156, 158]);
  expect(niceTicks(5, 5).major).toEqual([]);
});

test('multiples have no float noise', () => {
  expect(multiples(0, 0.6, 0.2)).toEqual([0, 0.2, 0.4, 0.6]);
});

test('percent is clamped', () => {
  expect(pct(150, 100, 200)).toBe(50);
  expect(pct(50, 100, 200)).toBe(0);
  expect(pct(1, 1, 1)).toBe(0);
});

test('labels that would overlap are dropped, keeping the newest', () => {
  expect(spaced([0, 10, 60, 100], 45)).toEqual([false, true, false, true]);
  expect(spaced([], 45)).toEqual([]);
});

test('the ruler holds every threshold and the markers', () => {
  const [lo, hi] = rulerDomain([100, 120, 140, 160, 200], 80);
  expect(lo).toBeLessThan(80);
  expect(hi).toBeGreaterThan(200);
  expect(rulerDomain([100, 120, 140, 160, 200], 150, 240)[1]).toBeGreaterThan(240);
});
