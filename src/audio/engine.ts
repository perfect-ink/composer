import { chordNotes } from "../theory/chord";
import { frequencyOf } from "../theory/note";
import type { Progression } from "../theory/progression";
import { onsets, quarterBeatsPerBar, type RhythmPattern } from "../theory/rhythm";

/**
 * Web Audio playback. A small additive "electric piano" synth stands in for the
 * General MIDI soundbank the macOS app used, so nothing has to be downloaded.
 * All note timing runs on the audio clock; UI callbacks use timers that are
 * cleared by stopAll().
 */

interface Voice {
  oscs: OscillatorNode[];
  gain: GainNode;
  end: number;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices = new Set<Voice>();
  private held = new Map<number, Voice>();
  private timers: number[] = [];

  /** Create or resume the AudioContext. Browsers allow this only after a user gesture. */
  get context(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor({ latencyHint: "interactive" });
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(comp).connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  get now(): number {
    return this.context.currentTime;
  }

  private out(): GainNode {
    void this.context;
    return this.master!;
  }

  /** Start a piano-like voice. `sustain` keeps it ringing until released. */
  private startVoice(midi: number, velocity: number, at: number, sustain: boolean): Voice {
    const ctx = this.context;
    const v = Math.max(0, Math.min(127, velocity)) / 127;
    const peak = 0.22 * v * v + 0.03;
    const f = frequencyOf(midi);

    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(12000, f * (4 + 8 * v)), at);
    filter.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 2.5), at + 1.2);
    filter.Q.value = 0.4;

    const partials: [OscillatorType, number, number][] = [
      ["triangle", 1, 1],
      ["sine", 2, 0.35],
      ["sine", 3, 0.12],
    ];
    const oscs = partials.map(([type, mult, amp]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * mult;
      const g = ctx.createGain();
      g.gain.value = amp;
      o.connect(g).connect(filter);
      o.start(at);
      return o;
    });
    filter.connect(gain).connect(this.out());

    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
    // Piano-style decay toward a low sustain level.
    gain.gain.setTargetAtTime(sustain ? peak * 0.35 : peak * 0.25, at + 0.01, 0.35);

    const voice: Voice = { oscs, gain, end: Infinity };
    this.voices.add(voice);
    oscs[0].onended = () => this.voices.delete(voice);
    return voice;
  }

  private releaseVoice(voice: Voice, at: number, release = 0.18) {
    if (voice.end <= at) return;
    voice.end = at + release * 5;
    voice.gain.gain.cancelScheduledValues(at);
    voice.gain.gain.setTargetAtTime(0.0001, at, release);
    for (const o of voice.oscs) {
      try {
        o.stop(voice.end);
      } catch {
        /* already stopped */
      }
    }
  }

  /** Play a single note now (or `delay` seconds from now) for `duration` seconds. */
  play(midi: number, velocity = 90, duration = 0.6, delay = 0) {
    const at = this.now + Math.max(0, delay);
    const v = this.startVoice(midi, velocity, at, false);
    this.releaseVoice(v, at + duration);
  }

  playChord(notes: number[], velocity = 84, duration = 1.2, delay = 0) {
    for (const n of notes) this.play(n, velocity, duration, delay);
  }

  playSequence(notes: number[], noteDuration = 0.4, gap = 0) {
    this.stopAll();
    notes.forEach((n, i) => this.play(n, 90, noteDuration, i * (noteDuration + gap)));
  }

  noteOn(midi: number, velocity = 96) {
    if (this.held.has(midi)) return;
    this.held.set(midi, this.startVoice(midi, velocity, this.now, true));
  }

  noteOff(midi: number) {
    const v = this.held.get(midi);
    if (!v) return;
    this.held.delete(midi);
    this.releaseVoice(v, this.now, 0.12);
  }

  /** A short woodblock-like click for metronome and polyrhythm. */
  click(midi: number, velocity: number, at: number, duration = 0.08) {
    const ctx = this.context;
    const v = Math.max(0, Math.min(127, velocity)) / 127;
    const f = frequencyOf(midi);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f * 1.5, at);
    osc.frequency.exponentialRampToValueAtTime(f, at + 0.02);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.5 * v * v + 0.02, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(g).connect(this.out());
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  private later(seconds: number, fn: () => void) {
    this.timers.push(window.setTimeout(fn, Math.max(0, seconds * 1000)));
  }

  /** Play a progression. Returns its total duration in seconds. */
  playProgression(
    progression: Progression,
    opts: {
      rhythm: RhythmPattern | null;
      tempoBPM: number;
      beatsPerChord: number;
      arpeggiate: boolean;
      onChordStart?: (index: number) => void;
      onFinish?: () => void;
    },
  ): number {
    this.stopAll();
    const t0 = this.now + 0.05;
    const chordSec = opts.beatsPerChord * (60 / Math.max(1, opts.tempoBPM));
    const os = opts.rhythm ? onsets(opts.rhythm) : [];
    let cursor = 0;

    progression.chords.forEach((pc, index) => {
      const start = cursor;
      const notes = chordNotes(pc.chord, 3);
      this.later(start + 0.05, () => opts.onChordStart?.(index));

      if (opts.arpeggiate) {
        const step = chordSec / 8;
        for (let i = 0; i < 8; i++) {
          const n = notes[i % notes.length] + Math.floor(i / notes.length) * 12;
          const at = t0 + start + i * step;
          this.releaseVoice(this.startVoice(n, 80, at, false), at + step * 0.9);
        }
      } else if (opts.rhythm && os.length > 0) {
        const barQ = quarterBeatsPerBar(opts.rhythm.timeSignature);
        os.forEach((o, i) => {
          const next = i + 1 < os.length ? os[i + 1].time : barQ;
          const dur = Math.max(0.12, ((next - o.time) / barQ) * chordSec * 0.95);
          const at = t0 + start + (o.time / barQ) * chordSec;
          for (const n of notes) this.releaseVoice(this.startVoice(n, o.accent ? 100 : 78, at, false), at + dur);
        });
      } else {
        const at = t0 + start;
        for (const n of notes) this.releaseVoice(this.startVoice(n, 84, at, false), at + chordSec * 0.95);
      }
      cursor += chordSec;
    });

    this.later(cursor + 0.05, () => opts.onFinish?.());
    return cursor;
  }

  stopAll() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of this.voices) {
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setTargetAtTime(0.0001, now, 0.03);
      for (const o of v.oscs) {
        try {
          o.stop(now + 0.15);
        } catch {
          /* not started yet or already stopped */
        }
      }
    }
    this.voices.clear();
    this.held.clear();
  }
}

export const audio = new AudioEngine();
