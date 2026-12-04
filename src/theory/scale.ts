import { midiOf, type PitchClass, transpose } from "./note";

export type ScaleType =
  | "major"
  | "naturalMinor"
  | "harmonicMinor"
  | "melodicMinor"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "locrian"
  | "majorPentatonic"
  | "minorPentatonic"
  | "blues"
  | "wholeTone"
  | "chromatic";

interface ScaleInfo {
  name: string;
  intervals: number[];
}

export const SCALES: Record<ScaleType, ScaleInfo> = {
  major: { name: "Major (Ionian)", intervals: [0, 2, 4, 5, 7, 9, 11] },
  naturalMinor: { name: "Natural Minor (Aeolian)", intervals: [0, 2, 3, 5, 7, 8, 10] },
  harmonicMinor: { name: "Harmonic Minor", intervals: [0, 2, 3, 5, 7, 8, 11] },
  melodicMinor: { name: "Melodic Minor", intervals: [0, 2, 3, 5, 7, 9, 11] },
  dorian: { name: "Dorian", intervals: [0, 2, 3, 5, 7, 9, 10] },
  phrygian: { name: "Phrygian", intervals: [0, 1, 3, 5, 7, 8, 10] },
  lydian: { name: "Lydian", intervals: [0, 2, 4, 6, 7, 9, 11] },
  mixolydian: { name: "Mixolydian", intervals: [0, 2, 4, 5, 7, 9, 10] },
  locrian: { name: "Locrian", intervals: [0, 1, 3, 5, 6, 8, 10] },
  majorPentatonic: { name: "Major Pentatonic", intervals: [0, 2, 4, 7, 9] },
  minorPentatonic: { name: "Minor Pentatonic", intervals: [0, 3, 5, 7, 10] },
  blues: { name: "Blues", intervals: [0, 3, 5, 6, 7, 10] },
  wholeTone: { name: "Whole Tone", intervals: [0, 2, 4, 6, 8, 10] },
  chromatic: { name: "Chromatic", intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

export const SCALE_TYPES = Object.keys(SCALES) as ScaleType[];

export const DIATONIC_MODES: ScaleType[] = [
  "major",
  "dorian",
  "phrygian",
  "lydian",
  "mixolydian",
  "naturalMinor",
  "locrian",
];

export const scaleName = (t: ScaleType) => SCALES[t].name;
export const scaleIntervals = (t: ScaleType) => SCALES[t].intervals;

/** Step pattern (in semitones) between consecutive scale tones, wrapping to the octave. */
export function stepPattern(t: ScaleType): number[] {
  const ints = [...scaleIntervals(t), 12];
  return ints.slice(1).map((v, i) => v - ints[i]);
}

export const isHeptatonic = (t: ScaleType) => scaleIntervals(t).length === 7;
export const isDiatonicMode = (t: ScaleType) => DIATONIC_MODES.includes(t);
export const isMinorish = (t: ScaleType) => {
  const ints = scaleIntervals(t);
  return ints.includes(3) && !ints.includes(4);
};

/** Scale-degree labels (1, ♭3, ♯4, …) relative to a major reference. */
export function degreeLabels(t: ScaleType): string[] {
  const majorRef = [0, 2, 4, 5, 7, 9, 11];
  return scaleIntervals(t).map((semi, idx) => {
    const degreeIndex = Math.min(idx, majorRef.length - 1);
    const diff = semi - majorRef[degreeIndex];
    const acc = diff === 0 ? "" : diff < 0 ? "♭".repeat(-diff) : "♯".repeat(diff);
    return `${acc}${degreeIndex + 1}`;
  });
}

export function scalePitchClasses(root: PitchClass, t: ScaleType): PitchClass[] {
  return scaleIntervals(t).map((i) => transpose(root, i));
}

/** MIDI notes of the scale from an octave, by default one octave plus the top tonic. */
export function scaleNotes(root: PitchClass, t: ScaleType, octave: number, count?: number): number[] {
  const ints = scaleIntervals(t);
  const n = count ?? ints.length + 1;
  const base = midiOf(root, octave);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    out.push(base + ints[i % ints.length] + 12 * Math.floor(i / ints.length));
  }
  return out;
}

export const SCALE_DESCRIPTIONS: Partial<Record<ScaleType, string>> = {
  major: "Bright, resolved, the reference scale of Western tonal music (Ionian mode).",
  naturalMinor: "Dark and plaintive. Aeolian mode, the major scale started from its 6th degree.",
  harmonicMinor:
    "Natural minor with a raised 7th, restoring a strong leading tone and the V–i cadence. Exotic ♭6→7 leap.",
  melodicMinor:
    "Raised 6th and 7th ascending for smooth voice-leading to the tonic; jazz uses it in both directions.",
  dorian: "Minor with a bright raised 6th. Folk, modal jazz, 'So What'. Less sombre than natural minor.",
  phrygian: "Minor with a ♭2. Spanish/flamenco colour, metal. The ♭2→1 gives a strong downward pull.",
  lydian: "Major with a ♯4. Floating, dreamlike, film-score wonder. No tension toward the tonic.",
  mixolydian: "Major with a ♭7. Bluesy, dominant-flavoured; rock and Celtic music live here.",
  locrian: "Diminished tonic (♭2 and ♭5). Unstable, rarely a tonal centre; used over m7♭5 chords.",
  majorPentatonic:
    "Major scale without the 4th and 7th: no semitones, no dissonance. Ubiquitous in folk and pop melody.",
  minorPentatonic: "Minor scale without the 2nd and ♭6. The backbone of blues, rock and guitar soloing.",
  blues: "Minor pentatonic plus a chromatic ♭5 'blue note' for expressive bends.",
  wholeTone: "Six notes a whole step apart. Symmetrical, ambiguous, dream sequences and Debussy.",
  chromatic: "All twelve pitches. Used for passing tones and colour, not as a key centre.",
};
