import { useSearchParams } from "react-router-dom";
import { assignLanes, formatRange, freqToFraction, logTicks } from "../theory/frequency";
import { Card, PageHeader, Segmented } from "./components/ui";
import { BAND_KINDS, DRUMS, MASTERING, MIXING, SPECTRUM, type FreqBand, type GuideCard } from "./mixingContent";

type Tab = "drums" | "mixing" | "mastering";
const TABS: { value: Tab; label: string }[] = [
  { value: "drums", label: "Drum EQ" },
  { value: "mixing", label: "Mixing" },
  { value: "mastering", label: "Mastering" },
];

const TICKS = logTicks();
/** Fraction of the axis a band needs before its label is drawn inside it. */
const MIN_LABEL_WIDTH = 0.09;
const pct = (hz: number) => `${(freqToFraction(hz) * 100).toFixed(3)}%`;

function bandStyle(b: FreqBand, lane = 0) {
  const left = freqToFraction(b.low) * 100;
  const width = (freqToFraction(b.high) - freqToFraction(b.low)) * 100;
  return { left: `${left}%`, width: `${width}%`, ["--lane" as string]: lane };
}

function Gridlines() {
  return (
    <div className="freq-grid" aria-hidden="true">
      {TICKS.map((t) => (
        <span key={t} style={{ left: pct(t) }} />
      ))}
    </div>
  );
}

function Axis() {
  return (
    <div className="freq-axis" aria-hidden="true">
      {TICKS.map((t) => (
        <span key={t} className={String(t)[0] === "1" ? "major" : "minor"} style={{ left: pct(t) }}>
          {t >= 1000 ? `${t / 1000}k` : t}
        </span>
      ))}
    </div>
  );
}

/** An EQ-style band chart on a log frequency axis (20 Hz–20 kHz). */
function FreqChart({ bands, label }: { bands: FreqBand[]; label: string }) {
  const lanes = assignLanes(bands);
  const laneCount = Math.max(...lanes) + 1;
  return (
    <figure className="freq-chart" aria-label={label}>
      <div className="freq-track" style={{ ["--lanes" as string]: laneCount }}>
        <Gridlines />
        {bands.map((b, i) => (
          <div key={b.label} className={`freq-band kind-${b.kind}`} style={bandStyle(b, lanes[i])} title={`${b.label} ${formatRange(b.low, b.high)}`}>
            {/* Narrow bands would only show an ellipsis; the list below names them. */}
            {freqToFraction(b.high) - freqToFraction(b.low) >= MIN_LABEL_WIDTH && <span>{b.label}</span>}
          </div>
        ))}
      </div>
      <Axis />
    </figure>
  );
}

function KindLegend() {
  return (
    <div className="legend small">
      {BAND_KINDS.map((k) => (
        <span key={k.kind}>
          <i className={`sw freq-sw kind-${k.kind}`} />
          {k.label} <span className="muted">· {k.hint}</span>
        </span>
      ))}
    </div>
  );
}

function BandList({ bands }: { bands: FreqBand[] }) {
  return (
    <dl className="band-list">
      {bands.map((b) => (
        <div key={b.label}>
          <dt>
            <i className={`sw freq-sw kind-${b.kind}`} aria-hidden="true" />
            <span className="strong">{b.label}</span>
            <span className="mono muted small">{formatRange(b.low, b.high)}</span>
          </dt>
          <dd className="muted">{b.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function DrumsTab({ drumId, onSelect }: { drumId: string; onSelect: (id: string) => void }) {
  const drum = DRUMS.find((d) => d.id === drumId) ?? DRUMS[0];
  return (
    <>
      <Card title="Drum kit frequency map">
        <p className="muted small">Where each part of the kit lives. Pick a drum for details.</p>
        <div className="kit-map" role="radiogroup" aria-label="Drum">
          {DRUMS.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={d.id === drum.id}
              className={`kit-row${d.id === drum.id ? " is-active" : ""}`}
              onClick={() => onSelect(d.id)}
            >
              <span className="kit-name">{d.name}</span>
              <span className="kit-track">
                <Gridlines />
                {d.bands.map((b) => (
                  <span key={b.label} className={`freq-band kind-${b.kind}`} style={bandStyle(b)} title={`${b.label} ${formatRange(b.low, b.high)}`} />
                ))}
              </span>
            </button>
          ))}
          <div className="kit-row kit-axis" aria-hidden="true">
            <span className="kit-name" />
            <Axis />
          </div>
        </div>
        <KindLegend />
      </Card>

      <Card title={`${drum.name} EQ`}>
        <p className="muted">{drum.summary}</p>
        <FreqChart bands={drum.bands} label={`${drum.name} frequency ranges`} />
        <BandList bands={drum.bands} />
        <div>
          <h3>Tips</h3>
          <ul className="tip-list">
            {drum.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </Card>
      <p className="muted small">
        Ranges are starting points to sweep from. Every drum, tuning, room and mic is different, so let your ears make the final call.
      </p>
    </>
  );
}

function GuideCards({ cards }: { cards: GuideCard[] }) {
  return (
    <div className="ref-grid">
      {cards.map((c) => (
        <Card key={c.title} title={c.title}>
          <p className="muted">{c.intro}</p>
          {c.rows && (
            <dl className="ref-rows">
              {c.rows.map(([a, b]) => (
                <div key={a}>
                  <dt>{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
            </dl>
          )}
          <ul className="tip-list">
            {c.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

export function MixingView() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get("tab"))?.value ?? "drums") as Tab;
  const drumId = params.get("drum") ?? DRUMS[0].id;
  const update = (next: Record<string, string>) => setParams({ ...Object.fromEntries(params), ...next }, { replace: true });

  return (
    <div className="page">
      <PageHeader title="Mix & Master" subtitle="Drum EQ maps, mixing notes and mastering targets.">
        <Segmented label="Guide section" value={tab} options={TABS} onChange={(t) => update({ tab: t })} />
      </PageHeader>

      {tab === "drums" && <DrumsTab drumId={drumId} onSelect={(id) => update({ drum: id })} />}

      {tab === "mixing" && (
        <>
          <Card title="The spectrum at a glance">
            <FreqChart bands={SPECTRUM} label="Frequency regions" />
            <BandList bands={SPECTRUM} />
          </Card>
          <GuideCards cards={MIXING} />
        </>
      )}

      {tab === "mastering" && <GuideCards cards={MASTERING} />}
    </div>
  );
}
