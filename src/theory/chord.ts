import { midiOf, pcName, type PitchClass, transpose } from "./note";

export type ChordQuality =
  | "major"
  | "minor"
  | "diminished"
  | "augmented"
  | "sus2"
  | "sus4"
  | "major6"
  | "minor6"
  | "dominant7"
  | "major7"
  | "minor7"
  | "minorMajor7"
  | "halfDiminished7"
  | "diminished7"
  | "augmented7"
  | "dominant9"
  | "major9"
  | "minor9"
  | "add9"
  | "dominant11"
  | "dominant13";

interface QualityInfo {
  name: string;
  suffix: string;
  intervals: number[];
}

export const QUALITIES: Record<ChordQuality, QualityInfo> = {
  major: { name: "Major", suffix: "", intervals: [0, 4, 7] },
  minor: { name: "Minor", suffix: "m", intervals: [0, 3, 7] },
  diminished: { name: "Diminished", suffix: "°", intervals: [0, 3, 6] },
  augmented: { name: "Augmented", suffix: "+", intervals: [0, 4, 8] },
  sus2: { name: "Sus2", suffix: "sus2", intervals: [0, 2, 7] },
  sus4: { name: "Sus4", suffix: "sus4", intervals: [0, 5, 7] },
  major6: { name: "6", suffix: "6", intervals: [0, 4, 7, 9] },
  minor6: { name: "m6", suffix: "m6", intervals: [0, 3, 7, 9] },
  dominant7: { name: "7", suffix: "7", intervals: [0, 4, 7, 10] },
  major7: { name: "maj7", suffix: "maj7", intervals: [0, 4, 7, 11] },
  minor7: { name: "m7", suffix: "m7", intervals: [0, 3, 7, 10] },
  minorMajor7: { name: "mMaj7", suffix: "mMaj7", intervals: [0, 3, 7, 11] },
  halfDiminished7: { name: "m7♭5", suffix: "m7♭5", intervals: [0, 3, 6, 10] },
  diminished7: { name: "dim7", suffix: "°7", intervals: [0, 3, 6, 9] },
  augmented7: { name: "7♯5", suffix: "7♯5", intervals: [0, 4, 8, 10] },
  dominant9: { name: "9", suffix: "9", intervals: [0, 4, 7, 10, 14] },
  major9: { name: "maj9", suffix: "maj9", intervals: [0, 4, 7, 11, 14] },
  minor9: { name: "m9", suffix: "m9", intervals: [0, 3, 7, 10, 14] },
  add9: { name: "add9", suffix: "add9", intervals: [0, 4, 7, 14] },
  dominant11: { name: "11", suffix: "11", intervals: [0, 4, 7, 10, 14, 17] },
  dominant13: { name: "13", suffix: "13", intervals: [0, 4, 7, 10, 14, 21] },
};

export const CHORD_QUALITIES = Object.keys(QUALITIES) as ChordQuality[];

export const qualityIntervals = (q: ChordQuality) => QUALITIES[q].intervals;

const FORMULA_NAMES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♯5", "6", "♭7", "7"];
export const qualityFormula = (q: ChordQuality) =>
  qualityIntervals(q)
    .map((i) => FORMULA_NAMES[i % 12])
    .join(" – ");

export interface Chord {
  root: PitchClass;
  quality: ChordQuality;
  /** 0 = root position, 1 = first inversion, … */
  inversion: number;
}

export const makeChord = (root: PitchClass, quality: ChordQuality, inversion = 0): Chord => ({
  root,
  quality,
  inversion,
});

export const chordPitchClasses = (c: Chord): PitchClass[] =>
  qualityIntervals(c.quality).map((i) => transpose(c.root, i));

export function chordBass(c: Chord): PitchClass {
  const ints = qualityIntervals(c.quality);
  return transpose(c.root, ints[c.inversion % ints.length]);
}

export function chordSymbol(c: Chord, preferFlats = false): string {
  let s = pcName(c.root, preferFlats) + QUALITIES[c.quality].suffix;
  if (c.inversion > 0) s += "/" + pcName(chordBass(c), preferFlats);
  return s;
}

/** Voiced MIDI notes, applying the inversion by lifting lower voices an octave. */
export function chordNotes(c: Chord, octave = 3): number[] {
  const semis = [...qualityIntervals(c.quality)];
  const turns = c.inversion % Math.max(1, semis.length);
  for (let i = 0; i < turns; i++) semis.push(semis.shift()! + 12);
  const base = midiOf(c.root, octave);
  return semis.map((s) => base + s);
}

export const chordNoteNames = (c: Chord, preferFlats = false) =>
  chordPitchClasses(c).map((pc) => pcName(pc, preferFlats));
