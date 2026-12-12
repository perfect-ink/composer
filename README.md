# Inspirato

A web app for learning music theory and sketching music, at **inspirato.kriogenx.com**.
Chord progressions, rhythm and syncopation, MIDI export, the circle of fifths, scales and
modes, a chord dictionary, a playable piano, ear training, a metronome and a polyrhythm
wheel. It runs entirely in the browser: audio is synthesised with the Web Audio API and
MIDI files are written client-side, so there is no backend.

Inspirato started life as **Composer**, a native SwiftUI macOS app. That app is kept,
unchanged, in [`legacy/macos/`](legacy/macos/) for reference.

## Develop

Requires Node.js 22+.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the theory and MIDI code (Vitest)
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

## Deploy (Coolify)

The repo builds a small nginx image (see [`Dockerfile`](Dockerfile) and
[`deploy/nginx.conf`](deploy/nginx.conf)).

- Build pack: **Dockerfile**
- Port: **80**
- Domain: `https://inspirato.kriogenx.com`
- Health check: `GET /healthz` returns `ok`
- Environment variables: none (see [`.env.example`](.env.example))

## What's inside

| Section | |
|---|---|
| **Chord Progressions** | Pick a key + scale/mode and a length (2–16). Generation styles: functional-harmony weighted walk, common progressions, pop loops, jazz ii–V–I chains, random diatonic. Options for 7th chords, inversions, borrowed chords and secondary dominants. Lock or re-roll individual chords. Playback with tempo, beats per chord and arpeggiation. Roman numerals, chord symbols, spellings and harmonic function for every chord. |
| **Rhythm & Syncopation** | Time signatures (4/4, 3/4, 2/4, 6/8, 9/8, 12/8, 5/4, 7/8), subdivisions down to sixteenths and triplets, swing, and a syncopation slider. Editable step grid (tap = hit, or switch to accent / tie mode; Alt-click and Shift-click on desktop) plus preset grooves. The pattern drives playback and export. |
| **MIDI Export** | Standard MIDI File (format 1, 480 PPQ) downloaded from the browser. Separate chord / bass / arpeggio tracks, the rhythm applied per chord, optional humanised timing and velocity, tempo and time-signature meta events. |
| **Circle of Fifths** | Interactive wheel (major outer, relative minor inner). Signature, accidentals, relative/parallel minor, neighbours and playable diatonic chords. Loads any key into the working key; the current progression is highlighted. |
| **Scales & Modes** | Any root × 14 scale types, with degrees, W/H step pattern, a piano view, ascending/descending playback, character notes and the seven modes side by side. |
| **Chord Dictionary** | Root × 21 qualities × inversion. Formula, interval stack, spellings, piano diagram, every inversion and sibling qualities. |
| **Piano** | Playable with mouse, touch or computer keys (A–L white, W E T Y U O black). Highlights the working scale or any chord. |
| **Ear Training** | Interval, chord-quality, cadence and scale-degree drills with a running score. |
| **Metronome** | 40–240 BPM, tap tempo, accented downbeat, subdivisions, beat lights. Space starts/stops. |
| **Polyrhythm** | Concentric rings (1–5 voices), each with 2–12 steps, swept by a rotating hand. Per-ring pitch, accent and mute, presets and implied BPMs. |
| **Mix & Master** | Drum EQ guide: a frequency map of the whole kit (kick, snare, toms, hi-hat, cymbals, overheads, room) on a log 20 Hz–20 kHz axis, colored by body, character, problem zones and filter regions, with per-drum notes and tips. Plus mixing notes (gain staging, EQ, compression, drum bus, low end, panning, reverb) and mastering notes (streaming loudness targets, EQ, compression, limiting, stereo). Content lives in `src/views/mixingContent.ts`. |
| **Reference** | Filterable theory cards and a glossary. |

The working key/scale picker in the sidebar is shared across every section and remembered
in the browser.

## Source layout

```
src/
  theory/   note, interval, scale, chord, key, progression, rhythm, random (SplitMix64)
  audio/    Web Audio engine (synth voices, clicks, progression playback)
  midi/     Standard MIDI File writer and progression exporter
  state/    shared app state (working key, progression, rhythm, export options)
  views/    one component per section; shared pieces in views/components/
  styles/   global.css (reset) and app.css (tokens, shell, controls, per-view rules)
```
