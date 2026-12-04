import { useState } from "react";
import { type RhythmPattern, stepsPerQuarter } from "../../theory/rhythm";
import { Segmented } from "./ui";

type EditMode = "hit" | "accent" | "tie";

/**
 * Editable step sequencer grid for a one-bar rhythm.
 * Click toggles a hit; ⌥/Alt-click toggles an accent; ⇧-click toggles a tie.
 * On touch screens, pick the edit mode with the segmented control instead.
 */
export function StepGrid({
  pattern,
  onChange,
  playingStep,
}: {
  pattern: RhythmPattern;
  onChange: (p: RhythmPattern) => void;
  playingStep?: number | null;
}) {
  const [mode, setMode] = useState<EditMode>("hit");
  const perBeat = Math.max(1, stepsPerQuarter(pattern.subdivision));

  const toggle = (i: number, m: EditMode) => {
    const steps = pattern.steps.map((s) => ({ ...s }));
    const s = steps[i];
    if (m === "accent") {
      s.accent = !s.accent;
      if (s.accent) s.active = true;
    } else if (m === "tie") {
      s.tie = !s.tie;
    } else {
      s.active = !s.active;
      if (!s.active) s.accent = false;
    }
    onChange({ ...pattern, steps });
  };

  return (
    <div className="step-grid-wrap">
      <div className="step-grid-toolbar">
        <Segmented
          label="Edit mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "hit", label: "Hit" },
            { value: "accent", label: "Accent" },
            { value: "tie", label: "Tie" },
          ]}
        />
        <span className="muted small">Shortcuts: Alt-click = accent, Shift-click = tie</span>
      </div>
      <div className="step-grid" style={{ gridTemplateColumns: `repeat(${pattern.steps.length}, minmax(0, 1fr))` }}>
        {pattern.steps.map((step, i) => {
          const beatStart = i % perBeat === 0;
          return (
            <div className="step-col" key={i}>
              <span className="step-num">{beatStart ? i / perBeat + 1 : "·"}</span>
              <button
                type="button"
                aria-label={`Step ${i + 1}${step.active ? ", hit" : ""}${step.accent ? ", accent" : ""}${step.tie ? ", tie" : ""}`}
                aria-pressed={step.active}
                className={[
                  "step",
                  beatStart ? "beat" : "",
                  step.active ? "on" : "",
                  step.accent ? "accent" : "",
                  step.tie ? "tie" : "",
                  playingStep === i ? "playing" : "",
                ].join(" ")}
                onClick={(e) => toggle(i, e.altKey ? "accent" : e.shiftKey ? "tie" : mode)}
              >
                {step.tie && <span className="tie-mark">→</span>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
