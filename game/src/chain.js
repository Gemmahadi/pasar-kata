// Pasar Kata — chain logic: bigrams, validation, followers, scoring.
// Pure functions over the word list; no DOM, no state.

import { WORDS } from "./words.js";
import {
  RARE_LETTERS, RARE_BONUS, POINTS_PER_LETTER, POINTS_PER_STREAK,
} from "./config.js";

// The word list as a Set for O(1) lookup, and a map from starting bigram
// to the words that start with it.
export const WORD_SET = new Set(WORDS.map((e) => e.w));
export const BY_START = new Map();
for (const e of WORDS) {
  const b = e.w.slice(0, 2);
  if (!BY_START.has(b)) BY_START.set(b, []);
  BY_START.get(b).push(e.w);
}

export function lastTwo(word) {
  return word.slice(-2).toUpperCase();
}

export function firstTwo(word) {
  return word.slice(0, 2).toUpperCase();
}

/** All list words starting with `bigram` that have not been used yet and
 *  pass the night's rules (min length, banned letter). */
export function followers(bigram, used, minLen, banned) {
  const list = BY_START.get(bigram.toLowerCase()) || [];
  return list.filter((w) => {
    if (used.has(w)) return false;
    if (w.length < minLen) return false;
    if (banned && w.toUpperCase().includes(banned)) return false;
    return true;
  });
}

export function randomFollower(bigram, used, minLen, banned, rng = Math.random) {
  const f = followers(bigram, used, minLen, banned);
  if (!f.length) return null;
  return f[Math.floor(rng() * f.length)];
}

/**
 * Validate a guess. Returns { ok: true } or { ok: false, reason } where
 * reason is the exact English message shown to the player.
 * opts: { required (bigram or null for a fresh chain), used Set, minLen,
 *         banned letter or null, wild (bool: Huruf Liar active) }
 */
export function validate(word, opts) {
  const w = (word || "").trim().toLowerCase();
  if (!w) return { ok: false, reason: "Type a word first" };
  if (!/^[a-z]+$/.test(w)) return { ok: false, reason: "Letters only, no spaces" };
  if (w.length < opts.minLen) {
    return { ok: false, reason: `Too short — min ${opts.minLen} letters` };
  }
  if (opts.banned && w.toUpperCase().includes(opts.banned)) {
    return { ok: false, reason: `Banned letter ${opts.banned} tonight` };
  }
  if (!WORD_SET.has(w)) return { ok: false, reason: "Not in the word list" };
  if (opts.used.has(w)) return { ok: false, reason: "Already used" };
  if (opts.required && !opts.wild && firstTwo(w) !== opts.required) {
    return { ok: false, reason: `Must start with ${opts.required}` };
  }
  return { ok: true, word: w };
}

/** Points breakdown for an accepted word. rush doubles the total. */
export function scoreWord(word, streak, rushActive) {
  const letters = word.length * POINTS_PER_LETTER;
  const rareCount = [...word.toUpperCase()].filter((c) => RARE_LETTERS.includes(c)).length;
  const rare = rareCount * RARE_BONUS;
  const streakPts = streak * POINTS_PER_STREAK;
  const base = letters + rare + streakPts;
  const total = rushActive ? base * 2 : base;
  return { letters, rare, rareCount, streakPts, base, total, doubled: rushActive };
}

/** Pick a fresh chain starter: a word from the night's theme (falling back
 *  to any word) that is unused, long enough, and has at least one follower. */
export function pickStarter(theme, used, minLen, banned, rng = Math.random) {
  // Prefer the night's own theme, fall back to any word in the list.
  const themed = WORDS.filter((e) => e.t === theme).map((e) => e.w);
  const pool = [...themed, ...WORDS.map((e) => e.w)]
    .filter((w) => !used.has(w) && w.length >= minLen && (!banned || !w.toUpperCase().includes(banned)));
  for (let i = 0; i < 40 && pool.length; i++) {
    const w = pool[Math.floor(rng() * pool.length)];
    if (followers(lastTwo(w), used, minLen, banned).length > 0) return w;
  }
  return pool[0] || "pasar";
}
