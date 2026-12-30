# Morse Code: agent instructions

These notes are for any coding agent working on this repository.

## Project purpose

Morse Code is a browser trainer. A gold-on-black binary tree lights as the player taps for a dit, holds for a dash, and pauses to commit a letter. The repository is a single initial commit of that prototype.

The game is not listed on FaceForGames.com. Document it as its own trainer. Do not describe it as a Face For Games site title, and do not invent an accessibility purpose for it.

GitHub is the source of truth.

## Required reading

Read `docs/GAME_DESIGN.md` before changing behaviour, modes, copy or layout. That file records what the code does today, what Mal has stated, known mismatches, and open questions.

Also read `roadmap.md` before adding work, and update both files when the design or the shipped behaviour changes.

## Setup and verification

```bash
npm install
npm run dev
```

The dev server listens on `0.0.0.0:8080`.

```bash
npm run build
npm run preview
npm run typecheck
npm run lint
npm run test
```

`npm run build` also runs database migrations from the app scaffold. `npm test` runs Node tests for scaffold scripts, app-data and auth helpers. There are no Morse-specific automated tests yet.

After a behaviour change, run `npm run typecheck` and `npm run lint`, then exercise the affected mode in the browser: Board keying, the mode you changed, and any shared HUD state such as pace, mute or the decoded tape.

## Architecture

```
src/routes/index.tsx          Home route. Renders MorseApp.
src/routes/__root.tsx         Document shell, title, fonts, auth provider.
src/components/morse/
  MorseApp.tsx                Stage, pointer tilt versus key, EAR intro, hydrate.
  Board2D.tsx                 Live SVG tree, traces, labels, target marks.
  HUD.tsx                     Menus, readouts, settings, badges, mode players.
  RhythmLane.tsx              Falling symbols for Rhythm key.
  paddle.ts                   Shared paddle timing, tone, hold-surface binding.
  Scene.tsx, MorseCard.tsx    Unused Three.js card. Not mounted by MorseApp.
src/store/morse.ts            Zustand store: modes, scoring, badges, listen.
src/lib/morse/
  data.ts                     Letter codes, node layout, tree walk helpers.
  content.ts                  QSO texts, famous signals, badges, daily sentence.
  pace.ts                     Timing presets.
  audio.ts                    Tone, blips, ready ping, dash-latch ping.
  listen.ts                   Microphone detection for Air copy.
  persist.ts                  localStorage save and load.
  motion.ts                   GSAP helpers and reduced-motion check.
  theme.ts                    Board colour constants.
src/styles.css                Tailwind tokens and board/HUD classes.
```

The live renderer is `Board2D`. Change the tree there unless you are deliberately restoring the unused 3D card.

Scaffold folders `src/lib/auth`, `src/lib/app-data`, `src/lib/db` and `src/lib/multiplayer` are present. The trainer does not use them for play or progress. Morse state lives in the Zustand store and `localStorage`.

## Conventions

- Keep game rules in `src/store/morse.ts` and `src/lib/morse/`. Keep drawing in the Morse components.
- Letter data and node positions belong in `src/lib/morse/data.ts`. If you add a symbol, update `CODES`, `NODES`, `CHILDREN` and `TRACES` together.
- Timing belongs in `src/lib/morse/pace.ts`. Do not hard-code a second set of gaps in the HUD.
- Audio goes through `src/lib/morse/audio.ts`. The Morse tone is 612 Hz so Air copy can hear it. Ready and dash-latch pings use other frequencies on purpose.
- Honour `reducedMotion()` from `src/lib/morse/motion.ts`.
- Persist only through `src/lib/morse/persist.ts`. If you add a saved field, extend the `Saved` type and the hydrate path.
- British English in user-facing copy is preferred for new documentation. Existing in-game strings can stay unless you are already editing them.

## Accessibility and privacy

- This prototype does not use the camera. Air copy may use the microphone. Keep microphone audio on the device. Stop tracks when listening ends.
- Keep fallback inputs: keyboard, pointer and the on-screen key.
- Keep `prefers-reduced-motion` behaviour.
- Do not add a requirement for camera, microphone or network play without a working fallback.

## Documentation rule

When you change mechanics, modes, controls or the intended design, update `docs/GAME_DESIGN.md` and `roadmap.md` in the same change. Keep Mal's stated intent separate from suggestions. Put unconfirmed ideas under a heading such as "Proposed ideas (not confirmed by Mal)".

## Hosting

The app is a TanStack Start and Vite project. It can be hosted on a normal Node or static-capable host. Lovable hosting and Lovable Cloud storage are a possible later step and are not set up now. Keep the trainer easy to host elsewhere. Do not add a host-specific dependency for core play.

## Out of scope for casual edits

Do not treat scaffold auth, preview-host bridges or PWA install pages as part of the Morse rules unless the task is about those systems.
