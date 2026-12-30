# Morse Code: game design

This document describes the Morse Code prototype as it exists in the repository, and separates that current state from anything Mal Duffin has stated. Suggestions that Mal has not confirmed are listed under **Proposed ideas (not confirmed by Mal)**.

## Concept

Morse Code is an interactive trainer built around a gold-on-black binary tree. The player taps for a dit, holds for a dash, and watches the path light from the antenna toward a letter.

The live board is a 2D SVG card. Circles mark a last step that was a dot. Upright capsules mark a last step that was a dash. A short pause after the last symbol commits the letter.

On first load in Board mode, the card plays `E`, `A`, then `R` and shows `EAR` before handing control to the player.

### What Mal has stated

- The repository README: "Interactive Morse trainer: a gold-on-black binary tree. Tap for a dit, hold for a dash."
- 28 August 2026: he was looking into gamifying Morse Code input, with simple input of tap, hold and pause.
- The same day he posted the prototype on @FaceForGames.
- The message shown on the card was meant to be the first message sent by Morse code.

### What Mal has not stated

Mal has not published a site card, audience brief, or long-term design for this prototype. It is not listed on FaceForGames.com. Face For Games site copy describes other titles and the studio's usual inputs (face, hands, single switch, sometimes voice). That site copy is context for the studio, not a design brief for this game.

## Who it is for

The code is a Morse trainer with several practice games. Mal has not named a primary audience. Open questions at the end of this document ask him to confirm who it is for.

## Core loop

1. The player keys symbols with a tap or a hold.
2. Each symbol walks one step on the tree. The path lights from the antenna.
3. After a pause equal to the current letter gap, the letter on the current node is committed and the path returns to the antenna.
4. Board mode appends the letter to a decoded tape. Game modes score the result against a target.

A hold that lasts at least the dash-latch time is treated as a dash as soon as that time is reached. The player can then release. A shorter press is a dit when the key comes up.

If a symbol has no branch from the current node, the path resets.

### Timing

Pace presets live in `src/lib/morse/pace.ts`. Default pace is Amateur.

| Pace | Letter gap | Dash latch | Word gap |
| --- | --- | --- | --- |
| Beginner | 1.4 s | 360 ms | 2.2 s |
| Amateur | 0.8 s | 250 ms | 1.4 s |
| Intermediate | 0.45 s | 180 ms | 0.8 s |
| Expert | 0.22 s | 120 ms | 0.42 s |

Playback of a letter uses the same pace: dash length equals the latch time, dit length is one third of that, and the gap inside a letter matches the dit.

In Board mode, a quiet stretch equal to the word gap inserts a space on the decoded tape.

The Morse tone is a 612 Hz sine. A short 1860 Hz ping marks a committed letter. A 980 Hz ping marks a latched dash.

## Controls

| Input | Action |
| --- | --- |
| Space, J, on-screen KEY, or a tap on empty board space | Hold the paddle. Short press is a dit, longer hold is a dash. |
| `.` | Insert a dit immediately. |
| `-` or `_` | Insert a dash immediately. |
| Drag on the card | Tilt the card. A drag of more than about 9 px cancels a pending key press. |
| Click a letter node | Board mode only: show that letter's path and play its code. This does not append to the decoded tape. |
| Enter | Player two paddle in local Duel. |
| Settings | Pace, start at the bottom, reverse left and right. |
| Labels (`Aa`) and hints (`?`) | Toggle letter names and target highlighting. Labels stay off in Blind board. |

Pointer presses on the stage wait 90 ms before the paddle starts, so a drag can become a tilt instead of a key.

Air copy asks for the microphone and listens for a nearby 612 Hz tone. It is available from Board mode. Switching to another mode stops listening. Audio is processed in the browser. The game does not request the camera.

The on-screen KEY button, Space, and board taps all drive the same paddle. Keyboard and pointer remain available together.

## Accessibility and privacy in the current build

- `prefers-reduced-motion` skips GSAP motion and uses still poses.
- Interactive chips have a minimum height of 44 px on small screens.
- The SVG board has an accessible name that explains circles and rectangles.
- Microphone use is opt-in through Air copy. Tracks stop when listening ends.
- There is no camera tracking in this prototype.

Mal has not stated an accessibility purpose for this game. Keep the existing fallback inputs (keyboard, pointer, on-screen key) when changing controls.

## Mechanics, modes and content

The tree covers the 26 letters A to Z. Numbers and punctuation are absent from `CODES`.

Koch order on this board: K M R S U A P T L O W I N J E F Y V G H D B X C Z Q. Koch starts with two letters unlocked. Six correct hits unlock the next letter.

Letter sets used by Challenge, Ear drill, Blind board and Rhythm:

| Set | Letters |
| --- | --- |
| spark | E T |
| pulse | E T A N I M |
| wave | E T A N I M S O D R |
| field | A to Z |

Default set is `wave`. After a streak that is a multiple of five, Challenge and Blind board ask for a whole word from the matching word list. Ear drill stays on single letters. Koch never switches to words.

### Modes

| Mode | Store id | What the code does |
| --- | --- | --- |
| Board | `simple` | Free keying onto a decoded tape. First visit plays E, A, R. |
| Challenge | `challenge` | Key the target letter. Score, streak and combo. |
| Ear drill | `drill` | Play the target, then key it back. |
| Send | `transmit` | Type a sentence of letters and spaces, then key it one letter at a time. Play transmits the sentence with the path lighting. Default field text is HELLO THERE. Maximum 80 characters. |
| Koch campaign | `koch` | Targets come from the unlocked Koch set. |
| Blind board | `blind` | Letter names and hints are off. The player reads the shapes. |
| Rhythm key | `rhythm` | Dots and dashes fall toward a line. The player keys the matching symbol within 160 ms of the hit time. A note that passes 180 ms after the hit time is a miss. A round is one word from the current set. |
| Ghost copy | `ghost` | The card plays a path. The player copies the path. |
| QSO stories | `qso` | Copy one of four fixed messages: Distress, Weather, Intercept, QSO. |
| Famous codes | `famous` | Key one of ten historic texts, then the next signal in list order. |
| Duel | `duel` | Race to key the target letter. First clean letter takes the point. Against the CPU, the station answers after a delay based on code length. Local play uses Space for player one and Enter for player two. Three points awards the Duel won badge. The bout continues after that. |
| Daily cipher | `cipher` | One hidden sentence per UTC day, chosen from 15 fixed sentences. Completing it can copy a result line to the clipboard. |

Send is implemented and listed in the Games menu. The short README play list does not name it.

Air copy is a listen toggle, not a store mode. It forces Board mode.

### Scoring and badges

Letter hits in Challenge, Ear drill, Koch and Blind board score `25 + path length * 8 + combo * 5`. Completing a spelled message scores `80 + combo * 10`. Ghost copy scores 40. Rhythm scores `8 + combo`.

Badges, stored in `localStorage`:

| Badge | Requirement in code |
| --- | --- |
| First SOS | The decoded tape contains SOS. |
| Full alphabet | Every letter A to Z has been used. |
| Twenty streak | Twenty correct in a row. |
| Clean word | Finish a spelled word with no misses. |
| Silent hour | Sixty minutes of muted key-down time. |
| Koch graduate | Unlock all 26 letters. |
| Daily cipher | Finish today's sentence. |
| Duel won | Reach three points in a bout. |
| Ghost copy | Reproduce a flashed path. |
| On the beat | Ten rhythm hits in a row. |
| Air copy | Decode a letter while Air copy is listening. |
| Famous copy | Finish any historic signal. |

### Famous signals

| Signal | Date | Text the player keys |
| --- | --- | --- |
| First telegraph | 24 May 1844 | WHAT HATH GOD WROUGHT |
| Across the Atlantic | 12 December 1901 | SSS |
| First wireless hack | June 1903 | RATS |
| Titanic distress | 15 April 1912 | CQD CQD SOS DE MGY |
| Pearl Harbor | 7 December 1941 | TORA TORA TORA |
| V for Victory | 1941 to 1945 | V |
| D-Day go | 5 June 1944 | HALCYON PLUS FIVE FINALLY AND DEFINITELY CONFIRMED |
| Blink code | May 1966 | TORTURE |
| Morse on Mars | 2012 to present | JPL |
| Last cry | 1997 / 1999 | ALL USERS WE SHALL MISS YOU |

### Persistence

`localStorage` key `morse-code-v1`, with a one-time read of the older key `morse-glass-v1`. Saved fields: best streak, score, Koch unlock count, badges, silent time, letters used, pace, origin, mirror, and the daily cipher result.

Mute, labels, hints, letter set, and the current mode are not saved.

## Look and feel

The page is near-black (`#07080c`) with gold (`#e4c37a`) type and traces. Instrument Sans and IBM Plex Mono are loaded from Google Fonts. The card sits in CSS 3D perspective and can be dragged to tilt. A gold edge and a moving shine sit behind the SVG plate.

While keying, unreachable branches dim. The next possible dot and dash stay lit. A confirmed letter pulses green. A miss shakes the current node and uses the miss colour.

Board colours live in `src/lib/morse/theme.ts`. HUD colours live as CSS tokens in `src/styles.css`.

Settings can put the antenna at the bottom so the tree grows upward, and can mirror left and right.

## What the prototype implements today

- 2D SVG tree for A to Z, with origin and mirror options
- Tap, hold and pause keying, plus direct `.` and `-` keys
- All modes in the table above, including Send
- Pace presets, mute, labels, hints
- Air copy from the microphone
- Badges and local persistence
- Responsive HUD: side panels on wide screens, compact footer and menu on narrow screens
- First-load EAR playback on Board

## Known differences between versions and copy

There is one git commit: "Initial commit: Morse Code trainer" (29 August 2026). There is no second playable version in this repository.

Differences inside that single build:

| Area | In the running game | Elsewhere in the repo |
| --- | --- | --- |
| Board renderer | `MorseApp` draws `Board2D`. | `Scene.tsx` and `MorseCard.tsx` still contain a Three.js card. Nothing imports them. |
| Send mode | Present in the store and Games menu. | The README play list omits Send. |
| QSO | Four fixed messages, no timer. | The Games blurb says "Incoming traffic on a clock." |
| Famous codes | Next walks the list in order and wraps. First entry starts at the first signal. | The Famous panel says Next never deals one of the last seven. `pickFamous` exists and is unused. |
| Intro text | Board plays and shows EAR. | Mal said the message shown was meant to be the first message sent by Morse code. Famous codes includes WHAT HATH GOD WROUGHT as the 1844 telegraph text. |
| Duel | Local CPU or two keys on one device. | `src/lib/multiplayer/` holds unused peer-to-peer helpers. |
| Accounts and database | Morse progress stays in `localStorage`. | Auth, app-data and database helpers come from the app scaffold and are not used by the trainer. |
| Persistence key | Current key is `morse-code-v1`. | The legacy key is still named `morse-glass-v1`. |

## Where the game is aiming to end up

Mal has not stated a destination beyond gamifying Morse input with tap, hold and pause. Face For Games site copy says listed prototypes will be developed further and that multiplayer will be added where it fits. This prototype is not on that site, so that copy is not treated here as a plan for Morse Code.

## Proposed ideas (not confirmed by Mal)

These are possible extensions suggested by gaps in the current code. They are not Mal's stated plans.

- Add numbers, punctuation or prosigns, with a matching tree layout.
- Wire the unused Three.js card, or remove it.
- Make Famous codes follow the "last seven" deal described in the HUD, or change the HUD text.
- Add a real clock to QSO if the blurb should stay.
- Use the unused peer-to-peer helpers for online Duel.
- Save mute, labels, hints and letter set.
- Add Morse-specific automated tests. Current `npm test` covers scaffold scripts, app-data and auth helpers.

## Open questions for Mal

1. Who is this prototype for, and what should a finished version feel like?
2. Should it be listed on FaceForGames.com, or stay a separate trainer?
3. The Board intro shows EAR. Which message should count as the first Morse message on this card?
4. Should Send stay a first-class mode, and should the README list it?
5. Should the tree grow to numbers, punctuation or prosigns?
6. Should Duel stay local, or become networked play?
7. Should QSO have a clock, and should Famous codes deal at random?
8. Should progress stay on the device, or sync across devices later?
9. Should the unused 3D card return, or should the 2D board remain the only renderer?
