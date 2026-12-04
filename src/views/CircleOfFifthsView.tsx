import { useEffect, useState } from "react";
import { audio } from "../audio/engine";
import { setKey, useAppState, workingKey } from "../state/store";
import { chordNoteNames, chordNotes, chordSymbol } from "../theory/chord";
import {
  accidentalNames,
  CIRCLE_OF_FIFTHS_MAJORS,
  circlePosition,
  diatonicChords,
  keyName,
  keyShortName,
  makeKey,
  parallelKey,
  prefersFlats,
  relativeKey,
  signatureText,
} from "../theory/key";
import { isMinorish } from "../theory/scale";
import { Button, Card, Icon, IconButton, PageHeader } from "./components/ui";

const SIZE = 420;
const C = SIZE / 2;
const R_OUTER = SIZE * 0.48;
const R_MID = SIZE * 0.34;
const R_INNER = SIZE * 0.2;

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
};

function slicePath(pos: number, r0: number, r1: number) {
  const a0 = (pos / 12) * 360 - 90 - 15;
  const a1 = a0 + 30;
  const [x0, y0] = polar(a0, r1);
  const [x1, y1] = polar(a1, r1);
  const [x2, y2] = polar(a1, r0);
  const [x3, y3] = polar(a0, r0);
  return `M${x0},${y0} A${r1},${r1} 0 0 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 0 0 ${x3},${y3} Z`;
}

export function CircleOfFifthsView() {
  const s = useAppState();
  const working = workingKey(s);
  const [selected, setSelected] = useState(circlePosition(working));

  useEffect(() => setSelected(circlePosition(makeKey(s.tonic, s.scaleType))), [s.tonic, s.scaleType]);

  const key = CIRCLE_OF_FIFTHS_MAJORS[selected];
  const displayKey = isMinorish(s.scaleType) ? relativeKey(key) : key;
  const flats = prefersFlats(displayKey);
  const related = new Set([(selected + 1) % 12, (selected + 11) % 12]);
  const inProg = new Set((s.progression?.chords ?? []).map((c) => circlePosition(makeKey(c.chord.root, "major"))));

  const select = (pos: number) => {
    setSelected(pos);
    audio.playChord(chordNotes(diatonicChords(CIRCLE_OF_FIFTHS_MAJORS[pos])[0].chord, 3));
  };

  return (
    <div className="page">
      <PageHeader title="Circle of Fifths" subtitle="Click a key to see its signature, neighbours and diatonic chords." />
      <div className="cof-layout">
        <div className="cof-wheel-wrap">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="cof-wheel" role="group" aria-label="Circle of fifths">
            {CIRCLE_OF_FIFTHS_MAJORS.map((k, pos) => {
              const state = pos === selected ? "selected" : inProg.has(pos) ? "in-prog" : related.has(pos) ? "related" : "";
              const angle = (pos / 12) * 360 - 90;
              const [ox, oy] = polar(angle, (R_MID + R_OUTER) / 2);
              const [ix, iy] = polar(angle, (R_INNER + R_MID) / 2);
              return (
                <g
                  key={pos}
                  className={`cof-seg ${state}`}
                  onClick={() => select(pos)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${keyShortName(k)} major`}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), select(pos))}
                >
                  <path className="outer" d={slicePath(pos, R_MID, R_OUTER)} />
                  <path className="inner" d={slicePath(pos, R_INNER, R_MID)} />
                  <text x={ox} y={oy} className="cof-label">
                    {keyShortName(k)}
                  </text>
                  <text x={ix} y={iy} className="cof-label small">
                    {keyShortName(relativeKey(k))}
                  </text>
                </g>
              );
            })}
            <text x={C + SIZE * 0.32} y={SIZE * 0.05} className="cof-hint">
              ♯ →
            </text>
            <text x={C - SIZE * 0.32} y={SIZE * 0.05} className="cof-hint">
              ← ♭
            </text>
          </svg>
          <div className="legend small">
            <span><i className="sw sw-selected" /> Selected</span>
            <span><i className="sw sw-related" /> Neighbours</span>
            <span><i className="sw sw-prog" /> In your progression</span>
          </div>
        </div>

        <Card className="cof-info">
          <div className="card-head">
            <h2 className="card-title">{keyName(displayKey)}</h2>
            <Button onClick={() => setKey(displayKey.tonic, displayKey.scale)}>Load into working key</Button>
          </div>
          <dl className="info-list">
            <dt>Key signature</dt>
            <dd>{signatureText(key)}</dd>
            {accidentalNames(key).length > 0 && (
              <>
                <dt>Accidentals</dt>
                <dd>{accidentalNames(key).join(", ")}</dd>
              </>
            )}
            <dt>Relative minor</dt>
            <dd>{keyShortName(relativeKey(key))}</dd>
            <dt>Parallel minor</dt>
            <dd>{keyShortName(parallelKey(key))}</dd>
            <dt>Dominant (next ♯)</dt>
            <dd>{keyShortName(CIRCLE_OF_FIFTHS_MAJORS[(selected + 1) % 12])}</dd>
            <dt>Subdominant (next ♭)</dt>
            <dd>{keyShortName(CIRCLE_OF_FIFTHS_MAJORS[(selected + 11) % 12])}</dd>
          </dl>
          <h3>Diatonic chords</h3>
          <table className="detail-table">
            <tbody>
              {diatonicChords(displayKey, s.options.useSevenths).map((dc) => (
                <tr key={dc.degree}>
                  <td className="strong">{dc.roman}</td>
                  <td>{chordSymbol(dc.chord, flats)}</td>
                  <td className="muted">{chordNoteNames(dc.chord, flats).join(" · ")}</td>
                  <td className="actions">
                    <IconButton label={`Play ${chordSymbol(dc.chord, flats)}`} onClick={() => audio.playChord(chordNotes(dc.chord, 3))}>
                      {Icon.play}
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">
            The three chords next to each other on the wheel (IV–I–V) are the primary chords of a key. Neighbouring keys differ by just one
            accidental, the basis of smooth modulation.
          </p>
        </Card>
      </div>
    </div>
  );
}
