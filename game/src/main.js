// Pasar Kata — state machine: nights, timer, bosses, power-ups, scoring.
// The twist: every word must start with the last two letters of the
// previous word. A dead-end bigram (no unused follower left) starts a fresh
// chain instead of ending the game.

import { NIGHTS, START_HEARTS, BOSS_BONUS, BOSS_CHAIN, BOSS_MISTAKES_ALLOWED, RUSH_AT_STREAK, RUSH_WORDS, POWERUPS } from "./config.js";
import { NIGHT_STARTERS, BOSS_STARTERS } from "./words.js";
import { lastTwo, followers, validate, scoreWord, pickStarter, randomFollower } from "./chain.js";
import { render, setFeedback } from "./render.js";
import { sfxCorrect, sfxWrong, sfxTick, sfxBoss, sfxWin, sfxLose, sfxRush, setMuted, isMuted } from "./audio.js";

const BEST_KEY = "pasarkata_best";

export const state = {
  screen: "start",
  nightIdx: 0,
  phase: "chains", // 'chains' | 'boss'
  score: 0,
  hearts: START_HEARTS,
  streak: 0,
  bestStreak: 0,
  wordsPlayed: 0,
  accepted: 0,
  rejected: 0,
  chain: [],
  used: new Set(),
  required: null,
  lastWord: null,
  timeLeft: 0,
  timeMax: 25,
  rushLeft: 0,
  powerups: { kamus: POWERUPS.kamus.start, time: POWERUPS.time.start, wild: POWERUPS.wild.start },
  wildActive: false,
  boss: null, // { done, need, mistakes, mistakesAllowed }
  bossIdx: 0,
  stamps: [],
  hint: null,
  chainsDone: 0,
  feedback: null,
  best: 0,
  over: false,
  transitionPending: false, // a night/boss advance is scheduled; ignore input meanwhile
};

function loadBest() {
  try { state.best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; } catch { state.best = 0; }
}

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem(BEST_KEY, String(state.best)); } catch { /* private mode */ }
  }
}

function night() { return NIGHTS[state.nightIdx]; }

function resetTimer() {
  state.timeMax = night().timer;
  state.timeLeft = night().timer;
}

export function startGame() {
  state.screen = "play";
  state.nightIdx = 0;
  state.phase = "chains";
  state.score = 0;
  state.hearts = START_HEARTS;
  state.streak = 0;
  state.bestStreak = 0;
  state.wordsPlayed = 0;
  state.accepted = 0;
  state.rejected = 0;
  state.rushLeft = 0;
  state.powerups = { kamus: POWERUPS.kamus.start, time: POWERUPS.time.start, wild: POWERUPS.wild.start };
  state.wildActive = false;
  state.boss = null;
  state.bossIdx = 0;
  state.stamps = [];
  state.hint = null;
  state.chainsDone = 0;
  state.feedback = null;
  state.over = false;
  beginNight();
}

function beginNight() {
  const n = night();
  state.transitionPending = false;
  state.phase = "chains";
  state.boss = null;
  state.chainsDone = 0;
  state.chain = [];
  state.used = new Set();
  state.streak = 0;
  state.wildActive = false;
  state.hint = null;
  const starter = NIGHT_STARTERS[state.nightIdx];
  state.lastWord = starter;
  state.chain = [starter];
  state.used.add(starter);
  state.required = lastTwo(starter);
  resetTimer();
  setFeedback(state, "info",
    `<b>Night ${n.n} — ${n.stall}!</b> The keeper starts the chain with <b>${starter.toUpperCase()}</b>. ` +
    `Chain ${n.need} words. Your word must start with <b>${state.required}</b>.`);
  render(state);
}

function enterBoss() {
  const n = night();
  state.transitionPending = false;
  state.phase = "boss";
  const starter = BOSS_STARTERS[state.bossIdx];
  state.boss = { done: 0, need: BOSS_CHAIN, mistakes: 0, mistakesAllowed: BOSS_MISTAKES_ALLOWED };
  state.chain = [starter];
  state.used = new Set([starter]);
  state.lastWord = starter;
  state.required = lastTwo(starter);
  state.streak = 0;
  state.wildActive = false;
  state.hint = null;
  resetTimer();
  sfxBoss();
  setFeedback(state, "info",
    `<b>👹 BOSS — ${n.bossName}!</b> He hands you <b>${starter.toUpperCase()}</b>. ` +
    `Chain <b>${BOSS_CHAIN} in a row</b> from <b>${state.required}</b> — ${BOSS_MISTAKES_ALLOWED} mistake allowed. Beat him for +${BOSS_BONUS}!`);
  render(state);
}

function advanceNight() {
  if (state.nightIdx >= NIGHTS.length - 1) { winGame(); return; }
  state.nightIdx++;
  beginNight();
}

function winGame() {
  state.screen = "win";
  saveBest();
  sfxWin();
  render(state);
}

function gameOver() {
  state.screen = "over";
  state.over = true;
  saveBest();
  sfxLose();
  render(state);
}

function loseHeart(reasonHtml) {
  state.hearts--;
  state.streak = 0;
  state.rushLeft = 0;
  state.wildActive = false;
  sfxWrong();
  if (state.hearts <= 0) {
    setFeedback(state, "bad", reasonHtml + ` <b>No hearts left!</b>`);
    render(state);
    setTimeout(gameOver, 900);
    return false;
  }
  setFeedback(state, "bad", reasonHtml + ` <b>−1 ♥ (${state.hearts} left)</b> — streak reset.`);
  resetTimer();
  render(state);
  return true;
}

/** After an accepted word: check for a dead-end bigram. If the required
 *  bigram has no unused follower left, start a fresh chain (streak resets,
 *  score is kept). Returns true if a fresh chain started. */
function checkDeadEnd() {
  const n = night();
  if (followers(state.required, state.used, n.minLen, n.banned).length > 0) return false;
  const starter = pickStarter(n.theme, state.used, n.minLen, n.banned);
  state.lastWord = starter;
  state.chain = [starter];
  state.used.add(starter);
  state.required = lastTwo(starter);
  state.streak = 0;
  state.wildActive = false;
  resetTimer();
  setFeedback(state, "info",
    `<b>Jalan buntu — new chain!</b> No unused word starts with that bigram, so the keeper starts fresh with <b>${starter.toUpperCase()}</b>. Your score is kept, streak reset.`);
  render(state);
  return true;
}

export function submitWord(raw) {
  if (state.screen !== "play" || state.over || state.transitionPending) return;
  const n = night();
  const res = validate(raw, {
    required: state.required,
    used: state.used,
    minLen: n.minLen,
    banned: n.banned,
    wild: state.wildActive,
  });
  const input = document.getElementById("word-input");
  if (input) input.value = "";

  if (!res.ok) {
    state.rejected++;
    state.hint = null;
    if (state.phase === "boss") {
      state.boss.mistakes++;
      if (state.boss.mistakes > state.boss.mistakesAllowed) {
        // Boss fight failed: the Juragan laughs, the boss chain restarts.
        state.boss = null;
        state.hearts--;
        state.streak = 0;
        sfxWrong();
        if (state.hearts <= 0) { setFeedback(state, "bad", `<b>${res.reason}.</b> The Juragan wins this time.`); render(state); setTimeout(gameOver, 900); return; }
        setFeedback(state, "bad", `<b>${res.reason}.</b> ${n.bossName} laughs — the boss chain restarts! <b>−1 ♥ (${state.hearts} left)</b>`);
        enterBoss();
        return;
      }
    }
    loseHeart(`<b>${res.reason}.</b> “${(raw || "").trim().toUpperCase()}” was rejected.`);
    return;
  }

  const w = res.word;
  const rushActive = state.rushLeft > 0;
  const pts = scoreWord(w, state.streak, rushActive);
  state.score += pts.total;
  state.accepted++;
  state.wordsPlayed++;
  state.used.add(w);
  state.chain.push(w);
  state.lastWord = w;
  state.required = lastTwo(w);
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  if (state.rushLeft > 0) state.rushLeft--;
  const wasWild = state.wildActive;
  state.wildActive = false;
  state.hint = null;

  // RAMAI RUSH trigger
  let rushNote = "";
  if (state.streak >= RUSH_AT_STREAK && state.rushLeft === 0) {
    state.rushLeft = RUSH_WORDS;
    rushNote = ` <b>🔥 RAMAI RUSH! Double points for the next ${RUSH_WORDS} words!</b>`;
    sfxRush();
  } else {
    sfxCorrect();
  }

  const breakdown = `+${pts.total} pts — ${w.length} letters ×10 = ${pts.letters}` +
    (pts.rareCount > 0 ? ` + ${pts.rareCount} rare ×25 = ${pts.rare}` : ` + 0 rare`) +
    ` + streak ${state.streak - 1} ×5 = ${pts.streakPts}` +
    (pts.doubled ? ` ×2 RUSH` : ``);
  setFeedback(state, "ok",
    `<b>✓ ${w.toUpperCase()} accepted!</b>${wasWild ? " (Huruf Liar)" : ""}<br>${breakdown}.${rushNote}`);

  resetTimer();

  if (state.phase === "boss") {
    state.boss.done++;
    if (state.boss.done >= state.boss.need) {
      state.score += BOSS_BONUS;
      state.stamps.push(n.bossName);
      state.bossIdx++;
      state.transitionPending = true;
      sfxBoss();
      setFeedback(state, "ok",
        `<b>👹 BOSS BEATEN — ${n.bossName}!</b> +${BOSS_BONUS} points and a stamp! The market cheers.`);
      render(state);
      setTimeout(advanceNight, 1400);
      return;
    }
    // Dead-end inside a boss chain: the Juragan starts a new boss chain
    // instead of soft-locking the fight (score kept, boss progress reset).
    if (followers(state.required, state.used, n.minLen, n.banned).length === 0) {
      const starter = pickStarter(n.theme, state.used, n.minLen, n.banned);
      state.boss.done = 0;
      state.boss.mistakes = 0;
      state.chain = [starter];
      state.used = new Set([starter]);
      state.lastWord = starter;
      state.required = lastTwo(starter);
      state.streak = 0;
      state.wildActive = false;
      resetTimer();
      setFeedback(state, "info",
        `<b>Jalan buntu — new boss chain!</b> No unused word starts with that bigram, so ${n.bossName} starts fresh with <b>${starter.toUpperCase()}</b>.`);
      render(state);
      return;
    }
    render(state);
    return;
  }

  state.chainsDone++;
  if (state.chainsDone >= n.need) {
    state.transitionPending = true;
    if (n.boss) {
      render(state);
      setTimeout(enterBoss, 1200);
      return;
    }
    render(state);
    setTimeout(advanceNight, 1200);
    return;
  }

  if (!checkDeadEnd()) render(state);
}

export function usePowerup(kind) {
  if (state.screen !== "play" || state.over) return;
  const n = night();
  if (kind === "kamus") {
    if (state.powerups.kamus <= 0) return;
    state.powerups.kamus--;
    const hint = randomFollower(state.required, state.used, n.minLen, n.banned);
    state.hint = hint
      ? `📖 Kamus says: try “${hint.toUpperCase()}”`
      : "📖 Kamus shrugs — no hint for this bigram!";
    sfxTick();
  } else if (kind === "time") {
    if (state.powerups.time <= 0) return;
    state.powerups.time--;
    state.timeLeft = Math.min(state.timeMax + 10, state.timeLeft + 10);
    state.hint = "⏱ +10 seconds!";
    sfxTick();
  } else if (kind === "wild") {
    if (state.powerups.wild <= 0 || state.wildActive) return;
    state.powerups.wild--;
    state.wildActive = true;
    state.hint = null;
    sfxTick();
  }
  render(state);
  const input = document.getElementById("word-input");
  if (input) input.focus();
}

function onTimeout() {
  if (state.screen !== "play" || state.over) return;
  state.rejected++;
  loseHeart(`<b>Time up!</b> No word in ${night().timer}s.`);
}

// ---- timer loop ----
let lastWhole = -1;
setInterval(() => {
  if (state.screen !== "play" || state.over) return;
  state.timeLeft = Math.max(0, state.timeLeft - 0.1);
  const whole = Math.ceil(state.timeLeft);
  if (whole !== lastWhole) {
    lastWhole = whole;
    if (whole <= 5 && whole > 0) sfxTick();
  }
  if (state.timeLeft <= 0) { onTimeout(); return; }
  // Light timer-only DOM update (no full re-render each tick).
  const fill = document.getElementById("timer-fill");
  const txt = document.getElementById("timer-text");
  if (fill) {
    fill.style.width = Math.max(0, (state.timeLeft / state.timeMax) * 100) + "%";
    fill.classList.toggle("low", state.timeLeft <= 5);
  }
  if (txt) txt.textContent = `${Math.ceil(state.timeLeft)}s`;
}, 100);

// ---- wiring ----
function wire() {
  loadBest();
  const input = document.getElementById("word-input");
  const form = document.getElementById("word-form");
  form.addEventListener("submit", (e) => { e.preventDefault(); submitWord(input.value); input.focus(); });
  document.getElementById("btn-start").addEventListener("click", () => { startGame(); input.focus(); });
  document.getElementById("btn-retry").addEventListener("click", () => { startGame(); input.focus(); });
  document.getElementById("btn-again").addEventListener("click", () => { startGame(); input.focus(); });
  // NOTE: #btn-submit is type=submit, so the form's submit handler above is
  // its only path — a click handler here would submit every word twice
  // (the second time with an already-cleared input).
  document.getElementById("btn-kamus").addEventListener("click", () => usePowerup("kamus"));
  document.getElementById("btn-time").addEventListener("click", () => usePowerup("time"));
  document.getElementById("btn-wild").addEventListener("click", () => usePowerup("wild"));
  document.getElementById("btn-mute").addEventListener("click", (e) => {
    setMuted(!isMuted());
    e.currentTarget.textContent = isMuted() ? "🔇 Sound off" : "🔊 Sound on";
  });
  document.addEventListener("keydown", (e) => {
    if (state.screen !== "play" || state.over) return;
    // Power-up keys work even while the input has focus: digits can never
    // be part of a word, so 1/2/3 are always power-ups, never typed text.
    if (e.key === "1" || e.key === "2" || e.key === "3") {
      e.preventDefault();
      usePowerup(e.key === "1" ? "kamus" : e.key === "2" ? "time" : "wild");
    }
  });
  render(state);
}

// Expose a handle for screenshots / scripted playtests.
window.PasarKata = { state, startGame, submitWord, usePowerup, beginNight, enterBoss, render: () => render(state), NIGHTS };

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
else wire();
