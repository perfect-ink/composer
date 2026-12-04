import { useSyncExternalStore } from "react";
import { audio } from "../audio/engine";
import { DEFAULT_MIDI_OPTIONS, exportProgressionMidi, type MidiExportOptions } from "../midi/exporter";
import { keyShortName, makeKey, type Key } from "../theory/key";
import type { PitchClass } from "../theory/note";
import {
  DEFAULT_PROGRESSION_OPTIONS,
  generateProgression,
  type Progression,
  type ProgressionOptions,
  rerollChord,
} from "../theory/progression";
import { SplitMix64 } from "../theory/random";
import {
  emptyPattern,
  type RhythmPattern,
  rhythmPresets,
  sameTs,
  stepCount,
  type Subdivision,
  syncopate,
  type TimeSignature,
} from "../theory/rhythm";
import { SCALE_TYPES, type ScaleType } from "../theory/scale";

/** Shared app state: the working key, the progression, the rhythm and export options. */
export interface AppState {
  tonic: PitchClass;
  scaleType: ScaleType;
  options: ProgressionOptions;
  progression: Progression | null;
  playingChordIndex: number | null;
  isPlaying: boolean;
  arpeggiatePlayback: boolean;
  playbackTempo: number;
  beatsPerChord: number;
  timeSignature: TimeSignature;
  subdivision: Subdivision;
  rhythmPattern: RhythmPattern;
  syncopation: number;
  useRhythmInPlayback: boolean;
  midiOptions: MidiExportOptions;
}

const STORAGE_KEY = "inspirato:prefs:v1";

type Persisted = Pick<
  AppState,
  "tonic" | "scaleType" | "options" | "arpeggiatePlayback" | "playbackTempo" | "beatsPerChord" | "useRhythmInPlayback" | "midiOptions"
>;

function loadPrefs(): Partial<Persisted> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw) as Partial<Persisted>;
    if (p.scaleType && !SCALE_TYPES.includes(p.scaleType)) delete p.scaleType;
    return p;
  } catch {
    return {};
  }
}

function savePrefs(s: AppState) {
  const p: Persisted = {
    tonic: s.tonic,
    scaleType: s.scaleType,
    options: s.options,
    arpeggiatePlayback: s.arpeggiatePlayback,
    playbackTempo: s.playbackTempo,
    beatsPerChord: s.beatsPerChord,
    useRhythmInPlayback: s.useRhythmInPlayback,
    midiOptions: s.midiOptions,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable (private mode) */
  }
}

const initialTs: TimeSignature = { numerator: 4, denominator: 4 };
const prefs = typeof localStorage === "undefined" ? {} : loadPrefs();

let state: AppState = {
  tonic: 0,
  scaleType: "major",
  progression: null,
  playingChordIndex: null,
  isPlaying: false,
  arpeggiatePlayback: false,
  playbackTempo: 100,
  beatsPerChord: 4,
  timeSignature: initialTs,
  subdivision: "sixteenth",
  rhythmPattern: rhythmPresets(initialTs)[0] ?? emptyPattern(initialTs, "sixteenth"),
  syncopation: 0,
  useRhythmInPlayback: true,
  ...prefs,
  options: { ...DEFAULT_PROGRESSION_OPTIONS, ...prefs.options },
  midiOptions: { ...DEFAULT_MIDI_OPTIONS, ...prefs.midiOptions },
};

const listeners = new Set<() => void>();
let saveTimer: number | undefined;

function set(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  if (typeof window !== "undefined") {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => savePrefs(state), 200);
  }
}

export const getState = () => state;

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const workingKey = (s: AppState = state): Key => makeKey(s.tonic, s.scaleType);

// ---- Progression ----

let seedCounter = BigInt(Date.now());
function nextRng() {
  seedCounter = BigInt.asUintN(64, seedCounter * 6364136223846793005n + 1442695040888963407n);
  return new SplitMix64(seedCounter);
}

export function regenerate() {
  const fresh = generateProgression(workingKey(), state.options, nextRng());
  const old = state.progression;
  if (old) {
    old.chords.forEach((c, i) => {
      if (c.locked && i < fresh.chords.length) fresh.chords[i] = c;
    });
  }
  set({ progression: fresh });
}

export function setKey(tonic: PitchClass, scaleType: ScaleType) {
  set({ tonic, scaleType });
  regenerate();
}

export function setOptions(patch: Partial<ProgressionOptions>) {
  const options = { ...state.options, ...patch };
  options.length = Math.max(2, Math.min(16, options.length));
  set({ options });
  regenerate();
}

export function rerollAt(index: number) {
  const prog = state.progression;
  if (!prog || index >= prog.chords.length || prog.chords[index].locked) return;
  const chords = [...prog.chords];
  chords[index] = rerollChord(prog, index, state.options, nextRng());
  set({ progression: { ...prog, chords } });
}

export function toggleLock(index: number) {
  const prog = state.progression;
  if (!prog || index >= prog.chords.length) return;
  const chords = prog.chords.map((c, i) => (i === index ? { ...c, locked: !c.locked } : c));
  set({ progression: { ...prog, chords } });
}

export const update = (patch: Partial<AppState>) => set(patch);

export function setMidiOptions(patch: Partial<MidiExportOptions>) {
  set({ midiOptions: { ...state.midiOptions, ...patch } });
}

// ---- Rhythm ----

let baseRhythm: RhythmPattern | null = null;

export function applyPreset(preset: RhythmPattern) {
  set({ rhythmPattern: preset, timeSignature: preset.timeSignature, subdivision: preset.subdivision, syncopation: 0 });
  baseRhythm = preset;
}

export function setMeter(ts: TimeSignature, sub: Subdivision) {
  let pattern = state.rhythmPattern;
  if (pattern.steps.length !== stepCount(ts, sub)) pattern = emptyPattern(ts, sub);
  pattern = { ...pattern, timeSignature: ts, subdivision: sub };
  set({ timeSignature: ts, subdivision: sub, rhythmPattern: pattern });
  baseRhythm = pattern;
}

/** Edit the grid directly; the edited grid becomes the base the syncopation slider works from. */
export function setRhythmPattern(pattern: RhythmPattern) {
  set({ rhythmPattern: pattern });
  baseRhythm = pattern;
}

export function captureRhythmBase() {
  baseRhythm = state.rhythmPattern;
}

export function setSyncopation(amount: number) {
  if (!baseRhythm || !sameTs(baseRhythm.timeSignature, state.rhythmPattern.timeSignature)) {
    baseRhythm = state.rhythmPattern;
  }
  const base = baseRhythm;
  const pattern = amount <= 0 ? base : syncopate(base, amount, new SplitMix64(Math.round(amount * 1000) + 7));
  set({ syncopation: amount, rhythmPattern: pattern });
}

// ---- Playback ----

export function playProgression() {
  const prog = state.progression;
  if (!prog) return;
  set({ isPlaying: true });
  audio.playProgression(prog, {
    rhythm: state.useRhythmInPlayback ? state.rhythmPattern : null,
    tempoBPM: state.playbackTempo,
    beatsPerChord: state.beatsPerChord,
    arpeggiate: state.arpeggiatePlayback,
    onChordStart: (i) => set({ playingChordIndex: i }),
    onFinish: () => set({ isPlaying: false, playingChordIndex: null }),
  });
}

export function stopPlayback() {
  audio.stopAll();
  set({ isPlaying: false, playingChordIndex: null });
}

export const togglePlayback = () => (state.isPlaying ? stopPlayback() : playProgression());

// ---- MIDI ----

export function makeMidi(): Uint8Array | null {
  if (!state.progression) return null;
  const opts = { ...state.midiOptions, tempoBPM: state.playbackTempo, beatsPerChord: state.beatsPerChord };
  return exportProgressionMidi(state.progression, opts.applyRhythm ? state.rhythmPattern : null, opts);
}

export function suggestedFileName(): string {
  const k = keyShortName(workingKey())
    .replace(/♯/g, "#")
    .replace(/♭/g, "b")
    .replace(/\s+/g, "-")
    .replace(/[()]/g, "");
  return `Inspirato-${k}-${state.options.length}chords.mid`;
}

regenerate();
