import { audio } from "../../audio/engine";
import { intervalShortName } from "../../theory/interval";
import { mod12, pcName, type PitchClass } from "../../theory/note";

export type LabelStyle = "none" | "noteNames" | "degrees" | "intervals";

const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
const DEGREE_NAMES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

/**
 * A responsive piano keyboard. Highlights pitch classes or specific MIDI notes,
 * optionally labels notes, and can be played with the mouse, pen or touch.
 */
export function Piano({
  startNote = 48,
  octaves = 3,
  highlighted = [],
  root,
  highlightedNotes = [],
  pressed = [],
  labelStyle = "none",
  preferFlats = false,
  height = 130,
  onNoteDown,
  onNoteUp,
}: {
  startNote?: number;
  octaves?: number;
  highlighted?: PitchClass[];
  root?: PitchClass | null;
  highlightedNotes?: number[];
  pressed?: number[];
  labelStyle?: LabelStyle;
  preferFlats?: boolean;
  height?: number;
  /** When set, the keyboard sustains notes while held instead of playing one-shots. */
  onNoteDown?: (midi: number) => void;
  onNoteUp?: (midi: number) => void;
}) {
  const end = startNote + octaves * 12;
  const whites: number[] = [];
  for (let m = startNote; m <= end; m++) if (WHITE.has(mod12(m))) whites.push(m);
  const w = 100 / whites.length;
  const hl = new Set(highlighted.map(mod12));
  const hlNotes = new Set(highlightedNotes);
  const down = new Set(pressed);

  const label = (midi: number) => {
    const pc = mod12(midi);
    if (labelStyle === "noteNames") return pcName(pc, preferFlats);
    if (labelStyle === "degrees" && root != null && hl.has(pc)) return DEGREE_NAMES[mod12(pc - root)];
    if (labelStyle === "intervals") return root != null ? intervalShortName(mod12(pc - root)) : pcName(pc, preferFlats);
    return null;
  };

  const handlers = (midi: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      if (onNoteDown) onNoteDown(midi);
      else audio.play(midi, 90, 0.6);
    },
    onPointerUp: () => onNoteUp?.(midi),
    onPointerLeave: () => onNoteUp?.(midi),
  });

  const cls = (midi: number, black: boolean) => {
    const pc = mod12(midi);
    const isHl = hl.has(pc) || hlNotes.has(midi);
    const isRoot = isHl && root != null && mod12(root) === pc;
    return [
      "key",
      black ? "key-black" : "key-white",
      isRoot ? "is-root" : isHl ? "is-hl" : "",
      down.has(midi) ? "is-down" : "",
    ].join(" ");
  };

  return (
    <div className="piano" style={{ height }} role="group" aria-label="Piano keyboard">
      {whites.map((midi, i) => (
        <button
          type="button"
          key={midi}
          className={cls(midi, false)}
          style={{ left: `${i * w}%`, width: `${w}%` }}
          aria-label={pcName(mod12(midi), preferFlats) + (Math.floor(midi / 12) - 1)}
          {...handlers(midi)}
        >
          <span className="key-label">{label(midi)}</span>
        </button>
      ))}
      {whites.map((midi, i) =>
        [0, 2, 5, 7, 9].includes(mod12(midi)) && midi + 1 <= end ? (
          <button
            type="button"
            key={midi + 1}
            className={cls(midi + 1, true)}
            style={{ left: `${(i + 1) * w - w * 0.31}%`, width: `${w * 0.62}%` }}
            aria-label={pcName(mod12(midi + 1), preferFlats) + (Math.floor((midi + 1) / 12) - 1)}
            {...handlers(midi + 1)}
          >
            <span className="key-label">{label(midi + 1)}</span>
          </button>
        ) : null,
      )}
    </div>
  );
}
