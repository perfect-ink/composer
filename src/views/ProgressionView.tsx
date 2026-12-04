import { useEffect } from "react";
import { audio } from "../audio/engine";
import { downloadMidi } from "../midi/exporter";
import {
  makeMidi,
  regenerate,
  rerollAt,
  setKey,
  setMidiOptions,
  setOptions,
  suggestedFileName,
  toggleLock,
  togglePlayback,
  update,
  useAppState,
  workingKey,
} from "../state/store";
import { chordNoteNames, chordNotes, chordPitchClasses, chordSymbol } from "../theory/chord";
import { diatonicChords, equivalentMajorRoot, type HarmonicFunction, keyName, keyShortName, makeKey, prefersFlats } from "../theory/key";
import { sharpName } from "../theory/note";
import { GENERATION_STYLES } from "../theory/progression";
import { isMinorish, scaleIntervals, scaleName } from "../theory/scale";
import { Piano } from "./components/Piano";
import { Button, Card, Checkbox, Icon, IconButton, PageHeader, Pill, Select, Slider, Stepper } from "./components/ui";

const FN_TONE: Record<HarmonicFunction, "green" | "orange" | "red"> = {
  Tonic: "green",
  Predominant: "orange",
  Dominant: "red",
};

/** Space or Enter plays/stops; G generates, unless the user is typing in a field. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea, button, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        togglePlayback();
      } else if (e.key.toLowerCase() === "g") {
        regenerate();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function ProgressionView() {
  const s = useAppState();
  const key = workingKey(s);
  const flats = prefersFlats(key);
  const prog = s.progression;
  const o = s.options;
  useShortcuts();

  const focusIndex = s.playingChordIndex ?? (prog && prog.chords.length > 0 ? 0 : null);
  const focusChord = prog && focusIndex != null ? prog.chords[focusIndex]?.chord : undefined;

  return (
    <div className="page">
      <PageHeader
        title={keyName(key)}
        subtitle={
          <>
            Diatonic chords:{" "}
            {diatonicChords(key, o.useSevenths)
              .map((d) => d.roman)
              .join("  ")}
          </>
        }
      >
        <Button variant="primary" onClick={togglePlayback} disabled={!prog?.chords.length} title="Space">
          {s.isPlaying ? Icon.stop : Icon.play}
          <span className="btn-fixed">{s.isPlaying ? "Stop" : "Play"}</span>
        </Button>
        <Button onClick={regenerate} title="G">
          {Icon.sparkles} Generate
        </Button>
      </PageHeader>

      <Card>
        <div className="controls-row">
          <Select label="Style" value={o.style} options={GENERATION_STYLES.map((g) => ({ value: g.id, label: g.name }))} onChange={(style) => setOptions({ style })} />
          <Stepper label="Length" value={o.length} min={2} max={16} onChange={(length) => setOptions({ length })} display={`${o.length} chords`} />
          <Stepper label="Beats / chord" value={s.beatsPerChord} min={1} max={8} onChange={(beatsPerChord) => update({ beatsPerChord })} />
          <Slider label="Tempo" value={s.playbackTempo} min={50} max={200} onChange={(playbackTempo) => update({ playbackTempo })} display={`${s.playbackTempo} BPM`} />
        </div>
        <div className="checks-row">
          <Checkbox label="7th chords" checked={o.useSevenths} onChange={(useSevenths) => setOptions({ useSevenths })} />
          <Checkbox label="Inversions" checked={o.allowInversions} onChange={(allowInversions) => setOptions({ allowInversions })} />
          <Checkbox label="Borrowed chords" checked={o.allowBorrowed} onChange={(allowBorrowed) => setOptions({ allowBorrowed })} />
          <Checkbox label="Secondary dominants" checked={o.allowSecondaryDominants} onChange={(allowSecondaryDominants) => setOptions({ allowSecondaryDominants })} />
          <Checkbox label="End with cadence" checked={o.endWithCadence} onChange={(endWithCadence) => setOptions({ endWithCadence })} />
          <Checkbox label="Start on tonic" checked={o.startOnTonic} onChange={(startOnTonic) => setOptions({ startOnTonic })} />
          <Checkbox label="Arpeggiate playback" checked={s.arpeggiatePlayback} onChange={(arpeggiatePlayback) => update({ arpeggiatePlayback })} />
          <Checkbox label="Use rhythm in playback" checked={s.useRhythmInPlayback} onChange={(useRhythmInPlayback) => update({ useRhythmInPlayback })} />
        </div>
      </Card>

      {prog && prog.chords.length > 0 ? (
        <>
          <div className="chord-row">
            {prog.chords.map((pc, i) => (
              <div
                key={pc.id}
                className={`chord-card${s.playingChordIndex === i ? " is-playing" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={`Play ${chordSymbol(pc.chord, flats)}`}
                onClick={() => audio.playChord(chordNotes(pc.chord, 3))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    audio.playChord(chordNotes(pc.chord, 3));
                  }
                }}
              >
                <div className="chord-roman">{pc.roman}</div>
                <div className="chord-symbol">{chordSymbol(pc.chord, flats)}</div>
                <div className="chord-notes">{chordNoteNames(pc.chord, flats).join(" ")}</div>
                <div className="chord-actions" onClick={(e) => e.stopPropagation()}>
                  <IconButton label="Re-roll this chord" onClick={() => rerollAt(i)} disabled={pc.locked}>
                    {Icon.dice}
                  </IconButton>
                  <IconButton label={pc.locked ? "Unlock chord" : "Lock chord"} onClick={() => toggleLock(i)} active={pc.locked}>
                    {pc.locked ? Icon.lock : Icon.unlock}
                  </IconButton>
                </div>
              </div>
            ))}
          </div>

          <Card className="table-card">
            <table className="detail-table">
              <tbody>
                {prog.chords.map((pc, i) => (
                  <tr key={pc.id} className={s.playingChordIndex === i ? "is-playing" : ""}>
                    <td className="num muted">{i + 1}</td>
                    <td className="strong">{pc.roman}</td>
                    <td>{chordSymbol(pc.chord, flats)}</td>
                    <td className="muted hide-sm">{chordNoteNames(pc.chord, flats).join(" · ")}</td>
                    <td className="tags">
                      <Pill tone={FN_TONE[pc.fn]}>{pc.fn}</Pill>
                      {pc.borrowed && <Pill tone="purple">borrowed</Pill>}
                      {pc.secondaryOf != null && <Pill tone="blue">secondary V</Pill>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Piano
            startNote={48}
            octaves={3}
            highlighted={focusChord ? chordPitchClasses(focusChord) : []}
            root={focusChord?.root}
            labelStyle="noteNames"
            preferFlats={flats}
            height={120}
          />
        </>
      ) : (
        <Card title="Diatonic progressions need a 7-note scale">
          <p className="muted">
            “{scaleName(s.scaleType)}” has {scaleIntervals(s.scaleType).length} notes, so it has no full set of diatonic triads to draw chords
            from. Switch to a heptatonic scale to generate progressions.
          </p>
          <div className="button-row">
            {(() => {
              const parent = isMinorish(s.scaleType) ? makeKey(s.tonic, "naturalMinor") : makeKey(equivalentMajorRoot(key), "major");
              return <Button onClick={() => setKey(parent.tonic, parent.scale)}>Use {keyShortName(parent)}</Button>;
            })()}
            <Button onClick={() => setKey(s.tonic, "major")}>Use {sharpName(s.tonic)} Major</Button>
          </div>
        </Card>
      )}

      <Card title="MIDI export">
        <div className="checks-row">
          <Checkbox label="Chords" checked={s.midiOptions.includeChords} onChange={(includeChords) => setMidiOptions({ includeChords })} />
          <Checkbox label="Bass" checked={s.midiOptions.includeBass} onChange={(includeBass) => setMidiOptions({ includeBass })} />
          <Checkbox label="Arpeggio" checked={s.midiOptions.includeArpeggio} onChange={(includeArpeggio) => setMidiOptions({ includeArpeggio })} />
          <Checkbox label="Apply rhythm" checked={s.midiOptions.applyRhythm} onChange={(applyRhythm) => setMidiOptions({ applyRhythm })} />
          <Checkbox label="Humanize" checked={s.midiOptions.humanize} onChange={(humanize) => setMidiOptions({ humanize })} />
        </div>
        <div className="button-row">
          <Button
            variant="primary"
            disabled={!prog?.chords.length}
            onClick={() => {
              const bytes = makeMidi();
              if (bytes) downloadMidi(bytes, suggestedFileName());
            }}
          >
            {Icon.download} Download .mid
          </Button>
          <span className="muted small">Standard MIDI File (format 1) at {s.playbackTempo} BPM.</span>
        </div>
      </Card>
    </div>
  );
}
