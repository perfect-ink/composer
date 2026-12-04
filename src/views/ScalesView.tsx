import { useState } from "react";
import { audio } from "../audio/engine";
import { setKey, useAppState } from "../state/store";
import { stepSpelling } from "../theory/interval";
import { equivalentMajorRoot, makeKey, prefersFlats } from "../theory/key";
import { midiOf, PITCH_CLASSES, pcName } from "../theory/note";
import {
  degreeLabels,
  DIATONIC_MODES,
  isDiatonicMode,
  SCALE_DESCRIPTIONS,
  scaleIntervals,
  scaleName,
  scaleNotes,
  scalePitchClasses,
  SCALE_TYPES,
  stepPattern,
  type ScaleType,
} from "../theory/scale";
import { Piano } from "./components/Piano";
import { Button, Card, Icon, IconButton, PageHeader, Select } from "./components/ui";

export function ScalesView() {
  const s = useAppState();
  const [root, setRoot] = useState(s.tonic);
  const [type, setType] = useState<ScaleType>(s.scaleType);
  const key = makeKey(root, isDiatonicMode(type) ? type : "major");
  const flats = prefersFlats(key);
  const pcs = scalePitchClasses(root, type);
  const labels = degreeLabels(type);

  return (
    <div className="page">
      <PageHeader title="Scales & Modes" subtitle="Any root, fourteen scale types, with degrees, step pattern and character." />
      <Card>
        <div className="controls-row">
          <Select label="Root" value={root} options={PITCH_CLASSES.map((pc) => ({ value: pc, label: pcName(pc, flats) }))} onChange={setRoot} />
          <Select label="Scale" value={type} options={SCALE_TYPES.map((t) => ({ value: t, label: scaleName(t) }))} onChange={setType} />
          <div className="button-row">
            <Button variant="primary" onClick={() => audio.playSequence(scaleNotes(root, type, 4), 0.32)}>
              {Icon.play} Ascending
            </Button>
            <Button onClick={() => audio.playSequence(scaleNotes(root, type, 4).reverse(), 0.32)}>{Icon.play} Descending</Button>
            <Button onClick={() => setKey(root, type)}>Use as working key</Button>
          </div>
        </div>
      </Card>

      <Card title="Notes">
        <div className="note-tiles">
          {pcs.map((pc, i) => (
            <button type="button" key={i} className={`note-tile${i === 0 ? " is-root" : ""}`} onClick={() => audio.play(midiOf(pc, 4))}>
              <span className="note-tile-name">{pcName(pc, flats)}</span>
              <span className="note-tile-degree">{labels[i]}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Step pattern">
        <div className="chip-row">
          {stepPattern(type).map((st, i) => (
            <span className="chip mono" key={i}>
              {stepSpelling(st)}
            </span>
          ))}
        </div>
        <p className="muted small">W = whole step (2 semitones), H = half step (1 semitone).</p>
      </Card>

      <Piano startNote={48} octaves={3} highlighted={pcs} root={root} labelStyle="degrees" preferFlats={flats} height={130} />

      {isDiatonicMode(type) && (
        <Card title="Modes of the parent major scale">
          <table className="detail-table">
            <tbody>
              {DIATONIC_MODES.map((mode, i) => {
                const modeRoot = scalePitchClasses(equivalentMajorRoot(key), "major")[i];
                return (
                  <tr key={mode} className={mode === type ? "is-current" : ""}>
                    <td className={mode === type ? "strong" : ""}>{scaleName(mode)}</td>
                    <td className="muted">
                      {scalePitchClasses(modeRoot, mode)
                        .map((pc) => pcName(pc, flats))
                        .join(" ")}
                    </td>
                    <td className="actions">
                      <IconButton label={`Play ${pcName(modeRoot, flats)} ${scaleName(mode)}`} onClick={() => audio.playSequence(scaleNotes(modeRoot, mode, 4), 0.26)}>
                        {Icon.play}
                      </IconButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Card title="Character">
        <p className="muted">{SCALE_DESCRIPTIONS[type] ?? `A ${scaleIntervals(type).length}-note scale.`}</p>
      </Card>
    </div>
  );
}
