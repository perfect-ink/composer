import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { FEATURES, GROUPS } from "./features";
import { setKey, useAppState, workingKey } from "./state/store";
import { prefersFlats, signatureText } from "./theory/key";
import { PITCH_CLASSES, pcName } from "./theory/note";
import { SCALE_TYPES, scaleName } from "./theory/scale";
import { Icon, Select } from "./views/components/ui";
import { ChordDictionaryView } from "./views/ChordDictionaryView";
import { CircleOfFifthsView } from "./views/CircleOfFifthsView";
import { EarTrainingView } from "./views/EarTrainingView";
import { MetronomeView } from "./views/MetronomeView";
import { MixingView } from "./views/MixingView";
import { PianoView } from "./views/PianoView";
import { PolyrhythmView } from "./views/PolyrhythmView";
import { ProgressionView } from "./views/ProgressionView";
import { ReferenceView } from "./views/ReferenceView";
import { RhythmView } from "./views/RhythmView";
import { ScalesView } from "./views/ScalesView";

const VIEWS: Record<string, () => React.JSX.Element> = {
  progressions: ProgressionView,
  rhythm: RhythmView,
  "circle-of-fifths": CircleOfFifthsView,
  scales: ScalesView,
  chords: ChordDictionaryView,
  piano: PianoView,
  "ear-training": EarTrainingView,
  metronome: MetronomeView,
  polyrhythm: PolyrhythmView,
  mixing: MixingView,
  reference: ReferenceView,
};

function KeyBar() {
  const s = useAppState();
  const key = workingKey(s);
  const flats = prefersFlats(key);
  return (
    <div className="keybar">
      <div className="keybar-title">Working key</div>
      <div className="keybar-row">
        <Select
          label="Tonic"
          hideLabel
          value={s.tonic}
          options={PITCH_CLASSES.map((pc) => ({ value: pc, label: pcName(pc, flats) }))}
          onChange={(pc) => setKey(pc, s.scaleType)}
        />
        <Select
          label="Scale"
          hideLabel
          value={s.scaleType}
          options={SCALE_TYPES.map((t) => ({ value: t, label: scaleName(t) }))}
          onChange={(t) => setKey(s.tonic, t)}
        />
      </div>
      <div className="keybar-sig muted small">
        {signatureText(key)}
      </div>
    </div>
  );
}

export function App() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const current = FEATURES.find((f) => location.pathname.startsWith(`/${f.path}`));

  useEffect(() => {
    setNavOpen(false);
    document.title = current ? `${current.name} · Inspirato` : "Inspirato";
  }, [location.pathname, current]);

  return (
    <div className={`shell${navOpen ? " nav-open" : ""}`}>
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Open navigation" onClick={() => setNavOpen(true)}>
          {Icon.menu}
        </button>
        <span className="brand-name">Inspirato</span>
        <span className="topbar-section muted">{current?.name}</span>
      </header>

      <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />

      <aside className="sidebar" aria-label="Sections">
        <div className="brand">
          <img src="/icon.svg" alt="" width={32} height={32} />
          <span className="brand-name">Inspirato</span>
          <button type="button" className="icon-btn sidebar-close" aria-label="Close navigation" onClick={() => setNavOpen(false)}>
            {Icon.close}
          </button>
        </div>
        <nav className="nav">
          {GROUPS.map((g) => (
            <div className="nav-group" key={g}>
              <div className="nav-group-title">{g}</div>
              {FEATURES.filter((f) => f.group === g).map((f) => (
                <NavLink key={f.path} to={`/${f.path}`} className={({ isActive }) => `nav-link${isActive ? " is-active" : ""}`} title={f.blurb}>
                  {f.name}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <KeyBar />
      </aside>

      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/progressions" replace />} />
          {Object.entries(VIEWS).map(([path, View]) => (
            <Route key={path} path={`/${path}`} element={<View />} />
          ))}
          <Route path="*" element={<Navigate to="/progressions" replace />} />
        </Routes>
      </main>
    </div>
  );
}
