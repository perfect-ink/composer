import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { COMMON_TIME_SIGNATURES, type TimeSignature, tsFromId, tsId } from "../theory/rhythm";
import { Button, Checkbox, PageHeader, Select, Slider } from "./components/ui";

const clampTempo = (t: number) => Math.max(20, Math.min(300, Math.round(t)));

export function MetronomeView() {
  const [running, setRunning] = useState(false);
  const [tempo, setTempo] = useState(100);
  const [ts, setTs] = useState<TimeSignature>({ numerator: 4, denominator: 4 });
  const [subdivision, setSubdivision] = useState(1);
  const [accentDownbeat, setAccentDownbeat] = useState(true);
  const [beat, setBeat] = useState(-1);
  const taps = useRef<number[]>([]);
  const settings = useRef({ tempo, ts, subdivision, accentDownbeat });
  settings.current = { tempo, ts, subdivision, accentDownbeat };

  // Lookahead scheduler: a timer wakes every 25 ms and schedules clicks on the audio clock.
  useEffect(() => {
    if (!running) return;
    const ctx = audio.context;
    let tick = 0;
    let nextTime = ctx.currentTime + 0.06;
    const uiTimers: number[] = [];
    const schedule = () => {
      const { tempo: bpm, ts: sig, subdivision: sub, accentDownbeat: acc } = settings.current;
      const interval = 60 / bpm / sub;
      while (nextTime < ctx.currentTime + 0.12) {
        const perBar = sig.numerator * sub;
        const isBeat = tick % sub === 0;
        const isDown = tick % perBar === 0;
        const note = isDown && acc ? 84 : isBeat ? 76 : 69;
        audio.click(note, isDown ? 110 : isBeat ? 90 : 64, nextTime);
        if (isBeat) {
          const b = Math.floor(tick / sub) % sig.numerator;
          uiTimers.push(window.setTimeout(() => setBeat(b), Math.max(0, (nextTime - ctx.currentTime) * 1000)));
        }
        tick = (tick + 1) % (perBar * 1000);
        nextTime += interval;
      }
    };
    schedule();
    const id = window.setInterval(schedule, 25);
    return () => {
      clearInterval(id);
      uiTimers.forEach(clearTimeout);
      setBeat(-1);
    };
  }, [running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || (e.target as HTMLElement).closest("input, select, textarea, button")) return;
      e.preventDefault();
      setRunning((r) => !r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current, now].filter((t) => now - t < 3000);
    const t = taps.current;
    if (t.length < 2) return;
    const avg = (t[t.length - 1] - t[0]) / (t.length - 1);
    if (avg > 0) setTempo(clampTempo(60000 / avg));
  };

  return (
    <div className="page metronome">
      <PageHeader title="Metronome" subtitle="Space starts and stops." />
      <div className="metro-display">
        <div className="metro-bpm">{tempo}</div>
        <div className="muted">BPM</div>
        <div className="beat-lights" aria-hidden="true">
          {Array.from({ length: ts.numerator }, (_, i) => (
            <span key={i} className={`beat-light${i === 0 ? " down" : ""}${running && beat === i ? " on" : ""}`} />
          ))}
        </div>
        <div className="metro-slider">
          <Slider label="Tempo" value={tempo} min={40} max={240} onChange={(v) => setTempo(clampTempo(v))} />
        </div>
        <div className="button-row center">
          <Button onClick={() => setTempo(clampTempo(tempo - 5))}>−5</Button>
          <Button variant="primary" onClick={() => setRunning(!running)}>
            <span className="btn-fixed">{running ? "Stop" : "Start"}</span>
          </Button>
          <Button onClick={() => setTempo(clampTempo(tempo + 5))}>+5</Button>
          <Button onClick={tap}>Tap tempo</Button>
        </div>
        <div className="controls-row center">
          <Select label="Time signature" value={tsId(ts)} options={COMMON_TIME_SIGNATURES.map((x) => ({ value: tsId(x), label: tsId(x) }))} onChange={(id) => setTs(tsFromId(id))} />
          <Select
            label="Subdivision"
            value={subdivision}
            options={[
              { value: 1, label: "Quarter" },
              { value: 2, label: "Eighth" },
              { value: 3, label: "Triplet" },
              { value: 4, label: "Sixteenth" },
            ]}
            onChange={setSubdivision}
          />
          <Checkbox label="Accent downbeat" checked={accentDownbeat} onChange={setAccentDownbeat} />
        </div>
      </div>
    </div>
  );
}
