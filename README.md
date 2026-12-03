# Pasar Kata — 7 nights, 5 stalls, 272 chain-words, 3 juragan bosses

A Yogyakarta night-market **word-chain** game for the browser. This is not a
guessing game: every new word must **start with the last two letters** of the
previous word (Indonesian shiritori).

> PASAR → **AR**ANG → **NG**ANTUK → **UK**URAN → **AN**AK …

## The game

- **7 nights** at 5 stalls: N1 Lapak Sate, N2 Lapak Batik, N3 Lapak Mainan
  (👹 boss), N4 Lapak Bunga, N5 Lapak Antik (👹 boss), N6 Lapak Wayang,
  N7 Lapak Juragan (👹 final boss).
- **Timer per word shrinks** every night: 25s → 20s → 18s → 16s → 14s →
  12s → 10s. Chains needed per night: 8, 9, 10, 10, 11, 12, 12. Minimum
  word length rises 3 → 4 → 4 → 5 → 5 → 5 → 5.
- **Boss nights:** after the night's chains, the Juragan hands you a hard
  starter word — chain 5 in a row, 1 mistake allowed. Beating a boss:
  +500 points and a stamp.
- **Scoring:** word length ×10 + 25 per rare letter (F, Q, V, X, Z) +
  streak ×5. A streak of 5+ triggers **RAMAI RUSH**: double points for the
  next 5 words. Every accepted word shows its points breakdown.
- **Lives:** 3 hearts. A wrong word or a timeout costs 1 heart and resets
  the streak. 0 hearts = game over. Survive all 7 nights to become
  **JURAGAN PASAR!**
- **Nights 4 and 7 ban one letter** (S, then K) — words containing it are
  rejected.
- **Power-ups (buttons or keys 1/2/3):** Kamus hint (×3), +10 seconds (×2),
  Huruf Liar wild card (×1) — any real word counts once.
- **Dead ends:** if the required bigram has no unused word left, the keeper
  announces "Jalan buntu — new chain!" and starts a fresh chain. Your score
  is kept, the streak resets.

## Rules & controls

- Type a word, press **Enter** (or click CHAIN IT). Mouse/tap works for
  every button.
- Feedback is immediate on every guess: green accepted + points breakdown,
  red rejected with the exact reason ("Must start with AR",
  "Not in the word list", "Already used", "Too short — min 5 letters",
  "Time up!").
- The chain history is always visible as chips (last 6 words) and the
  required bigram is shown BIG.
- **272 real Indonesian words** in `game/src/words.js`, tagged by stall
  theme (food, batik/cloth, toys, flowers, antiques, puppets). A checker
  script (`../tools/check-words.mjs`, kept out of the entry) verifies that
  every word's ending bigram has at least 2 other words starting with it,
  so a chain can always continue.

## Tech

- Plain static files under `game/` — no libraries, no webfonts, no
  network requests at all. All art is drawn in CSS; all sounds are
  WebAudio beeps synthesised in code.
- `game/src/config.js` — nights, timers, scoring constants.
- `game/src/words.js` — the word list.
- `game/src/chain.js` — bigram logic, validation, followers, scoring.
- `game/src/audio.js` — synthesised sound effects.
- `game/src/render.js` — DOM rendering, feedback, meters.
- `game/src/main.js` — state machine: timer, nights, bosses, power-ups.
- `game/src/shots.js` — deterministic demo states via
  `?shot=start|play|boss|end&seed=1` (screenshots only).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`.

## Run it

Serve `game/` with any static server (e.g. `python3 -m http.server` inside
`game/`) and open `http://localhost:8000` in desktop Chrome.
