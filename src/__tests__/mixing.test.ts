import { describe, expect, it } from "vitest";
import { AUDIBLE_MAX, AUDIBLE_MIN, assignLanes, formatHz, formatRange, freqToFraction, logTicks } from "../theory/frequency";
import { DRUMS, MASTERING, MIXING, SPECTRUM } from "../views/mixingContent";

describe("frequency helpers", () => {
  it("maps frequencies onto a log axis", () => {
    expect(freqToFraction(20)).toBe(0);
    expect(freqToFraction(20000)).toBe(1);
    expect(freqToFraction(632.4555)).toBeCloseTo(0.5, 4);
    expect(freqToFraction(5)).toBe(0);
    expect(freqToFraction(40000)).toBe(1);
  });

  it("formats frequencies and ranges", () => {
    expect(formatHz(80)).toBe("80 Hz");
    expect(formatHz(1500)).toBe("1.5 kHz");
    expect(formatHz(10000)).toBe("10 kHz");
    expect(formatRange(50, 80)).toBe("50–80 Hz");
    expect(formatRange(2000, 5000)).toBe("2–5 kHz");
    expect(formatRange(800, 1200)).toBe("800 Hz–1.2 kHz");
  });

  it("builds 1-2-5 ticks", () => {
    expect(logTicks()).toEqual([20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]);
  });

  it("puts overlapping ranges in separate lanes", () => {
    expect(assignLanes([{ low: 20, high: 100 }, { low: 50, high: 200 }, { low: 100, high: 300 }, { low: 250, high: 400 }])).toEqual([0, 1, 0, 1]);
  });
});

describe("mixing guide content", () => {
  const charts = [...DRUMS.map((d) => ({ name: d.name, bands: d.bands })), { name: "Spectrum", bands: SPECTRUM }];

  it.each(charts)("$name bands are audible, ordered and labelled once", ({ bands }) => {
    expect(bands.length).toBeGreaterThan(0);
    bands.forEach((b, i) => {
      expect(b.low).toBeGreaterThanOrEqual(AUDIBLE_MIN);
      expect(b.high).toBeLessThanOrEqual(AUDIBLE_MAX);
      expect(b.high).toBeGreaterThan(b.low);
      expect(b.note.length).toBeGreaterThan(0);
      if (i > 0) expect(b.low).toBeGreaterThanOrEqual(bands[i - 1].low);
    });
    expect(new Set(bands.map((b) => b.label)).size).toBe(bands.length);
  });

  it("drum bands don't overlap, so the kit map fits on one lane per drum", () => {
    for (const d of DRUMS) expect(Math.max(...assignLanes(d.bands)), d.name).toBe(0);
  });

  it("has unique drum ids and non-empty notes", () => {
    expect(new Set(DRUMS.map((d) => d.id)).size).toBe(DRUMS.length);
    for (const c of [...MIXING, ...MASTERING]) expect(c.tips.length, c.title).toBeGreaterThan(0);
  });
});
