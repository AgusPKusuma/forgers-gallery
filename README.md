# THE 3 A.M. HOTEL — 12 rooms, 84 things that moved

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/AgusPKusuma/forgers-gallery/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/AgusPKusuma/forgers-gallery/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game set in a hotel that rearranges itself at
3 a.m. Every room is shown twice — **before midnight** and **after
3 a.m.** — and seven things moved while you slept. Click either panel
to catch them: the counter reads *"3 of 7 moved — 4 still hiding"*
until the room settles and earns its grade.

**12 rooms × 7 differences = 84 things that moved.** The Lobby, the
Kitchen, the Library, the Pool, the Observatory, the Ballroom, the
Greenhouse, the Cellar, Suite 13, the Elevator Hall, the Rooftop and
the Boiler Room — each painted procedurally on canvas with its own
palette, furniture and night windows. No image files, no network:
open `game/index.html` in a desktop browser and play offline.

## How it plays

- **Twin panels, click either side.** Found differences get a green
  ring and check on both panels; every find is announced by name
  ("The brass key vanished from its hook").
- **Seven kinds of betrayal**: changed colour, vanished, slid
  sideways, a twin appeared, flipped, grew a detail, changed pattern.
- **Streaks and score**: consecutive finds pay more; a miss costs 40
  and breaks the streak.
- **Hints cost 150** and pulse a dashed ring around something unfound.
- **Flashlight (F)** dims both rooms to a torch beam that mirrors
  across the twin panels. **Loupe (L)** magnifies under a brass glass.
- **Three modes**: Rounds (12 rooms in order), Blitz (90 seconds for
  the whole hotel), Zen (no timer, no score).
- **Grades S/A/B/C** per room, kept on the door in room select (R),
  with hotel-wide progress out of 84.
- **Keyboard**: arrows move a reticle, Enter hunts, Tab swaps panel,
  H hint, F flashlight, L loupe, N next room, 1/2/3 modes.
- **Sound**: synthesized WebAudio — found chime, miss thud, hint
  shimmer, door chord, and a quiet music-box waltz. No audio files.

## Verified, not promised

Every one of the 84 differences is pixel-audited in the browser: the
right panel is rendered with and without each single betrayal, and
the changed pixels inside the click radius are counted — a difference
nobody can see would fail the audit. A headless playtest clicks all
84 through the real rules.

## Layout

- `game/index.html` — the page (one canvas, offline)
- `game/src/rooms.js` — the 12 rooms and their 84 named differences
- `game/src/render-room.js` — procedural room painter + object painters
- `game/src/state.js` — rules: scoring, streaks, hints, grades, modes
- `game/src/audio.js` — synthesized sounds and the waltz
- `game/src/main.js` — layout, twin panels, flashlight, loupe, input
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output`
  and writes the dossier with `vendor/makefun-game.ts`
- `serve.ts` — `node serve.ts`, then http://localhost:8080

Built for the make.fun competition
[best-spot-the-difference-game-20261215-0400](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).
MIT licensed.
