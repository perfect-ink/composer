/** Log-frequency helpers for EQ-style charts. Pure and deterministic. */

export const AUDIBLE_MIN = 20;
export const AUDIBLE_MAX = 20000;

/** Position of a frequency on a log axis, as a fraction 0–1 (clamped). */
export function freqToFraction(hz: number, min = AUDIBLE_MIN, max = AUDIBLE_MAX): number {
  const f = Math.min(Math.max(hz, min), max);
  return Math.log(f / min) / Math.log(max / min);
}

/** "80 Hz", "1.5 kHz", "10 kHz". */
export function formatHz(hz: number): string {
  if (hz < 1000) return `${Math.round(hz)} Hz`;
  const k = hz / 1000;
  return `${Number.isInteger(k) ? k : Number(k.toFixed(1))} kHz`;
}

/** "50–80 Hz", "2–5 kHz", "800 Hz–1.2 kHz". */
export function formatRange(low: number, high: number): string {
  if (low < 1000 && high < 1000) return `${Math.round(low)}–${formatHz(high)}`;
  if (low >= 1000) return `${formatHz(low).replace(" kHz", "")}–${formatHz(high)}`;
  return `${formatHz(low)}–${formatHz(high)}`;
}

/** Axis ticks on a 1-2-5 grid within the range. */
export function logTicks(min = AUDIBLE_MIN, max = AUDIBLE_MAX): number[] {
  const ticks: number[] = [];
  for (let decade = 1; decade <= max; decade *= 10) {
    for (const m of [1, 2, 5]) {
      const f = decade * m;
      if (f >= min && f <= max) ticks.push(f);
    }
  }
  return ticks;
}

/**
 * Assigns each range a lane so overlapping ranges never share one (greedy,
 * in input order). Returns the lane index per range.
 */
export function assignLanes(ranges: { low: number; high: number }[]): number[] {
  const laneEnds: number[] = [];
  return ranges.map(({ low, high }) => {
    let lane = laneEnds.findIndex((end) => end <= low);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = high;
    return lane;
  });
}
