# Morse Code

Interactive Morse trainer: a gold-on-black binary tree. Tap for a dit, hold for a dash, and watch the path light.

First prototype video (28 August 2026): [watch on X](https://x.com/FaceForGames/status/2093399334939210112)

This prototype is not listed on FaceForGames.com.

## Play

- **Board** — key letters on the tree
- **Challenge, Ear drill, Koch, Blind, Rhythm, Ghost copy, QSO, Famous codes, Duel, Daily cipher**
- Pace presets, origin / mirror, air copy

The Games menu also includes **Send**: type a sentence, then key it one letter at a time.

On first load, Board plays E, A and R, then waits for you.

## Controls

- Space, J, the on-screen KEY, or a tap on empty board space: hold the paddle. A short press is a dit. A longer hold is a dash.
- `.` inserts a dit. `-` or `_` inserts a dash.
- Pause after the last symbol to commit the letter. A longer quiet stretch inserts a space on Board.
- Drag the card to tilt it.
- Click a letter on Board to light and play that code.
- In local Duel, player two uses Enter.
- Settings change pace, put the antenna at the bottom, or reverse left and right.
- Air copy asks for the microphone and listens for a nearby 612 Hz key. Audio stays in the browser.

## Develop

```bash
npm install
npm run dev
```

The dev server listens on port 8080.

```bash
npm run build
npm run preview
```

## Test

```bash
npm run typecheck
npm run lint
npm run test
```

`npm test` covers scaffold scripts and helpers. There are no Morse-specific automated tests yet. After a gameplay change, check the affected mode in the browser.

## Documentation

- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): concept, controls, modes, current build versus open questions
- [AGENTS.md](AGENTS.md): instructions for coding agents
- [roadmap.md](roadmap.md): done, next and later
- [CLAUDE.md](CLAUDE.md): short pointer for Claude-based agents

Built with TanStack Start, Tailwind, and GSAP.
