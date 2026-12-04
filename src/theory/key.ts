import { type Chord, type ChordQuality, makeChord } from "./chord";
import { flatName, mod12, type PitchClass, sharpName, transpose } from "./note";
import { isMinorish, scaleName, scalePitchClasses, type ScaleType } from "./scale";

export type HarmonicFunction = "Tonic" | "Predominant" | "Dominant";

export interface DiatonicChord {
  degree: number; // 1…7
  chord: Chord;
  roman: string;
  fn: HarmonicFunction;
}

export interface Key {
  tonic: PitchClass;
  scale: ScaleType;
  /** Force flat/sharp spelling; when undefined a sensible default is chosen. */
  preferFlatSpelling?: boolean;
}

export const makeKey = (tonic: PitchClass, scale: ScaleType = "major", preferFlatSpelling?: boolean): Key => ({
  tonic,
  scale,
  preferFlatSpelling,
});

/** Clockwise order from C in perfect fifths (0 = C, 1 = G, … 11 = F). */
export const FIFTHS_ORDER: PitchClass[] = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
export const fifthsFromC = (pc: PitchClass) => Math.max(0, FIFTHS_ORDER.indexOf(mod12(pc)));

const DIATONIC_OFFSETS: Partial<Record<ScaleType, number>> = {
  major: 0,
  dorian: 2,
  phrygian: 4,
  lydian: 5,
  mixolydian: 7,
  naturalMinor: 9,
  locrian: 11,
};

/** Root of the major key sharing this key's signature. */
export function equivalentMajorRoot(k: Key): PitchClass {
  const off = DIATONIC_OFFSETS[k.scale];
  if (off !== undefined) return transpose(k.tonic, -off);
  if (isMinorish(k.scale)) return transpose(k.tonic, 3);
  return k.tonic;
}

/** C…F♯ read as 0–6 sharps; the far side (C♯…F) reads as 5–1 flats. */
export function keySignature(k: Key): { count: number; isFlat: boolean } {
  const n = fifthsFromC(equivalentMajorRoot(k));
  if (n <= 6) return { count: n, isFlat: false };
  return { count: 12 - n, isFlat: true };
}

export function prefersFlats(k: Key): boolean {
  if (k.preferFlatSpelling !== undefined) return k.preferFlatSpelling;
  const s = keySignature(k);
  return s.isFlat && s.count > 0;
}

export function signatureText(k: Key): string {
  const s = keySignature(k);
  if (s.count === 0) return "no sharps or flats";
  return `${s.count} ${s.isFlat ? "flat" : "sharp"}${s.count === 1 ? "" : "s"}`;
}

export function accidentalNames(k: Key): string[] {
  const s = keySignature(k);
  const sharps = ["F♯", "C♯", "G♯", "D♯", "A♯", "E♯", "B♯"];
  const flats = ["B♭", "E♭", "A♭", "D♭", "G♭", "C♭", "F♭"];
  return (s.isFlat ? flats : sharps).slice(0, s.count);
}

const rootName = (k: Key) => (prefersFlats(k) ? flatName(k.tonic) : sharpName(k.tonic));

export function keyName(k: Key): string {
  return `${rootName(k)} ${scaleName(k.scale)}`;
}

export function keyShortName(k: Key): string {
  const root = rootName(k);
  if (k.scale === "major") return root;
  if (k.scale === "naturalMinor") return `${root}m`;
  return `${root} ${scaleName(k.scale)}`;
}

export function relativeKey(k: Key): Key {
  if (k.scale === "major") return makeKey(transpose(k.tonic, 9), "naturalMinor");
  if (k.scale === "naturalMinor") return makeKey(transpose(k.tonic, 3), "major");
  return makeKey(equivalentMajorRoot(k), "major");
}

export const parallelKey = (k: Key): Key => makeKey(k.tonic, k.scale === "major" ? "naturalMinor" : "major");

export const ROMAN_BASE = ["I", "II", "III", "IV", "V", "VI", "VII"];

export function identifyQuality(pcs: PitchClass[]): ChordQuality {
  if (pcs.length === 0) return "major";
  const root = pcs[0];
  const set = new Set(pcs.map((p) => mod12(p - root)));
  const has = (...xs: number[]) => xs.every((x) => set.has(x));
  if (has(0, 4, 7)) {
    if (set.has(11)) return "major7";
    if (set.has(10)) return "dominant7";
    return "major";
  }
  if (has(0, 3, 7)) {
    if (set.has(10)) return "minor7";
    if (set.has(11)) return "minorMajor7";
    return "minor";
  }
  if (has(0, 3, 6)) {
    if (set.has(10)) return "halfDiminished7";
    if (set.has(9)) return "diminished7";
    return "diminished";
  }
  if (has(0, 4, 8)) return "augmented";
  return "major";
}

export function romanNumeral(base: string, quality: ChordQuality, sevenths: boolean): string {
  const lower: ChordQuality[] = [
    "minor",
    "minor7",
    "minor6",
    "minor9",
    "minorMajor7",
    "diminished",
    "halfDiminished7",
    "diminished7",
  ];
  let numeral = lower.includes(quality) ? base.toLowerCase() : base;
  switch (quality) {
    case "diminished":
      numeral += "°";
      break;
    case "halfDiminished7":
      numeral += "ø7";
      break;
    case "diminished7":
      numeral += "°7";
      break;
    case "augmented":
    case "augmented7":
      numeral += "+";
      break;
    case "major7":
      numeral += sevenths ? "maj7" : "";
      break;
    case "dominant7":
    case "minor7":
      numeral += sevenths ? "7" : "";
      break;
    default:
      break;
  }
  return numeral;
}

export function functionFor(degree: number): HarmonicFunction {
  switch (degree) {
    case 2:
    case 4:
      return "Predominant";
    case 5:
    case 7:
      return "Dominant";
    default:
      return "Tonic";
  }
}

export function diatonicChords(k: Key, sevenths = false): DiatonicChord[] {
  const pcs = scalePitchClasses(k.tonic, k.scale);
  if (pcs.length !== 7) return [];
  const stack = sevenths ? 4 : 3;
  return pcs.map((root, degree) => {
    const chordPCs = Array.from({ length: stack }, (_, i) => pcs[(degree + i * 2) % 7]);
    const quality = identifyQuality(chordPCs);
    return {
      degree: degree + 1,
      chord: makeChord(root, quality),
      roman: romanNumeral(ROMAN_BASE[degree], quality, sevenths),
      fn: functionFor(degree + 1),
    };
  });
}

/** Clockwise position on the wheel (0 = C / A minor). */
export const circlePosition = (k: Key) => fifthsFromC(equivalentMajorRoot(k));

export const CIRCLE_OF_FIFTHS_MAJORS: Key[] = (
  [
    [0, false],
    [7, false],
    [2, false],
    [9, false],
    [4, false],
    [11, false],
    [6, false],
    [1, true],
    [8, true],
    [3, true],
    [10, true],
    [5, true],
  ] as [PitchClass, boolean][]
).map(([pc, flat]) => makeKey(pc, "major", flat));
