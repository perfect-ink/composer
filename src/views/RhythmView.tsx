import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { applyPreset, captureRhythmBase, setMeter, setRhythmPattern, setSyncopation, useAppState } from "../state/store";
import { COMMON_TIME_SIGNATURES, onsets, quarterBeatsPerBar, rhythmPresets, stepsPerQuarter, SUBDIVISIONS, tsFromId, tsId } from "../theory/rhythm";
import { StepGrid } from "./components/StepGrid";
import { Button, Card, Checkbox, Icon, PageHeader, Select, Slider } from "./components/ui";

export function RhythmView() {
  const s = useAppState();
  const p = s.rhythmPattern;
  const [playingStep, setPlayingStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const stopRef = useRef<(() => void) | null>(null);
  // The scheduler reads these each bar, so edits and the loop toggle apply from the next bar.
  const live = useRef({ p, tempo: s.playbackTempo, loop });
  live.current = { p, tempo: s.playbackTempo, loop };

  const stopPreview = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlayingStep(null);
    setPlaying(false);
    audio.stopAll();
  };

  useEffect(() => stopPreview, []);

  // Lookahead scheduler: each bar is scheduled on the audio clock just before it starts.
  const preview = () => {
    stopPreview();
    const ctx = audio.context;
    const notes = [60, 64, 67];
    let barStart = ctx.currentTime + 0.05;
    let bars: { start: number; stepSec: number }[] = [];
    let ended = false;

    const scheduleBar = () => {
      const { p: pat, tempo } = live.current;
      const secPerQ = 60 / tempo;
      for (const o of onsets(pat)) audio.playChord(notes, o.accent ? 100 : 74, 0.25, barStart + o.time * secPerQ - ctx.currentTime);
      bars = [...bars.slice(-1), { start: barStart, stepSec: secPerQ / stepsPerQuarter(pat.subdivision) }];
      barStart += quarterBeatsPerBar(pat.timeSignature) * secPerQ;
    };
    scheduleBar();

    const timer = window.setInterval(() => {
      if (ended || barStart - ctx.currentTime > 0.15) return;
      if (live.current.loop) scheduleBar();
      else ended = true;
    }, 25);

    let raf = 0;
    const draw = () => {
      const now = ctx.currentTime;
      if (ended && now >= barStart) {
        stopRef.current?.();
        stopRef.current = null;
        setPlayingStep(null);
        setPlaying(false);
        return;
      }
      // The next bar is queued slightly early; show the bar that is sounding.
      const bar = [...bars].reverse().find((b) => b.start <= now);
      setPlayingStep(bar ? Math.floor((now - bar.start) / bar.stepSec) : null);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    setPlaying(true);

    stopRef.current = () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  };

  return (
    <div className="page">
      <PageHeader title="Rhythm & Syncopation" subtitle="Build a one-bar rhythmic figure. It shapes both playback and the exported MIDI.">
        <Button variant="primary" onClick={playing ? stopPreview : preview}>
          {playing ? Icon.stop : Icon.play} <span className="btn-fixed">{playing ? "Stop" : "Preview"}</span>
        </Button>
        <Checkbox label="Loop" checked={loop} onChange={setLoop} />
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
