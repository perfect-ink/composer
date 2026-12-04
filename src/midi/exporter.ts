import { chordBass, chordNotes } from "../theory/chord";
import { clampMidi, midiOf } from "../theory/note";
import type { Progression } from "../theory/progression";
import { SplitMix64 } from "../theory/random";
import { onsets, quarterBeatsPerBar, type RhythmPattern, stepsPerQuarter } from "../theory/rhythm";
import { MidiFile, MidiTrack } from "./midiFile";

export interface MidiExportOptions {
  tempoBPM: number;
  beatsPerChord: number; // in quarter notes
  includeChords: boolean;
  includeBass: boolean;
  includeArpeggio: boolean;
  applyRhythm: boolean;
  humanize: boolean;
  chordOctave: number;
  bassOctave: number;
  arpeggioOctave: number;
}

export const DEFAULT_MIDI_OPTIONS: MidiExportOptions = {
  tempoBPM: 100,
  beatsPerChord: 4,
  includeChords: true,
  includeBass: true,
  includeArpeggio: false,
  applyRhythm: true,
  humanize: true,
  chordOctave: 3,
  bassOctave: 2,
  arpeggioOctave: 4,
};

interface Hit {
  startTick: number;
  durationTick: number;
  accent: boolean;
}

function rhythmHits(rhythm: RhythmPattern | null, apply: boolean, spanTicks: number): Hit[] {
  const os = rhythm ? onsets(rhythm) : [];
  if (!apply || !rhythm || os.length === 0) return [{ startTick: 0, durationTick: spanTicks - 4, accent: true }];
  const barQ = quarterBeatsPerBar(rhythm.timeSignature);
  const stepQ = 1 / stepsPerQuarter(rhythm.subdivision);
  return os.map((o, i) => {
    const startTick = Math.floor((o.time / barQ) * spanTicks);
    const endQ = i + 1 < os.length ? os[i + 1].time : barQ;
    const tiedEnd = Math.min(endQ, o.time + o.durationSteps * stepQ);
    const endTick = Math.floor((Math.max(o.time + stepQ, tiedEnd) / barQ) * spanTicks);
    return { startTick, durationTick: Math.max(8, endTick - startTick - 4), accent: o.accent };
  });
}

export function exportProgressionMidi(
  progression: Progression,
  rhythm: RhythmPattern | null,
  options: MidiExportOptions,
): Uint8Array {
  const file = new MidiFile(480);
  const chordTicks = Math.round(options.beatsPerChord * file.ppq);
  const rng = new SplitMix64(0xc0ffee);
  const vel = (base: number) => clampMidi(options.humanize ? base + rng.int(-7, 7) : base);
  const jitter = (tick: number) => Math.max(0, options.humanize ? tick + rng.int(-6, 6) : tick);

  const chordTrack = new MidiTrack("Chords");
  chordTrack.addProgramChange(0, 0); // acoustic grand
  const bassTrack = new MidiTrack("Bass");
  bassTrack.addProgramChange(1, 33); // fingered bass
  const arpTrack = new MidiTrack("Arpeggio");
  arpTrack.addProgramChange(2, 4); // electric piano

  const hits = rhythmHits(rhythm, options.applyRhythm, chordTicks);

  progression.chords.forEach((pc, index) => {
    const barStart = index * chordTicks;
    const notes = chordNotes(pc.chord, options.chordOctave);
    const bass = midiOf(chordBass(pc.chord), options.bassOctave);

    for (const hit of hits) {
      const start = barStart + hit.startTick;
      const base = hit.accent ? 104 : 84;
      if (options.includeChords) {
        for (const n of notes) chordTrack.addNote(0, clampMidi(n), vel(base), jitter(start), hit.durationTick);
      }
      if (options.includeBass) bassTrack.addNote(1, clampMidi(bass), vel(base + 6), jitter(start), hit.durationTick);
    }

    if (options.includeArpeggio) {
      const arp = chordNotes(pc.chord, options.arpeggioOctave);
      const stepDur = Math.floor(chordTicks / 8);
      for (let i = 0; i < 8; i++) {
        const n = arp[i % arp.length] + Math.floor(i / arp.length) * 12;
        arpTrack.addNote(2, clampMidi(n), vel(74), jitter(barStart + i * stepDur), stepDur - 8);
      }
    }
  });

  if (options.includeChords) file.tracks.push(chordTrack);
  if (options.includeBass) file.tracks.push(bassTrack);
  if (options.includeArpeggio) file.tracks.push(arpTrack);

  return file.encode(options.tempoBPM, rhythm?.timeSignature ?? { numerator: 4, denominator: 4 });
}

/** Trigger a browser download of bytes as a .mid file. */
export function downloadMidi(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes as BlobPart], { type: "audio/midi" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
