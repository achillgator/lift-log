// Tick positions for rulers and chart axes. Pure, tested in scale.test.ts.

export interface Ticks { major: number[]; minor: number[]; step: number }

/** Round steps (1, 2, 5 x 10^n) inside [lo, hi], aiming for about `count` labelled ticks, with minors between. */
export function niceTicks(lo: number, hi: number, count = 3): Ticks {
  if (!(hi > lo) || count < 1) return { major: [], minor: [], step: 0 };
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw * 0.999) ?? 10 * mag;
  const major = multiples(lo, hi, step);
  const minor = multiples(lo, hi, step / 5).filter((v) => !major.some((m) => Math.abs(m - v) < step / 100));
  return { major, minor, step };
}

/** Every multiple of `step` inside [lo, hi], without float noise. */
export function multiples(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(Math.round(i * step * 1e6) / 1e6 + 0); // + 0 turns -0 into 0
  return out;
}

/** Percent of the way from lo to hi, clamped to 0..100. */
export function pct(v: number, lo: number, hi: number): number {
  return hi > lo ? Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100)) : 0;
}

/** Keeps the labels that fit, newest (last) first, so two never overlap. `xs` ascend. */
export function spaced(xs: number[], minGap: number): boolean[] {
  const keep = xs.map(() => false);
  let last = Number.POSITIVE_INFINITY;
  for (let i = xs.length - 1; i >= 0; i--) {
    if (last - xs[i] < minGap) continue;
    keep[i] = true;
    last = xs[i];
  }
  return keep;
}

/** The trophy ruler's range in lb: every threshold and the marker, with a little room at both ends. */
export function rulerDomain(thresholds: number[], ...markers: number[]): [number, number] {
  const lo = Math.min(...thresholds, ...markers);
  const hi = Math.max(...thresholds, ...markers);
  const room = Math.max(5, (hi - lo) * 0.08);
  return [Math.max(0, lo - room), hi + room];
}
