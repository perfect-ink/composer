export interface Feature {
  path: string;
  name: string;
  blurb: string;
  group: "Create" | "Explore" | "Practice" | "Learn";
}

export const FEATURES: Feature[] = [
  { path: "progressions", name: "Chord Progressions", blurb: "Generate and export chord progressions", group: "Create" },
  { path: "rhythm", name: "Rhythm & Syncopation", blurb: "Grooves, subdivisions and syncopation", group: "Create" },
  { path: "circle-of-fifths", name: "Circle of Fifths", blurb: "Keys, signatures and relationships", group: "Explore" },
  { path: "scales", name: "Scales & Modes", blurb: "Scales, modes and their character", group: "Explore" },
  { path: "chords", name: "Chord Dictionary", blurb: "Build and hear any chord", group: "Explore" },
  { path: "piano", name: "Piano", blurb: "A playable keyboard", group: "Practice" },
  { path: "ear-training", name: "Ear Training", blurb: "Interval, chord and cadence drills", group: "Practice" },
  { path: "metronome", name: "Metronome", blurb: "Tempo, tap tempo and subdivisions", group: "Practice" },
  { path: "polyrhythm", name: "Polyrhythm", blurb: "A rotating geometric polyrhythm wheel", group: "Practice" },
  { path: "mixing", name: "Mix & Master", blurb: "Drum EQ maps, mixing and mastering notes", group: "Learn" },
  { path: "reference", name: "Reference", blurb: "Theory cards and glossary", group: "Learn" },
];

export const GROUPS = ["Create", "Explore", "Practice", "Learn"] as const;
