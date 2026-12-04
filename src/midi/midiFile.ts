import type { TimeSignature } from "../theory/rhythm";

/** Minimal Standard MIDI File (SMF) writer: format 1, tempo track + note tracks. */

interface MidiEvent {
  tick: number; // absolute tick
  order: number; // tie-breaker so note-offs precede note-ons at the same tick
  bytes: number[]; // status + data (no delta time)
}

export class MidiTrack {
  events: MidiEvent[] = [];
  constructor(public name = "") {}

  addNote(channel: number, note: number, velocity: number, start: number, duration: number) {
    const dur = Math.max(1, Math.round(duration));
    const s = Math.max(0, Math.round(start));
    this.events.push({ tick: s, order: 1, bytes: [0x90 | (channel & 0x0f), note & 0x7f, velocity & 0x7f] });
    this.events.push({ tick: s + dur, order: 0, bytes: [0x80 | (channel & 0x0f), note & 0x7f, 0] });
  }

  addProgramChange(channel: number, program: number, tick = 0) {
    this.events.push({ tick, order: -1, bytes: [0xc0 | (channel & 0x0f), program & 0x7f] });
  }
}

const u16 = (v: number) => [(v >> 8) & 0xff, v & 0xff];
const u32 = (v: number) => [(v >>> 24) & 0xff, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff];
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** Variable-length quantity as used for SMF delta times. */
export function varLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const buf = [v & 0x7f];
  v >>>= 7;
  while (v > 0) {
    buf.unshift((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  return buf;
}

function encodeTrack(track: MidiTrack): number[] {
  const body: number[] = [];
  if (track.name) {
    const nameBytes = Array.from(new TextEncoder().encode(track.name));
    body.push(0x00, 0xff, 0x03, ...varLen(nameBytes.length), ...nameBytes);
  }
  const sorted = [...track.events].sort((a, b) => (a.tick !== b.tick ? a.tick - b.tick : a.order - b.order));
  let last = 0;
  for (const e of sorted) {
    body.push(...varLen(Math.max(0, e.tick - last)), ...e.bytes);
    last = e.tick;
  }
  body.push(0x00, 0xff, 0x2f, 0x00); // end of track
  return [...ascii("MTrk"), ...u32(body.length), ...body];
}

export class MidiFile {
  tracks: MidiTrack[] = [];
  constructor(public ppq = 480) {}

  encode(tempoBPM: number, ts: TimeSignature): Uint8Array {
    const out: number[] = [...ascii("MThd"), ...u32(6), ...u16(1), ...u16(this.tracks.length + 1), ...u16(this.ppq)];

    const tempo = new MidiTrack("Tempo");
    const mpqn = Math.round(60_000_000 / Math.max(1, tempoBPM));
    tempo.events.push({ tick: 0, order: -2, bytes: [0xff, 0x51, 0x03, (mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff] });
    const denPow = Math.round(Math.log2(ts.denominator));
    tempo.events.push({ tick: 0, order: -2, bytes: [0xff, 0x58, 0x04, ts.numerator, denPow, 24, 8] });
    out.push(...encodeTrack(tempo));

    for (const t of this.tracks) out.push(...encodeTrack(t));
    return new Uint8Array(out);
  }
}
