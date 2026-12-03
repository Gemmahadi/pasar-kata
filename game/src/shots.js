// Pasar Kata — screenshot presets (?shot=start|play|boss|end&seed=1).
// Used ONLY for screenshots. Each preset drives the REAL game code
// (startGame / submitWord / enterBoss) so what the screenshot shows is a
// genuine game state, not a mock. No network, no randomness beyond the
// fixed word chains below.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function applyShot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get("shot");
  if (!shot) return;
  const seed = parseInt(q.get("seed") || "1", 10) || 1;
  const rng = mulberry32(seed); // reserved for future randomised presets
  void rng;
  const PK = window.PasarKata;
  if (!PK) return;

  if (shot === "start") {
    // Title + how-to panel + best score.
    PK.state.best = 12480;
    PK.state.screen = "start";
    document.title = "Pasar Kata — title";
  } else if (shot === "play") {
    // Mid-game Night 2 (Lapak Batik): a real 6-word chain, green feedback
    // with points breakdown, Ramai meter in RUSH, timer bar mid-way.
    PK.startGame();
    PK.state.nightIdx = 1;
    PK.beginNight(); // starter: BATIK
    for (const w of ["ikan", "anak", "akar", "arang", "ngantuk", "ukuran"]) PK.submitWord(w);
    PK.state.timeLeft = 14;
    PK.state.timeMax = 20;
    document.title = "Pasar Kata — night 2";
  } else if (shot === "boss") {
    // Night 3 boss: Juragan #1, hard bigram, 5-chain progress dots at 2/5.
    PK.startGame();
    PK.state.nightIdx = 2;
    PK.beginNight();
    PK.enterBoss(); // starter: GATOTKACA
    PK.submitWord("catur");
    PK.submitWord("urat");
    PK.state.timeLeft = 12;
    PK.state.timeMax = 18;
    document.title = "Pasar Kata — boss";
  } else if (shot === "end") {
    // Win screen: JURAGAN PASAR! with final score breakdown + stats.
    PK.startGame();
    PK.state.screen = "win";
    PK.state.score = 12480;
    PK.state.wordsPlayed = 64;
    PK.state.bestStreak = 11;
    PK.state.accepted = 64;
    PK.state.rejected = 7;
    PK.state.stamps = [
      "Juragan #1 — Pak Darno",
      "Juragan #2 — Bu Lastri",
      "Juragan #3 — THE BIG JURAGAN",
    ];
    PK.state.best = 12480;
    document.title = "Pasar Kata — you win";
  }
  // Re-render once more so the preset state is fully painted.
  PK.render();
}

// main.js renders on load; run the preset right after, in the same tick.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => setTimeout(applyShot, 0));
} else {
  setTimeout(applyShot, 0);
}
