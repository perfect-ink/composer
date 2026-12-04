import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "../audio/engine";
import { useAppState, workingKey } from "../state/store";
import { type Chord, chordNotes, type ChordQuality, makeChord, QUALITIES } from "../theory/chord";
import { intervalLongName } from "../theory/interval";
import { diatonicChords, keyShortName } from "../theory/key";
import { midiOf } from "../theory/note";
import { degreeLabels, scaleNotes } from "../theory/scale";
import { Button, Card, Icon, PageHeader, Segmented } from "./components/ui";

type Mode = "intervals" | "chordQuality" | "cadence" | "scaleDegree";

const MODES: { value: Mode; label: string }[] = [
  { value: "intervals", label: "Intervals" },
  { value: "chordQuality", label: "Chord quality" },
  { value: "cadence", label: "Cadences" },
  { value: "scaleDegree", label: "Scale degree" },
];

const INSTRUCTIONS: Record<Mode, string> = {
  intervals: "Two notes play in sequence. Name the interval between them.",
  chordQuality: "A chord plays. Identify its quality.",
  cadence: "A two-chord cadence plays in the working key. Name it.",
  scaleDegree: "The tonic plays, then a scale note. Name the scale degree.",
};

const QUIZ_QUALITIES: ChordQuality[] = ["major", "minor", "diminished", "augmented", "dominant7", "major7", "minor7", "halfDiminished7"];
const CADENCES: [string, number[]][] = [
  ["Authentic (V–I)", [5, 1]],
  ["Plagal (IV–I)", [4, 1]],
  ["Half (I–V)", [1, 5]],
  ["Deceptive (V–vi)", [5, 6]],
];

interface Question {
  notes: number[];
  chords: Chord[];
  answer: string;
  choices: string[];
}

const rand = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export function EarTrainingView() {
  const s = useAppState();
  const key = workingKey(s);
  const [mode, setMode] = useState<Mode>("intervals");
  const [q, setQ] = useState<Question | null>(null);
  const [result, setResult] = useState<{ text: string; tone: "good" | "bad" | "info" } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const first = useRef(true);

  const play = useCallback(
    (question: Question | null) => {
      if (!question) return;
      audio.stopAll();
      if (mode === "cadence") question.chords.forEach((c, i) => audio.playChord(chordNotes(c, 3), 84, 0.85, i * 0.9));
      else if (mode === "chordQuality") audio.playChord(question.notes, 84, 1.4);
      else audio.playSequence(question.notes, 0.6);
    },
    [mode],
  );

  const newQuestion = useCallback(
    (playIt = true) => {
      setRevealed(false);
      setResult(null);
      let next: Question;
      if (mode === "intervals") {
        const base = rand(55, 67);
        const semis = rand(1, 12);
        next = { notes: [base, base + semis], chords: [], answer: intervalLongName(semis), choices: Array.from({ length: 12 }, (_, i) => intervalLongName(i + 1)) };
      } else if (mode === "chordQuality") {
        const ql = pick(QUIZ_QUALITIES);
        next = { notes: chordNotes(makeChord(rand(0, 11), ql), 3), chords: [], answer: QUALITIES[ql].name, choices: QUIZ_QUALITIES.map((x) => QUALITIES[x].name) };
      } else if (mode === "cadence") {
        const dc = diatonicChords(key);
        const [name, degrees] = pick(CADENCES);
        const chords = dc.length === 7 ? degrees.map((d) => dc[d - 1].chord) : [];
        next = { notes: [], chords, answer: name, choices: CADENCES.map((c) => c[0]) };
      } else {
        const notes = scaleNotes(s.tonic, s.scaleType, 4);
        const idx = rand(0, notes.length - 1);
        const labels = [...degreeLabels(s.scaleType), "8"];
        next = { notes: [midiOf(s.tonic, 4), notes[idx]], chords: [], answer: labels[idx] ?? `${idx + 1}`, choices: labels.slice(0, notes.length) };
      }
      setQ(next);
      if (playIt) play(next);
    },
    [mode, key, s.tonic, s.scaleType, play],
  );

  // New question when the exercise changes. Audio waits for the user's first click (browser autoplay rules).
  useEffect(() => {
    newQuestion(!first.current);
    first.current = false;
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => audio.stopAll(), []);

  const check = (choice: string) => {
    if (!q || revealed || result?.tone === "good") return;
    setAttempts((a) => a + 1);
    if (choice === q.answer) {
      setScore((x) => x + 1);
      setResult({ text: `Correct: ${q.answer}`, tone: "good" });
    } else {
      setResult({ text: "Not quite. Try again or reveal the answer.", tone: "bad" });
    }
  };

  const cadenceUnavailable = mode === "cadence" && q?.chords.length === 0;

  return (
    <div className="page">
      <PageHeader title="Ear Training" subtitle={INSTRUCTIONS[mode]}>
        <span className="score">
          Score: {score} / {attempts}
        </span>
      </PageHeader>
      <Segmented label="Exercise" value={mode} options={MODES} onChange={setMode} />
      {cadenceUnavailable ? (
        <Card>
          <p className="muted">Cadences need a 7-note working key. {keyShortName(key)} has fewer notes; pick a major or minor key in the sidebar.</p>
        </Card>
      ) : (
        <>
          <div className="button-row">
            <Button variant="primary" onClick={() => play(q)}>
              {Icon.play} Play
            </Button>
            <Button onClick={() => newQuestion()}>New question</Button>
            <Button
              onClick={() => {
                setRevealed(true);
                if (q) setResult({ text: `Answer: ${q.answer}`, tone: "info" });
              }}
            >
              Reveal
            </Button>
          </div>
          <div className="choice-grid">
            {q?.choices.map((c) => (
              <Button key={c} onClick={() => check(c)} className={revealed && c === q.answer ? "is-answer" : ""}>
                {c}
              </Button>
            ))}
          </div>
          <p className={`result result-${result?.tone ?? "none"}`} aria-live="polite">
            {result?.text ?? " "}
          </p>
        </>
      )}
    </div>
  );
}
