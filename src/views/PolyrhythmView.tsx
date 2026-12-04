import { useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { Button, Card, Checkbox, Icon, IconButton, PageHeader, Select, Slider, Stepper } from "./components/ui";

interface Voice {
  id: number;
  count: number; // evenly spaced nodes around the ring
  color: number;
  pitch: number; // MIDI note for the click
  muted: boolean;
  accent: boolean; // emphasise node 0 (the downbeat)
}

const COLORS = ["#f59e0b", "#22d3ee", "#ec4899", "#22c55e", "#a855f7"];
const PITCHES = [
  { label: "Sub", value: 48 },
  { label: "Low", value: 60 },
  { label: "Mid", value: 72 },
  { label: "High", value: 84 },
  { label: "Top", value: 96 },
];
const PRESETS: [string, number[]][] = [
  ["2 : 3", [2, 3]],
  ["3 : 4", [3, 4]],
  ["3 : 5", [3, 5]],
  ["4 : 5", [4, 5]],
  ["5 : 7", [5, 7]],
  ["2 : 3 : 4", [2, 3, 4]],
  ["3 : 4 : 5", [3, 4, 5]],
];
const HIT_WINDOW = 0.16;
const LOOKAHEAD = 0.12;

let vid = 0;
const voice = (count: number, color: number, pitch: number): Voice => ({ id: ++vid, count, color, pitch, muted: false, accent: true });

export function PolyrhythmView() {
  const [voices, setVoices] = useState<Voice[]>([voice(3, 0, 72), voice(4, 1, 60)]);
  const [cycle, setCycle] = useState(2);
  const [running, setRunning] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ voices, cycle, start: 0, scheduledUntil: 0 });
  live.current.voices = voices;

  // Keep the hand where it is when the tempo changes instead of jumping.
  useEffect(() => {
    const l = live.current;
    if (running) {
      const now = audio.context.currentTime;
      const phase = (((now - l.start) / l.cycle) % 1 + 1) % 1;
      l.start = now - phase * cycle;
    }
    l.cycle = cycle;
  }, [cycle, running]);

  // Audio: schedule each ring's hits slightly ahead on the audio clock.
  useEffect(() => {
    if (!running) return;
    const ctx = audio.context;
    const l = live.current;
    l.start = ctx.currentTime + 0.05;
    l.scheduledUntil = l.start - 0.0001;
    const schedule = () => {
      const until = ctx.currentTime + LOOKAHEAD;
      const from = l.scheduledUntil;
      if (until <= from) return;
      for (const v of l.voices) {
        if (v.muted || v.count <= 0) continue;
        const step = l.cycle / v.count;
        for (let k = Math.ceil((from - l.start) / step + 1e-9); l.start + k * step < until; k++) {
          const t = l.start + k * step;
          if (t <= from) continue;
          const accent = v.accent && ((k % v.count) + v.count) % v.count === 0;
          audio.click(v.pitch, accent ? 120 : 88, t, accent ? 0.16 : 0.1);
        }
      }
      l.scheduledUntil = until;
    };
    schedule();
    const id = window.setInterval(schedule, 20);
    return () => clearInterval(id);
  }, [running]);

  // Visuals: redraw every frame while running, and on any change while stopped.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const el = canvas.current;
      if (!el) return;
      const dpr = window.devicePixelRatio || 1;
      const size = el.clientWidth;
      if (el.width !== Math.round(size * dpr)) {
        el.width = Math.round(size * dpr);
        el.height = Math.round(size * dpr);
      }
      const g = el.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      const styles = getComputedStyle(el);
      const fg = styles.getPropertyValue("--fg").trim() || "#111";
      const muted = styles.getPropertyValue("--muted").trim() || "#888";

      const l = live.current;
      const vs = l.voices;
      const c = size / 2;
      const outer = size / 2 - 30;
      const inner = outer * 0.4;
      const phase = running ? ((((audio.context.currentTime - l.start) / l.cycle) % 1) + 1) % 1 : 0;
      const ringR = (i: number) => (vs.length > 1 ? inner + (outer - inner) * (1 - i / (vs.length - 1)) : outer);
      const pt = (p: number, r: number): [number, number] => {
        const a = -Math.PI / 2 + p * 2 * Math.PI;
        return [c + r * Math.cos(a), c + r * Math.sin(a)];
      };

      vs.forEach((v, idx) => {
        const r = ringR(idx);
        const col = COLORS[v.color % COLORS.length];
        g.globalAlpha = v.muted ? 0.15 : 0.35;
        g.strokeStyle = v.muted ? muted : col;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(c, c, r, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < v.count; i++) {
          const np = i / v.count;
          let d = phase - np;
          if (d < 0) d += 1;
          const win = HIT_WINDOW / l.cycle;
          const hot = running && d < win ? 1 - d / win : 0;
          const [x, y] = pt(np, r);
          const rad = (i === 0 && v.accent ? 7 : 5) + hot * 9;
          if (hot > 0.01 && !v.muted) {
            g.globalAlpha = 0.25 * hot;
            g.fillStyle = col;
            g.beginPath();
            g.arc(x, y, rad + 10, 0, Math.PI * 2);
            g.fill();
          }
          g.globalAlpha = v.muted ? 0.3 : 0.55 + 0.45 * hot;
          g.fillStyle = v.muted ? muted : col;
          g.beginPath();
          g.arc(x, y, rad, 0, Math.PI * 2);
          g.fill();
        }
        const [lx, ly] = pt(0, r + 16);
        g.globalAlpha = 1;
        g.fillStyle = v.muted ? muted : col;
        g.font = "600 11px system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(String(v.count), lx + 14, ly);
      });

      if (running) {
        g.globalAlpha = 0.35;
        g.strokeStyle = fg;
        g.lineWidth = 3;
        g.lineCap = "round";
        g.beginPath();
        for (let st = 0; st <= 24; st++) {
          const [x, y] = pt(phase - (0.11 * st) / 24, outer);
          if (st === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }

      g.globalAlpha = 0.9;
      g.strokeStyle = fg;
      g.fillStyle = fg;
      g.lineWidth = 3;
      g.lineCap = "round";
      const [tx, ty] = pt(phase, outer + 4);
      const [bx, by] = pt(phase + 0.5, inner * 0.5);
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(tx, ty);
      g.stroke();
      g.beginPath();
      g.arc(tx, ty, 5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(c, c, 7, 0, Math.PI * 2);
      g.fill();

      g.globalAlpha = 1;
      g.fillStyle = muted;
      g.font = "600 15px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(vs.map((v) => v.count).join(" : "), c, c + inner * 0.5);

      if (running) raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [running, voices, cycle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || (e.target as HTMLElement).closest("input, select, textarea, button")) return;
      e.preventDefault();
      setRunning((r) => !r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const patch = (id: number, p: Partial<Voice>) => setVoices((vs) => vs.map((v) => (v.id === id ? { ...v, ...p } : v)));

  const addRing = () => {
    if (voices.length >= 5) return;
    const used = new Set(voices.map((v) => v.color));
    const color = [0, 1, 2, 3, 4].find((i) => !used.has(i)) ?? voices.length;
    const count = [5, 7, 2, 6].find((n) => !voices.some((v) => v.count === n)) ?? 5;
    setVoices([...voices, voice(count, color, 54)]);
  };

  const cyclesPerMin = Math.round(60 / cycle);

  return (
    <div className="page">
      <PageHeader title="Polyrhythm" subtitle="Each ring is one pulse divided into equal steps. The hand sweeps one turn per cycle and strikes a ring whenever it passes a dot, so the rings line up only at the top." />
      <div className="poly-layout">
        <div className="poly-wheel">
          <canvas ref={canvas} aria-label={`Polyrhythm wheel ${voices.map((v) => v.count).join(" against ")}`} />
        </div>
        <div className="poly-controls">
          <Button variant="primary" className="block" onClick={() => setRunning(!running)}>
            {running ? Icon.stop : Icon.play} <span className="btn-fixed">{running ? "Stop" : "Play"}</span>
          </Button>
          <Slider label="Tempo" value={5 - cycle} min={1} max={4.4} step={0.01} onChange={(v) => setCycle(Math.min(4, Math.max(0.6, 5 - v)))} display={`${cyclesPerMin} cycles/min`} />

          {voices.map((v) => (
            <Card key={v.id} className="voice-card">
              <div className="voice-row">
                <span className="dot" style={{ background: COLORS[v.color % COLORS.length] }} />
                <Stepper label="Steps" value={v.count} min={2} max={12} onChange={(count) => patch(v.id, { count })} />
                <IconButton label="Remove ring" onClick={() => setVoices(voices.filter((x) => x.id !== v.id))} disabled={voices.length <= 1}>
                  {Icon.minus}
                </IconButton>
              </div>
              <div className="voice-row">
                <Select label="Pitch" hideLabel value={v.pitch} options={PITCHES.some((p) => p.value === v.pitch) ? PITCHES : [...PITCHES, { label: "Custom", value: v.pitch }]} onChange={(pitch) => patch(v.id, { pitch })} />
                <Checkbox label="Accent" checked={v.accent} onChange={(accent) => patch(v.id, { accent })} />
                <Checkbox label="Mute" checked={v.muted} onChange={(muted) => patch(v.id, { muted })} />
              </div>
            </Card>
          ))}

          <div className="button-row">
            <Button onClick={addRing} disabled={voices.length >= 5}>
              {Icon.plus} Add ring
            </Button>
            <Select
              label="Presets"
              hideLabel
              value=""
              options={[{ value: "", label: "Presets…" }, ...PRESETS.map(([name]) => ({ value: name, label: name }))]}
              onChange={(name) => {
                const preset = PRESETS.find((p) => p[0] === name);
                if (preset) setVoices(preset[1].map((n, i) => voice(n, i, PITCHES[Math.min(i + 1, PITCHES.length - 1)].value)));
              }}
            />
          </div>

          <Card title="Implied tempos">
            {voices.map((v) => (
              <div className="tempo-row" key={v.id}>
                <span className="dot" style={{ background: COLORS[v.color % COLORS.length] }} />
                <span>{v.count} per cycle</span>
                <span className="muted mono">{Math.round((v.count * 60) / cycle)} BPM</span>
              </div>
            ))}
            <p className="muted small">A 3 : 4 polyrhythm is “3 in the time of 4”. Feel each ring as its own steady beat; the interference between them is the groove.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
