# AGENTS.md — Inspirato

Inspirato is a web app (Vite + React + TypeScript) for learning music theory and sketching music: chord progressions, rhythm, MIDI export, circle of fifths, scales, a chord dictionary, a piano, ear training, a metronome, polyrhythms and a mixing and mastering guide. It is a static site with no backend, deployed with Docker + nginx on Coolify at inspirato.kriogenx.com. See [README.md](README.md) for the feature list.

The original native macOS app (Composer, SwiftUI) lives in `legacy/macos/` and is no longer developed.

## Commands

Requires Node.js 22+.

- `npm install`: install dependencies.
- `npm run dev`: dev server on http://localhost:5173.
- `npm test`: Vitest unit tests (`src/__tests__/`).
- `npm run build`: type-check and build into `dist/`.

## Layout

- `src/theory/`: pure music-theory models. Keep these free of React, DOM and audio code.
- `src/audio/`: Web Audio playback (`audio` singleton). Schedule notes on the audio clock, not with timers.
- `src/midi/`: the hand-written Standard MIDI File writer and exporter.
- `src/state/store.ts`: shared app state (`useAppState()` plus action functions).
- `src/views/`: one component per section; reusable pieces in `views/components/` (`ui.tsx`, `Piano.tsx`, `StepGrid.tsx`).
- `src/styles/`: `global.css` (reset), `app.css` (tokens, shell, shared controls, then per-view rules).
- `Dockerfile`, `deploy/nginx.conf`: production image (port 80, SPA fallback, `/healthz`).

## Conventions

- Theory code stays deterministic and side-effect free; add tests for it in `src/__tests__/`.
- Use the shared controls in `views/components/ui.tsx` rather than raw form elements, so styling stays consistent.
- Never hardcode secrets or URLs; read them from environment variables and list them in `.env.example`. `VITE_` variables end up in the public bundle.
- New sections: add the view, register it in `src/features.ts` and in `VIEWS` in `src/App.tsx`.

## Design principles

Follow the [design principles](docs/rules/design-principles.md) for any UI work.

## After changing code

1. `npm test`
2. `npm run build`

Commit messages are one short, imperative line, like the existing history.
