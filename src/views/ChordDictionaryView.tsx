import { useState } from "react";
import { audio } from "../audio/engine";
import {
  CHORD_QUALITIES,
  chordBass,
  chordNoteNames,
  chordNotes,
  chordPitchClasses,
  chordSymbol,
  type ChordQuality,
  makeChord,
  QUALITIES,
  qualityFormula,
  qualityIntervals,
} from "../theory/chord";
import { intervalShortName } from "../theory/interval";
import { midiName, PITCH_CLASSES, sharpName } from "../theory/note";
import { Piano } from "./components/Piano";
import { Button, Card, Icon, IconButton, PageHeader, Select, Stepper } from "./components/ui";

const ordinal = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

export function ChordDictionaryView() {
  const [root, setRoot] = useState(0);
  const [quality, setQuality] = useState<ChordQuality>("major7");
  const [inversion, setInversion] = useState(0);
  const octave = 3;
  const chord = makeChord(root, quality, inversion);
  const ints = qualityIntervals(quality);

  const stack: string[] = [];
  for (let i = 1; i < ints.length; i++) stack.push(intervalShortName(ints[i] - ints[i - 1]));

  return (
    <div className="page">
      <PageHeader title="Chord Dictionary" subtitle="Build any chord from a root, a quality and an inversion." />
      <Card>
        <div className="controls-row">
          <Select label="Root" value={root} options={PITCH_CLASSES.map((pc) => ({ value: pc, label: sharpName(pc) }))} onChange={setRoot} />
          <Select
            label="Quality"
            value={quality}
            options={CHORD_QUALITIES.map((q) => ({ value: q, label: QUALITIES[q].name }))}
            onChange={(q) => {
              setQuality(q);
              setInversion(0);
            }}
          />
          <Stepper label="Inversion" value={inversion} min={0} max={ints.length - 1} onChange={setInversion} />
          <div className="button-row">
            <Button variant="primary" onClick={() => audio.playChord(chordNotes(chord, octave))}>
              {Icon.play} Play
            </Button>
            <Button onClick={() => audio.playSequence(chordNotes(chord, octave), 0.3)}>Arpeggiate</Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="chord-hero">{chordSymbol(chord)}</div>
        <div className="stat-row">
          <div>
            <div className="field-label">Notes</div>
            <div>{chordNoteNames(chord).join(" · ")}</div>
          </div>
          <div>
            <div className="field-label">Formula</div>
            <div>{qualityFormula(quality)}</div>
          </div>
          <div>
            <div className="field-label">Interval stack</div>
            <div>{stack.join(" ")}</div>
          </div>
        </div>
        {inversion > 0 && (
          <p className="muted small">
            Bass note: {sharpName(chordBass(chord))} ({ordinal(inversion)} inversion)
          </p>
        )}
      </Card>

      <Piano startNote={48} octaves={3} highlighted={chordPitchClasses(chord)} root={root} highlightedNotes={chordNotes(chord, octave)} labelStyle="noteNames" height={130} />

      <Card title="Inversions">
        <table className="detail-table">
          <tbody>
            {ints.map((_, inv) => {
              const c = makeChord(root, quality, inv);
              return (
                <tr key={inv} className={inv === inversion ? "is-current" : ""}>
                  <td>{inv === 0 ? "Root position" : `${ordinal(inv)} inversion`}</td>
                  <td className="muted">{chordNotes(c, octave).map((m) => midiName(m)).join(" – ")}</td>
                  <td className="actions">
                    <IconButton label={`Play ${chordSymbol(c)}`} onClick={() => audio.playChord(chordNotes(c, octave))}>
                      {Icon.play}
                    </IconButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Card title="Same root, other qualities">
        <div className="preset-grid narrow">
          {CHORD_QUALITIES.map((q) => (
            <Button
              key={q}
              active={q === quality}
              onClick={() => {
                setQuality(q);
                setInversion(0);
                audio.playChord(chordNotes(makeChord(root, q), octave));
              }}
            >
              {sharpName(root) + QUALITIES[q].suffix}
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
}
