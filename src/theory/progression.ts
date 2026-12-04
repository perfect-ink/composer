import { type Chord, makeChord, qualityIntervals } from "./chord";
import { diatonicChords, type HarmonicFunction, type Key, ROMAN_BASE } from "./key";
import { transpose } from "./note";
import { SplitMix64 } from "./random";

/** One slot in a progression. Keeps the diatonic context so it can be re-rolled. */
export interface ProgressionChord {
  id: string;
  degree: number;
  chord: Chord;
  roman: string;
  fn: HarmonicFunction;
  locked: boolean;
  borrowed: boolean;
  /** e.g. 2 for V/ii */
  secondaryOf?: number;
}

export interface Progression {
  key: Key;
  chords: ProgressionChord[];
}

export type GenerationStyle = "functional" | "commonProgressions" | "randomDiatonic" | "pop" | "jazz";

export const GENERATION_STYLES: { id: GenerationStyle; name: string }[] = [
  { id: "functional", name: "Functional (weighted)" },
  { id: "commonProgressions", name: "Common progressions" },
  { id: "randomDiatonic", name: "Random diatonic" },
  { id: "pop", name: "Pop / 4-chord loops" },
  { id: "jazz", name: "Jazz (ii–V–I chains)" },
];

export interface ProgressionOptions {
  length: number;
  style: GenerationStyle;
  useSevenths: boolean;
  allowInversions: boolean;
  allowBorrowed: boolean;
  allowSecondaryDominants: boolean;
  startOnTonic: boolean;
  endWithCadence: boolean;
}

export const DEFAULT_PROGRESSION_OPTIONS: ProgressionOptions = {
  length: 4,
  style: "functional",
  useSevenths: false,
  allowInversions: false,
  allowBorrowed: false,
  allowSecondaryDominants: false,
  startOnTonic: true,
  endWithCadence: true,
};

/** Weighted transitions between scale degrees (1-indexed) for functional harmony. */
const TRANSITIONS: Record<number, [number, number][]> = {
  1: [[2, 0.2], [3, 0.1], [4, 0.28], [5, 0.24], [6, 0.18]],
  2: [[5, 0.55], [7, 0.15], [4, 0.15], [3, 0.15]],
  3: [[6, 0.4], [4, 0.3], [2, 0.15], [1, 0.15]],
  4: [[5, 0.45], [1, 0.2], [2, 0.15], [6, 0.1], [3, 0.1]],
  5: [[1, 0.55], [6, 0.25], [4, 0.12], [3, 0.08]],
  6: [[4, 0.3], [2, 0.3], [5, 0.2], [3, 0.1], [1, 0.1]],
  7: [[1, 0.75], [6, 0.15], [3, 0.1]],
};

export const NAMED_PROGRESSIONS: { name: string; degrees: number[] }[] = [
  { name: "I–V–vi–IV (axis)", degrees: [1, 5, 6, 4] },
  { name: "I–IV–V–I", degrees: [1, 4, 5, 1] },
  { name: "ii–V–I", degrees: [2, 5, 1] },
  { name: "I–vi–IV–V (50s)", degrees: [1, 6, 4, 5] },
  { name: "vi–IV–I–V", degrees: [6, 4, 1, 5] },
  { name: "I–V–vi–iii–IV–I–IV–V (Pachelbel)", degrees: [1, 5, 6, 3, 4, 1, 4, 5] },
  { name: "12-bar blues", degrees: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5] },
  { name: "I–IV–vi–V", degrees: [1, 4, 6, 5] },
  { name: "Andalusian i–VII–VI–V", degrees: [1, 7, 6, 5] },
  { name: "I–iii–IV–iv", degrees: [1, 3, 4, 4] },
];

let idCounter = 0;
const nextId = () => `pc${++idCounter}`;

const normDegree = (deg: number) => ((((deg - 1) % 7) + 7) % 7) + 1;

function weightedPick(choices: [number, number][], rng: SplitMix64): number {
  const total = choices.reduce((s, [, w]) => s + w, 0);
  let r = rng.next() * total;
  for (const [value, weight] of choices) {
    if (r < weight) return value;
    r -= weight;
  }
  return choices[choices.length - 1]?.[0] ?? 1;
}

function fit(pattern: number[], length: number): number[] {
  if (pattern.length >= length) return pattern.slice(0, length);
  return Array.from({ length }, (_, i) => pattern[i % pattern.length]);
}

function functionalWalk(length: number, options: ProgressionOptions, rng: SplitMix64): number[] {
  const out = [options.startOnTonic ? 1 : rng.int(1, 7)];
  while (out.length < length) out.push(weightedPick(TRANSITIONS[out[out.length - 1]] ?? [[1, 1]], rng));
  return out;
}

function jazzChain(length: number, rng: SplitMix64): number[] {
  const cells = [[2, 5, 1], [2, 5, 6], [3, 6, 2], [1, 6, 2, 5]];
  const out: number[] = [];
  while (out.length < length) out.push(...rng.pick(cells));
  return out.slice(0, length);
}

function applyBorrowed(pc: ProgressionChord, key: Key, sevenths: boolean): void {
  // Borrow from the parallel mode: ♭III, ♭VI, ♭VII, iv, ii°.
  const parallelIsMinor = key.scale === "major";
  if (pc.degree === 4 && parallelIsMinor) {
    pc.chord = { ...pc.chord, quality: sevenths ? "minor7" : "minor" };
    pc.roman = sevenths ? "iv7" : "iv";
  } else if (pc.degree === 6 && parallelIsMinor) {
    pc.chord = makeChord(transpose(key.tonic, 8), sevenths ? "major7" : "major");
    pc.roman = "♭VI";
  } else if (pc.degree === 3 && parallelIsMinor) {
    pc.chord = makeChord(transpose(key.tonic, 3), "major");
    pc.roman = "♭III";
  } else if (pc.degree === 7) {
    pc.chord = makeChord(transpose(key.tonic, 10), sevenths ? "dominant7" : "major");
    pc.roman = "♭VII";
  } else if (pc.degree === 2 && parallelIsMinor) {
    pc.chord = { ...pc.chord, quality: "diminished" };
    pc.roman = "ii°";
  } else {
    return;
  }
  pc.borrowed = true;
}

export function generateProgression(key: Key, options: ProgressionOptions, rng: SplitMix64): Progression {
  const diatonic = diatonicChords(key, options.useSevenths);
  if (diatonic.length !== 7) return { key, chords: [] };

  let degrees: number[];
  switch (options.style) {
    case "commonProgressions":
      degrees = fit(rng.pick(NAMED_PROGRESSIONS).degrees, options.length);
      break;
    case "pop":
      degrees = fit(rng.pick([[1, 5, 6, 4], [6, 4, 1, 5], [1, 6, 4, 5], [4, 1, 5, 6], [1, 4, 6, 5]]), options.length);
      break;
    case "jazz":
      degrees = jazzChain(options.length, rng);
      break;
    case "randomDiatonic":
      degrees = Array.from({ length: options.length }, () => rng.int(1, 7));
      break;
    default:
      degrees = functionalWalk(options.length, options, rng);
  }

  if (options.startOnTonic && degrees.length > 0) degrees[0] = 1;
  if (options.endWithCadence && degrees.length >= 2 && options.style !== "commonProgressions") {
    degrees[degrees.length - 1] = 1;
    degrees[degrees.length - 2] = rng.pick([5, 4, 7]);
  }

  const chords = degrees.map((deg, i) => {
    const d = normDegree(deg);
    const dc = diatonic[d - 1];
    const pc: ProgressionChord = {
      id: nextId(),
      degree: d,
      chord: { ...dc.chord },
      roman: dc.roman,
      fn: dc.fn,
      locked: false,
      borrowed: false,
    };
    if (options.allowSecondaryDominants && i < degrees.length - 1 && d !== 1 && rng.next() < 0.22) {
      pc.chord = makeChord(transpose(dc.chord.root, 7), options.useSevenths ? "dominant7" : "major");
      pc.roman = `V${options.useSevenths ? "7" : ""}/${ROMAN_BASE[d - 1]}`;
      pc.secondaryOf = d;
      pc.fn = "Dominant";
    } else if (options.allowBorrowed && rng.next() < 0.16) {
      applyBorrowed(pc, key, options.useSevenths);
    }
    if (options.allowInversions && rng.next() < 0.35) {
      pc.chord = { ...pc.chord, inversion: rng.int(1, Math.max(1, qualityIntervals(pc.chord.quality).length - 1)) };
    }
    return pc;
  });
  return { key, chords };
}

/** Re-roll a single slot, keeping a musical relationship to the previous chord. */
export function rerollChord(
  progression: Progression,
  index: number,
  options: ProgressionOptions,
  rng: SplitMix64,
): ProgressionChord {
  const diatonic = diatonicChords(progression.key, options.useSevenths);
  const prevDegree = index > 0 ? progression.chords[index - 1].degree : 1;
  const d = normDegree(weightedPick(TRANSITIONS[prevDegree] ?? [[1, 1]], rng));
  const dc = diatonic[d - 1];
  return { id: nextId(), degree: d, chord: { ...dc.chord }, roman: dc.roman, fn: dc.fn, locked: false, borrowed: false };
}
