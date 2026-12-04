import { SplitMix64 } from "./random";

export interface TimeSignature {
  numerator: number;
  denominator: number; // 2, 4, 8, 16
}

export const tsId = (ts: TimeSignature) => `${ts.numerator}/${ts.denominator}`;
export const tsFromId = (id: string): TimeSignature => {
  const [n, d] = id.split("/").map(Number);
  return { numerator: n, denominator: d };
};
export const sameTs = (a: TimeSignature, b: TimeSignature) =>
  a.numerator === b.numerator && a.denominator === b.denominator;

/** Beats per bar in quarter-note units. */
export const quarterBeatsPerBar = (ts: TimeSignature) => (ts.numerator * 4) / ts.denominator;

export const COMMON_TIME_SIGNATURES: TimeSignature[] = [
  [4, 4],
  [3, 4],
  [2, 4],
  [6, 8],
  [9, 8],
  [12, 8],
  [5, 4],
  [7, 8],
].map(([numerator, denominator]) => ({ numerator, denominator }));

export type Subdivision = "quarter" | "eighth" | "sixteenth" | "eighthTriplet";

export const SUBDIVISIONS: { id: Subdivision; name: string; stepsPerQuarter: number }[] = [
  { id: "quarter", name: "Quarter", stepsPerQuarter: 1 },
  { id: "eighth", name: "Eighth", stepsPerQuarter: 2 },
  { id: "sixteenth", name: "Sixteenth", stepsPerQuarter: 4 },
  { id: "eighthTriplet", name: "Eighth triplet", stepsPerQuarter: 3 },
];

export const stepsPerQuarter = (s: Subdivision) => SUBDIVISIONS.find((x) => x.id === s)!.stepsPerQuarter;

/** One cell of a rhythm grid. */
export interface RhythmStep {
  active: boolean;
  accent: boolean;
  /** Sustain into this step from the previous hit. */
  tie: boolean;
}

export interface RhythmPattern {
  name: string;
  timeSignature: TimeSignature;
  subdivision: Subdivision;
  steps: RhythmStep[];
  /** 0…0.66 (0 = straight, 0.66 = hard triplet swing) */
  swing: number;
}

export interface Onset {
  /** In quarter-note units from the bar start. */
  time: number;
  accent: boolean;
  durationSteps: number;
}

export function onsets(p: RhythmPattern): Onset[] {
  const stepDur = 1 / stepsPerQuarter(p.subdivision);
  const out: Onset[] = [];
  for (let i = 0; i < p.steps.length; i++) {
    if (!p.steps[i].active) continue;
    let dur = 1;
    for (let j = i + 1; j < p.steps.length && p.steps[j].tie && !p.steps[j].active; j++) dur++;
    let t = i * stepDur;
    // Swing works at the eighth-note level: the second eighth of each beat is delayed.
    // (The macOS app only swung odd sixteenths, so the "Swing eighths" preset had no effect.)
    if (p.swing > 0) {
      if (p.subdivision === "eighth" && i % 2 === 1) t += stepDur * p.swing;
      if (p.subdivision === "sixteenth" && i % 4 === 2) t += 2 * stepDur * p.swing;
    }
    out.push({ time: t, accent: p.steps[i].accent, durationSteps: dur });
  }
  return out;
}

export const stepCount = (ts: TimeSignature, sub: Subdivision) =>
  Math.round(quarterBeatsPerBar(ts) * stepsPerQuarter(sub));

const blankSteps = (n: number): RhythmStep[] =>
  Array.from({ length: n }, () => ({ active: false, accent: false, tie: false }));

export function emptyPattern(ts: TimeSignature, sub: Subdivision): RhythmPattern {
  return { name: "Custom", timeSignature: ts, subdivision: sub, steps: blankSteps(stepCount(ts, sub)), swing: 0 };
}

function makePattern(
  name: string,
  ts: TimeSignature,
  sub: Subdivision,
  active: number[],
  accents: number[] = [],
  ties: number[] = [],
  swing = 0,
): RhythmPattern {
  const n = stepCount(ts, sub);
  const steps = blankSteps(n);
  for (const i of active) if (i < n) steps[i].active = true;
  for (const i of accents) if (i < n) steps[i].accent = true;
  for (const i of ties) if (i < n) steps[i].tie = true;
  return { name, timeSignature: ts, subdivision: sub, steps, swing };
}

const range = (n: number, step = 1) => Array.from({ length: Math.ceil(n / step) }, (_, i) => i * step);

/** Preset grooves for a time signature. */
export function rhythmPresets(ts: TimeSignature): RhythmPattern[] {
  if (ts.denominator === 8 && ts.numerator % 3 === 0) {
    const sub: Subdivision = "eighth";
    const n = stepCount(ts, sub);
    const dotted = range(n, 3);
    return [
      makePattern("Compound pulse", ts, sub, dotted, [0]),
      makePattern("All eighths", ts, sub, range(n), dotted),
      makePattern("6/8 tresillo feel", ts, sub, [0, 2, 3, 5], [0, 3]),
    ];
  }
  const sub: Subdivision = "sixteenth";
  const n = stepCount(ts, sub);
  if (!(ts.numerator === 4 && ts.denominator === 4)) {
    return [makePattern("Straight pulse", ts, sub, range(n, stepsPerQuarter(sub)), [0])];
  }
  const m = (name: string, active: number[], accents: number[] = [], ties: number[] = [], swing = 0) =>
    makePattern(name, ts, sub, active, accents, ties, swing);
  return [
    m("Straight quarters", [0, 4, 8, 12], [0, 8]),
    m("Straight eighths", [0, 2, 4, 6, 8, 10, 12, 14], [0, 8]),
    m("Sixteenths", range(16), [0, 4, 8, 12]),
    m("Backbeat", [0, 4, 8, 12], [4, 12]),
    m("Four on the floor", [0, 4, 8, 12], [0, 4, 8, 12]),
    m("Tresillo (3+3+2)", [0, 3, 6], [0]),
    m("Son clave (3-2)", [0, 3, 6, 10, 12], [0, 6]),
    m("Rumba clave (3-2)", [0, 3, 7, 10, 12], [0, 7]),
    m("Bossa nova", [0, 3, 6, 10, 13], [0, 10]),
    m("Charleston", [0, 6], [0, 6]),
    m("Dembow", [0, 3, 4, 6, 8, 11, 12, 14], [0, 4, 8, 12]),
    m("Habanera", [0, 3, 4, 8, 12], [0]),
    m("Syncopated push", [0, 3, 6, 8, 11, 14], [3, 11], [4, 12]),
    m("Swing eighths", [0, 2, 4, 6, 8, 10, 12, 14], [0, 8], [], 0.6),
    m("Offbeat skank", [2, 6, 10, 14], [2, 10]),
  ];
}

/**
 * Push active onsets off the beat by up to `amount` (0…1): moves some downbeat
 * hits to a neighbouring off-beat step and adds ties, producing syncopation.
 */
export function syncopate(pattern: RhythmPattern, amount: number, rng: SplitMix64): RhythmPattern {
  if (amount <= 0) return pattern;
  const perBeat = stepsPerQuarter(pattern.subdivision);
  if (perBeat < 2) return pattern;
  const steps = pattern.steps.map((s) => ({ ...s }));
  for (let beat = 0; beat < steps.length; beat += perBeat) {
    if (beat + 1 >= steps.length) continue;
    const roll = rng.next();
    if (steps[beat].active && !steps[beat].accent && roll < amount) {
      if (beat - 1 >= 0 && !steps[beat - 1].active) {
        // Anticipate: move the hit earlier and tie across the beat …
        steps[beat - 1].active = true;
        steps[beat - 1].accent = steps[beat].accent;
        steps[beat].active = false;
        steps[beat].tie = true;
      } else if (!steps[beat + 1].active) {
        // … or delay it to the off-beat.
        steps[beat + 1].active = true;
        steps[beat + 1].accent = steps[beat].accent;
        steps[beat].active = false;
      }
    }
  }
  return { ...pattern, name: `${pattern.name} (syncopated)`, steps };
}
