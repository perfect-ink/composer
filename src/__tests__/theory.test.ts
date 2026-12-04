import { describe, expect, it } from "vitest";
import { exportProgressionMidi, DEFAULT_MIDI_OPTIONS } from "../midi/exporter";
import { varLen } from "../midi/midiFile";
import { chordNotes, chordSymbol, makeChord } from "../theory/chord";
import { diatonicChords, keyShortName, makeKey, prefersFlats, relativeKey, signatureText } from "../theory/key";
import { DEFAULT_PROGRESSION_OPTIONS, generateProgression } from "../theory/progression";
import { SplitMix64 } from "../theory/random";
import { onsets, rhythmPresets, syncopate } from "../theory/rhythm";
import { degreeLabels, scaleNotes, stepPattern } from "../theory/scale";

describe("keys", () => {
  it("spells diatonic triads of C major", () => {
    const romans = diatonicChords(makeKey(0, "major")).map((d) => d.roman);
    expect(romans).toEqual(["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  });

  it("uses seventh numerals", () => {
    expect(diatonicChords(makeKey(0, "major"), true).map((d) => d.roman)).toEqual(["Imaj7", "ii7", "iii7", "IVmaj7", "V7", "vi7", "viiø7"]);
  });

  it("reads key signatures", () => {
    expect(signatureText(makeKey(7, "major"))).toBe("1 sharp");
    expect(signatureText(makeKey(5, "major"))).toBe("1 flat");
    expect(signatureText(makeKey(9, "naturalMinor"))).toBe("no sharps or flats");
    expect(prefersFlats(makeKey(3, "major"))).toBe(true);
    expect(keyShortName(relativeKey(makeKey(0, "major")))).toBe("Am");
  });
});

describe("chords and scales", () => {
  it("voices inversions", () => {
    expect(chordNotes(makeChord(0, "major", 1), 4)).toEqual([64, 67, 72]);
    expect(chordSymbol(makeChord(0, "major", 1))).toBe("C/E");
    expect(chordSymbol(makeChord(10, "minor7"), true)).toBe("B♭m7");
  });

  it("builds scales", () => {
    expect(scaleNotes(0, "major", 4)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(stepPattern("major")).toEqual([2, 2, 1, 2, 2, 2, 1]);
    expect(degreeLabels("dorian")).toEqual(["1", "2", "♭3", "4", "5", "6", "♭7"]);
  });
});

describe("progressions", () => {
  it("is reproducible from a seed and ends with a cadence", () => {
    const key = makeKey(0, "major");
    const a = generateProgression(key, DEFAULT_PROGRESSION_OPTIONS, new SplitMix64(42)).chords.map((c) => c.roman);
    const b = generateProgression(key, DEFAULT_PROGRESSION_OPTIONS, new SplitMix64(42)).chords.map((c) => c.roman);
    expect(a).toEqual(b);
    expect(a).toHaveLength(4);
    expect(a[0]).toBe("I");
    expect(a[3]).toBe("I");
  });

  it("returns no chords for non-heptatonic scales", () => {
    expect(generateProgression(makeKey(0, "blues"), DEFAULT_PROGRESSION_OPTIONS, new SplitMix64(1)).chords).toEqual([]);
  });

  it("matches the Swift SplitMix64 output", () => {
    // First output for seed 0 of the reference SplitMix64.
    expect(new SplitMix64(0).nextBigInt()).toBe(0xe220a8397b1dcdafn);
  });
});

describe("rhythm", () => {
  it("computes onsets with ties and swing", () => {
    const backbeat = rhythmPresets({ numerator: 4, denominator: 4 }).find((p) => p.name === "Swing eighths")!;
    const os = onsets(backbeat);
    expect(os).toHaveLength(8);
    expect(os[1].time).toBeCloseTo(0.5 + 0.5 * 0.6);
  });

  it("syncopation keeps the step count", () => {
    const p = rhythmPresets({ numerator: 4, denominator: 4 })[1];
    const s = syncopate(p, 1, new SplitMix64(7));
    expect(s.steps).toHaveLength(p.steps.length);
    expect(s.steps).not.toEqual(p.steps);
  });
});

describe("MIDI", () => {
  it("encodes variable-length quantities", () => {
    expect(varLen(0)).toEqual([0]);
    expect(varLen(0x7f)).toEqual([0x7f]);
    expect(varLen(0x80)).toEqual([0x81, 0x00]);
    expect(varLen(0x3fff)).toEqual([0xff, 0x7f]);
  });

  it("writes a format-1 file with tempo + chord + bass tracks", () => {
    const key = makeKey(0, "major");
    const prog = generateProgression(key, DEFAULT_PROGRESSION_OPTIONS, new SplitMix64(3));
    const bytes = exportProgressionMidi(prog, null, DEFAULT_MIDI_OPTIONS);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("MThd");
    expect(bytes[9]).toBe(1); // format 1
    expect(bytes[11]).toBe(3); // tempo + chords + bass
    expect((bytes[12] << 8) | bytes[13]).toBe(480);
  });
});
