export const INTERVAL_NAMES: { short: string; long: string }[] = [
  { short: "P1", long: "Perfect unison" },
  { short: "m2", long: "Minor 2nd" },
  { short: "M2", long: "Major 2nd" },
  { short: "m3", long: "Minor 3rd" },
  { short: "M3", long: "Major 3rd" },
  { short: "P4", long: "Perfect 4th" },
  { short: "TT", long: "Tritone" },
  { short: "P5", long: "Perfect 5th" },
  { short: "m6", long: "Minor 6th" },
  { short: "M6", long: "Major 6th" },
  { short: "m7", long: "Minor 7th" },
  { short: "M7", long: "Major 7th" },
];

export const intervalShortName = (semitones: number) => INTERVAL_NAMES[Math.abs(semitones) % 12].short;

export function intervalLongName(semitones: number): string {
  const base = INTERVAL_NAMES[Math.abs(semitones) % 12].long;
  const octaves = Math.floor(Math.abs(semitones) / 12);
  if (octaves === 0) return base;
  return `${base} + ${octaves} octave${octaves === 1 ? "" : "s"}`;
}

/** Whole/half-step spelling used by the scale explorer. */
export function stepSpelling(semitones: number): string {
  switch (semitones) {
    case 1:
      return "H";
    case 2:
      return "W";
    case 3:
      return "W+H";
    default:
      return `${semitones}st`;
  }
}
