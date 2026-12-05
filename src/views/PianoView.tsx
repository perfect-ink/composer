import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { useAppState, workingKey } from "../state/store";
import { CHORD_QUALITIES, chordNotes, chordPitchClasses, type ChordQuality, makeChord, QUALITIES } from "../theory/chord";
import { intervalLongName } from "../theory/interval";
import { prefersFlats } from "../theory/key";
import { mod12, PITCH_CLASSES, pcName, sharpName } from "../theory/note";
import { scalePitchClasses } from "../theory/scale";
import { type LabelStyle, Piano } from "./components/Piano";
import { Button, Card, Checkbox, Icon, PageHeader, Select, Stepper } from "./components/ui";

/** Computer keyboard → semitone offset (A…L white keys, W E T Y U O black keys). */
const KEY_MAP: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14,
};
const MIN_OCTAVE = 1;
const MAX_OCTAVE = 6;

export function PianoView() {
  const s = useAppState();
  const key = workingKey(s);
  const [highlightScale, setHighlightScale] = useState(true);
  const [labelStyle, setLabelStyle] = useState<LabelStyle>("intervals");
  const [octaveBase, setOctaveBase] = useState(4);
  const [chordRoot, setChordRoot] = useState(s.tonic);
  const [chordQ, setChordQ] = useState<ChordQuality | "none">("none");
  const [pressed, setPressed] = useState<number[]>([]);

  const down = (m: number) => {
    audio.noteOn(m, 96);
    setPressed((p) => (p.includes(m) ? p : [...p, m]));
  };
  const up = (m: number) => {
    audio.noteOff(m);
    setPressed((p) => p.filter((x) => x !== m));
  };

  // Read the octave through a ref so the listeners stay registered, and remember which
  // note each held key started so releasing it after Z/X still stops the right note.
  const octaveRef = useRef(octaveBase);
  octaveRef.current = octaveBase;
  const held = useRef(new Map<string, number>());

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, select, textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "z" || k === "x") {
        e.preventDefault();
        const step = k === "z" ? -1 : 1;
        setOctaveBase((o) => Math.min(MAX_OCTAVE, Math.max(MIN_OCTAVE, o + step)));
        return;
      }
      const off = KEY_MAP[k];
      if (off === undefined || held.current.has(k)) return;
      e.preventDefault();
      const m = (octaveRef.current + 1) * 12 + off;
      held.current.set(k, m);
      down(m);
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const m = held.current.get(k);
      if (m === undefined) return;
      held.current.delete(k);
      up(m);
    };
    const releaseAll = () => {
      held.current.forEach((m) => up(m));
      held.current.clear();
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", releaseAll);
      held.current.clear();
      audio.stopAll();
    };
  }, []);

  const chord = chordQ === "none" ? null : makeChord(chordRoot, chordQ);
  const highlighted = chord ? chordPitchClasses(chord) : highlightScale ? scalePitchClasses(s.tonic, s.scaleType) : [];
  // Intervals are measured from the chord root when a chord is shown, otherwise from the key's tonic.
  const root = chord ? chordRoot : s.tonic;
  const flats = prefersFlats(key);
  const playing = [...pressed].sort((a, b) => a - b);

  return (
    <div className="page">
      <PageHeader
        title="Piano"
        subtitle="Click or tap the keys, or play your computer keyboard: A–L are white keys, W E T Y U O are black keys, Z and X shift the octave down and up."
      />
      <Card>
        <div className="controls-row">
          <Checkbox label="Highlight working scale" checked={highlightScale} onChange={setHighlightScale} />
          <Select
            label="Labels"
            value={labelStyle}
            options={[
              { value: "intervals", label: "Intervals" },
              { value: "noteNames", label: "Note names" },
              { value: "degrees", label: "Scale degrees" },
              { value: "none", label: "None" },
            ]}
            onChange={setLabelStyle}
          />
          <Stepper label="Octave (Z / X)" value={octaveBase} min={MIN_OCTAVE} max={MAX_OCTAVE} onChange={setOctaveBase} />
        </div>
        <div className="controls-row">
          <Select label="Show chord" value={chordRoot} options={PITCH_CLASSES.map((pc) => ({ value: pc, label: sharpName(pc) }))} onChange={setChordRoot} />
          <Select
            label="Quality"
            value={chordQ}
            options={[{ value: "none" as const, label: "None" }, ...CHORD_QUALITIES.map((q) => ({ value: q, label: QUALITIES[q].name }))]}
            onChange={setChordQ}
          />
          {chord && (
            <Button onClick={() => audio.playChord(chordNotes(chord, octaveBase))}>
              {Icon.play} Play chord
            </Button>
          )}
        </div>
      </Card>

      <Piano
        startNote={(octaveBase + 1) * 12}
        octaves={2}
        highlighted={highlighted}
        root={root}
        pressed={pressed}
        labelStyle={labelStyle}
        preferFlats={flats}
        height={200}
        onNoteDown={down}
        onNoteUp={up}
      />

      <div className="piano-playing" aria-live="polite">
        <span className="field-label">Playing (from {pcName(root, flats)})</span>
        {playing.length === 0 ? (
          <span className="muted">Play a key to see its interval.</span>
        ) : (
          playing.map((m) => (
            <span key={m} className="piano-playing-note">
              <strong>{pcName(mod12(m), flats)}{Math.floor(m / 12) - 1}</strong> {intervalLongName(mod12(m - root))}
            </span>
          ))
        )}
      </div>

      <div className="legend small">
        <span><i className="sw sw-root" /> Root</span>
        <span><i className="sw sw-hl" /> {chord ? "Chord tone" : "In scale"}</span>
        <span><i className="sw sw-down" /> Playing</span>
      </div>
    </div>
  );
}
