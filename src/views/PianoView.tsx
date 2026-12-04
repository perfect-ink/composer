import { useEffect, useState } from "react";
import { audio } from "../audio/engine";
import { useAppState, workingKey } from "../state/store";
import { CHORD_QUALITIES, chordNotes, chordPitchClasses, type ChordQuality, makeChord, QUALITIES } from "../theory/chord";
import { prefersFlats } from "../theory/key";
import { PITCH_CLASSES, sharpName } from "../theory/note";
import { scalePitchClasses } from "../theory/scale";
import { type LabelStyle, Piano } from "./components/Piano";
import { Button, Card, Checkbox, Icon, PageHeader, Select, Stepper } from "./components/ui";

/** Computer keyboard → semitone offset (A…L white keys, W E T Y U O black keys). */
const KEY_MAP: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14,
};

export function PianoView() {
  const s = useAppState();
  const key = workingKey(s);
  const [highlightScale, setHighlightScale] = useState(true);
  const [labelStyle, setLabelStyle] = useState<LabelStyle>("noteNames");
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

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, select, textarea")) return;
      const off = KEY_MAP[e.key.toLowerCase()];
      if (off === undefined) return;
      e.preventDefault();
      down((octaveBase + 1) * 12 + off);
    };
    const onUp = (e: KeyboardEvent) => {
      const off = KEY_MAP[e.key.toLowerCase()];
      if (off !== undefined) up((octaveBase + 1) * 12 + off);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      audio.stopAll();
    };
  }, [octaveBase]);

  const chord = chordQ === "none" ? null : makeChord(chordRoot, chordQ);
  const highlighted = chord ? chordPitchClasses(chord) : highlightScale ? scalePitchClasses(s.tonic, s.scaleType) : [];
  const root = chord ? chordRoot : highlightScale ? s.tonic : null;

  return (
    <div className="page">
      <PageHeader
        title="Piano"
        subtitle="Click or tap the keys, or play your computer keyboard: A–L are white keys, W E T Y U O are black keys."
      />
      <Card>
        <div className="controls-row">
          <Checkbox label="Highlight working scale" checked={highlightScale} onChange={setHighlightScale} />
          <Select
            label="Labels"
            value={labelStyle}
            options={[
              { value: "noteNames", label: "Note names" },
              { value: "degrees", label: "Scale degrees" },
              { value: "none", label: "None" },
            ]}
            onChange={setLabelStyle}
          />
          <Stepper label="Octave" value={octaveBase} min={1} max={6} onChange={setOctaveBase} />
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
        preferFlats={prefersFlats(key)}
        height={200}
        onNoteDown={down}
        onNoteUp={up}
      />

      <div className="legend small">
        <span><i className="sw sw-root" /> Root</span>
        <span><i className="sw sw-hl" /> {chord ? "Chord tone" : "In scale"}</span>
        <span><i className="sw sw-down" /> Playing</span>
      </div>
    </div>
  );
}
