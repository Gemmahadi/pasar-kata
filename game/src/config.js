// Pasar Kata — configuration: nights, timers, scoring, power-ups.
// The game is a Yogyakarta night-market WORD-CHAIN: every new word must
// START with the LAST TWO LETTERS of the previous word (Indonesian
// shiritori). Example: PASAR -> ARANG -> NGANTUK -> UKURAN ...

export const RARE_LETTERS = ["F", "Q", "V", "X", "Z"];
export const RARE_BONUS = 25; // points per rare letter in the word
export const POINTS_PER_LETTER = 10;
export const POINTS_PER_STREAK = 5; // +5 per current streak step
export const RUSH_AT_STREAK = 5; // streak of 5+ triggers RAMAI RUSH
export const RUSH_WORDS = 5; // rush doubles points for the next 5 words
export const BOSS_BONUS = 500;
export const BOSS_CHAIN = 5; // words in a row to beat a Juragan
export const BOSS_MISTAKES_ALLOWED = 1;
export const START_HEARTS = 3;

export const POWERUPS = {
  kamus: { key: "1", label: "Kamus Hint", start: 3, desc: "Shows one valid next word" },
  time: { key: "2", label: "+10 Seconds", start: 2, desc: "Adds 10s to the timer" },
  wild: { key: "3", label: "Huruf Liar", start: 1, desc: "Any real word accepted once" },
};

// Seven nights. timer = seconds per word; need = chains to finish the night;
// minLen = minimum word length; banned = a letter forbidden that night;
// boss = a Juragan boss fight follows the night's chains.
export const NIGHTS = [
  { n: 1, stall: "Lapak Sate", theme: "food", timer: 25, need: 8, minLen: 3, banned: null, boss: false, bossName: null },
  { n: 2, stall: "Lapak Batik", theme: "cloth", timer: 20, need: 9, minLen: 4, banned: null, boss: false, bossName: null },
  { n: 3, stall: "Lapak Mainan", theme: "toy", timer: 18, need: 10, minLen: 4, banned: null, boss: true, bossName: "Juragan #1 — Pak Darno" },
  { n: 4, stall: "Lapak Bunga", theme: "flower", timer: 16, need: 10, minLen: 5, banned: "S", boss: false, bossName: null },
  { n: 5, stall: "Lapak Antik", theme: "antique", timer: 14, need: 11, minLen: 5, banned: null, boss: true, bossName: "Juragan #2 — Bu Lastri" },
  { n: 6, stall: "Lapak Wayang", theme: "puppet", timer: 12, need: 12, minLen: 5, banned: null, boss: false, bossName: null },
  { n: 7, stall: "Lapak Juragan", theme: "antique", timer: 10, need: 12, minLen: 5, banned: "K", boss: true, bossName: "Juragan #3 — THE BIG JURAGAN" },
];

export const STALL_EMOJI = {
  food: "🍢", cloth: "🧵", toy: "🪀", flower: "🌸", antique: "🏺", puppet: "🎭",
};
