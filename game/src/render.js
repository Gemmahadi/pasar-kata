// Pasar Kata — DOM rendering. All visible feedback goes through here:
// green accepted + points breakdown, red rejected + exact reason, chain
// chips, meters, hearts, boss panel, and the start / over / win screens.

import { NIGHTS, STALL_EMOJI, RUSH_AT_STREAK } from "./config.js";

const $ = (id) => document.getElementById(id);

function show(id, on) {
  const el = $(id);
  if (el) el.classList.toggle("hidden", !on);
}

export function showScreen(name) {
  for (const s of ["start", "play", "over", "win"]) show("screen-" + s, s === name);
}

function heartsHtml(n) {
  let h = "";
  for (let i = 0; i < 3; i++) h += `<span class="heart${i < n ? "" : " lost"}">♥</span>`;
  return h;
}

function chipsHtml(chain) {
  const last = chain.slice(-6);
  if (!last.length) return `<span class="chip empty">No words yet — type the first one!</span>`;
  return last.map((w, i) => {
    const isLast = i === last.length - 1;
    return `<span class="chip${isLast ? " last" : ""}">${w.toUpperCase()}${isLast ? "" : " →"}</span>`;
  }).join("");
}

function dotsHtml(done, total, mistakes, allowed) {
  let d = "";
  for (let i = 0; i < total; i++) d += `<span class="dot${i < done ? " done" : ""}">●</span>`;
  return d + (mistakes > 0 ? ` <span class="mistake">✖ ${mistakes}/${allowed} mistake used</span>` : "");
}

export function render(state) {
  const night = NIGHTS[state.nightIdx];
  showScreen(state.screen);

  // ---- HUD (play screen) ----
  if (state.screen === "play") {
    $("hud-night").textContent = `Night ${night.n} / 7`;
    $("hud-score").textContent = state.score.toLocaleString("en-US");
    $("hud-hearts").innerHTML = heartsHtml(state.hearts);
    $("hud-best").textContent = `Best ${state.best.toLocaleString("en-US")}`;
    $("stall-banner").innerHTML =
      `<span class="stall-emoji">${STALL_EMOJI[night.theme]}</span> ` +
      `<span class="stall-name">${night.stall}</span>` +
      `<span class="stall-theme"> · ${night.theme} words · min ${night.minLen} letters</span>`;
    $("night-progress").textContent =
      state.phase === "boss"
        ? `BOSS — chain ${state.boss.done} / ${state.boss.need} in a row`
        : `Chains ${state.chainsDone} / ${night.need} tonight`;
    $("progress-fill").style.width =
      (state.phase === "boss"
        ? (state.boss.done / state.boss.need) * 100
        : (state.chainsDone / night.need) * 100) + "%";

    // Timer bar
    const pct = Math.max(0, (state.timeLeft / state.timeMax) * 100);
    $("timer-fill").style.width = pct + "%";
    $("timer-fill").classList.toggle("low", state.timeLeft <= 5);
    $("timer-text").textContent = `${Math.ceil(state.timeLeft)}s`;

    // Bigram — the twist, shown BIG
    $("bigram-big").textContent = state.required || "••";
    $("bigram-sub").textContent = state.required
      ? `Next word must start with ${state.required}`
      : "Fresh chain — any word starts it";
    $("last-word").textContent = state.lastWord
      ? `Last word: ${state.lastWord.toUpperCase()}  (ends …${state.lastWord.slice(-2).toUpperCase()})`
      : "The stall keeper gives you the first word — chain from it!";

    // Banned letter badge
    const banned = $("banned-badge");
    if (night.banned) {
      banned.classList.remove("hidden");
      banned.textContent = `⛔ Banned tonight: the letter ${night.banned}`;
    } else banned.classList.add("hidden");

    // Chain chips (last 6)
    $("chain-chips").innerHTML = chipsHtml(state.chain);

    // Streak + Ramai meter
    $("streak-label").textContent = `Streak ${state.streak} · Best ${state.bestStreak}`;
    const rushPct = Math.min(100, (state.streak / RUSH_AT_STREAK) * 100);
    $("ramai-fill").style.width = rushPct + "%";
    $("ramai-label").textContent =
      state.rushLeft > 0
        ? `🔥 RAMAI RUSH! Double points — ${state.rushLeft} word${state.rushLeft === 1 ? "" : "s"} left`
        : state.streak >= RUSH_AT_STREAK - 1
          ? "Ramai meter almost full — one more word!"
          : `Ramai meter — streak ${state.streak}/${RUSH_AT_STREAK} for double points`;

    // Power-up buttons + counts
    $("pu-kamus-count").textContent = `×${state.powerups.kamus}`;
    $("pu-time-count").textContent = `×${state.powerups.time}`;
    $("pu-wild-count").textContent = `×${state.powerups.wild}`;
    $("btn-kamus").disabled = state.powerups.kamus <= 0;
    $("btn-time").disabled = state.powerups.time <= 0;
    $("btn-wild").disabled = state.powerups.wild <= 0 || state.wildActive;
    $("btn-wild").classList.toggle("active", state.wildActive);

    // Hint line
    $("hint-line").textContent = state.hint || (state.wildActive ? "Huruf Liar active — any real word counts!" : "");
    $("hint-line").classList.toggle("hidden", !state.hint && !state.wildActive);

    // Boss panel
    const bossOn = state.phase === "boss";
    show("boss-panel", bossOn);
    if (bossOn) {
      $("boss-name").textContent = `👹 ${night.bossName} — beat him: chain ${state.boss.need} in a row!`;
      $("boss-dots").innerHTML = dotsHtml(state.boss.done, state.boss.need, state.boss.mistakes, state.boss.mistakesAllowed);
    }

    // Stamps
    $("stamps").innerHTML = state.stamps.length
      ? state.stamps.map((s) => `<span class="stamp">✓ ${s}</span>`).join("")
      : `<span class="stamp none">No Juragan stamps yet</span>`;
  }

  // ---- Feedback (always visible on play screen) ----
  const fb = $("feedback");
  if (state.feedback) {
    fb.className = "feedback " + state.feedback.kind;
    fb.innerHTML = state.feedback.html;
    fb.classList.remove("hidden");
  } else {
    fb.classList.add("hidden");
  }

  // ---- Start screen ----
  if (state.screen === "start") {
    $("best-score").textContent = state.best > 0
      ? `Best score so far: ${state.best.toLocaleString("en-US")}`
      : "No score yet — be the first Juragan Pasar!";
  }

  // ---- Game over ----
  if (state.screen === "over") {
    $("over-score").textContent = state.score.toLocaleString("en-US");
    $("over-detail").textContent =
      `You reached Night ${night.n} (${night.stall}) · ${state.wordsPlayed} words played · best chain ${state.bestStreak}`;
  }

  // ---- Win screen ----
  if (state.screen === "win") {
    $("win-score").textContent = state.score.toLocaleString("en-US");
    const acc = state.accepted + state.rejected > 0
      ? Math.round((state.accepted / (state.accepted + state.rejected)) * 100)
      : 100;
    $("win-stats").innerHTML =
      `<div><b>${state.wordsPlayed}</b><span>words played</span></div>` +
      `<div><b>${state.bestStreak}</b><span>best chain</span></div>` +
      `<div><b>${acc}%</b><span>accuracy</span></div>` +
      `<div><b>${state.stamps.length} / 3</b><span>Juragan stamps</span></div>`;
    $("win-stamps").innerHTML = state.stamps.map((s) => `<span class="stamp">✓ ${s}</span>`).join("");
  }
}

export function setFeedback(state, kind, html) {
  state.feedback = { kind, html };
  render(state);
}
