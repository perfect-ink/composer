import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { applyPreset, captureRhythmBase, setMeter, setRhythmPattern, setSyncopation, useAppState } from "../state/store";
import { COMMON_TIME_SIGNATURES, onsets, quarterBeatsPerBar, rhythmPresets, stepsPerQuarter, SUBDIVISIONS, tsFromId, tsId } from "../theory/rhythm";
import { StepGrid } from "./components/StepGrid";
import { Button, Card, Icon, PageHeader, Select, Slider } from "./components/ui";

export function RhythmView() {
  const s = useAppState();
  const p = s.rhythmPattern;
  const [playingStep, setPlayingStep] = useState<number | null>(null);
  const raf = useRef<number | null>(null);

  const stopPreview = () => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setPlayingStep(null);
    audio.stopAll();
  };

  useEffect(() => stopPreview, []);

  const preview = () => {
    stopPreview();
    const notes = [60, 64, 67];
    const secPerQ = 60 / s.playbackTempo;
    for (const o of onsets(p)) audio.playChord(notes, o.accent ? 100 : 74, 0.25, o.time * secPerQ);
    const total = quarterBeatsPerBar(p.timeSignature) * secPerQ;
    const stepSec = secPerQ / stepsPerQuarter(p.subdivision);
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= total) {
        raf.current = null;
        setPlayingStep(null);
        return;
      }
      setPlayingStep(Math.floor(t / stepSec));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  return (
    <div className="page">
      <PageHeader title="Rhythm & Syncopation" subtitle="Build a one-bar rhythmic figure. It shapes both playback and the exported MIDI.">
        <Button variant="primary" onClick={playingStep != null ? stopPreview : preview}>
          {playingStep != null ? Icon.stop : Icon.play} <span className="btn-fixed">{playingStep != null ? "Stop" : "Preview"}</span>
        </Button>
      </PageHeader>

      <Card>
        <div className="controls-row">
          <Select
            label="Time signature"
            value={tsId(s.timeSignature)}
            options={COMMON_TIME_SIGNATURES.map((ts) => ({ value: tsId(ts), label: tsId(ts) }))}
            onChange={(id) => setMeter(tsFromId(id), s.subdivision)}
          />
          <Select label="Subdivision" value={s.subdivision} options={SUBDIVISIONS.map((x) => ({ value: x.id, label: x.name }))} onChange={(sub) => setMeter(s.timeSignature, sub)} />
          <Slider
            label="Swing"
            value={p.swing}
            min={0}
            max={0.66}
            step={0.01}
            onChange={(swing) => setRhythmPattern({ ...p, swing })}
            display={`${Math.round(p.swing * 100)}%`}
          />
          <Slider label="Syncopation" value={s.syncopation} min={0} max={1} step={0.05} onChange={setSyncopation} display={`${Math.round(s.syncopation * 100)}%`} />
          <Button onClick={captureRhythmBase} title="Use the current grid as the basis the syncopation slider works from.">
            Anchor current pattern
          </Button>
        </div>
      </Card>

      <Card title={p.name}>
        <StepGrid pattern={p} onChange={setRhythmPattern} playingStep={playingStep} />
      </Card>

      <Card title="Preset grooves">
        <div className="preset-grid">
          {rhythmPresets(s.timeSignature).map((preset) => (
            <Button key={preset.name} onClick={() => applyPreset(preset)} active={p.name === preset.name}>
              {preset.name}
            </Button>
          ))}
        </div>
      </Card>

      <Card title="What is syncopation?">
        <p className="muted">
          Syncopation places emphasis where the ear expects silence or weakness: on off-beats, or by tying a note across a strong beat so the
          accent lands early (an anticipation) or late (a suspension of the pulse). The slider takes plain on-beat hits and pushes a share of
          them onto the neighbouring off-beat, adding ties so the groove still connects. Swing instead delays every other subdivision, turning
          straight eighths into a long–short lilt without moving the beats themselves.
        </p>
      </Card>
    </div>
  );
}
