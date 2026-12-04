/** A pitch class: an integer 0…11 where C = 0. Octave-independent. */
export type PitchClass = number;

export const PITCH_CLASSES: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

export const sharpName = (pc: PitchClass) => SHARP_NAMES[mod12(pc)];
export const flatName = (pc: PitchClass) => FLAT_NAMES[mod12(pc)];

/** Name a pitch class with sharps or flats. */
export const pcName = (pc: PitchClass, preferFlats = false) =>
  preferFlats ? flatName(pc) : sharpName(pc);

export const transpose = (pc: PitchClass, semitones: number): PitchClass => mod12(pc + semitones);

/** MIDI note number for a pitch class in an octave. Middle C (C4) = 60. */
export const midiOf = (pc: PitchClass, octave: number) => (octave + 1) * 12 + mod12(pc);

export const clampMidi = (m: number) => Math.max(0, Math.min(127, Math.round(m)));

export const pcOfMidi = (midi: number): PitchClass => mod12(midi);
export const octaveOfMidi = (midi: number) => Math.floor(midi / 12) - 1;

export const midiName = (midi: number, preferFlats = false, withOctave = true) => {
  const n = pcName(pcOfMidi(midi), preferFlats);
  return withOctave ? `${n}${octaveOfMidi(midi)}` : n;
};

/** Concert pitch frequency (A4 = 440 Hz). */
export const frequencyOf = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
