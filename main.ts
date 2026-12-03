// Pasar Kata — the hand-in program.
//
// The game is the static files in this directory's game/ folder (index.html
// plus plain ES modules, no libraries, no network requests). This program
// hands it in: it copies game/ and screenshots/ next to this file into the
// output directory and writes dossier.json there, the summary the judge
// reads, using the vendored make.fun library.
//
// Run it locally first:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader's container MAKEFUN_OUTPUT_DIR is unset and the output is
// /output. The output directory itself is never removed — only the entries
// inside it are cleared first, because the grader's /output is a
// root-owned mount and removing it fails with EACCES.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { lstatSync, openSync, closeSync, readSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Clear the inside of the output directory without touching the
// directory itself, then lay down a fresh copy of the entry.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

// The caps the scorer enforces: the dossier text budget, at most 4
// screenshots of 256 KiB each, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
  console.log(`Pasar Kata handed in: ${outDir}/dossier.json written.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first problem it meets; list all of them so
  // a local run shows everything that needs fixing, then exit 1.
  console.error(refusalSummary(outDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting (own implementation, same caps as buildDossier) ----

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Every reason buildDossier would refuse this entry, one line each. */
function findRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, "game");

  // Walk the game tree the way the dossier builder does: every entry
  // counts, file sizes add up, and a path over the byte cap is refused.
  if (!isDir(gameDir)) {
    problems.push("dossier: game/ is missing or not a directory");
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes: number | null = null;
    const longPaths: string[] = [];
    const queue: string[] = [""];
    while (queue.length > 0) {
      const rel = queue.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === "" ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        problems.push(`dossier: game/${rel === "" ? "" : rel + "/"} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === "" ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
        }
        entries++;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) queue.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === "index.html") indexBytes = st.size;
        } else {
          problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files only)`);
        }
      }
    }
    problems.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) problems.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths over ${fmt(GAME_PATH_MAX_BYTES)} bytes`);
    const maxFiles = caps.game_max_files ?? Infinity;
    if (entries > maxFiles) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxFiles)})`);
    const maxBytes = caps.game_max_bytes ?? Infinity;
    if (bytes > maxBytes) problems.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max ${fmt(maxBytes)})`);
    if (indexBytes === null) problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: plain files, name order, first by name is the cover.
  const shotsDir = join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push("dossier: screenshots/ is missing or not a directory");
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) problems.push("dossier: screenshots/ holds no image (the first by name is the cover)");
    if (names.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(", ")}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(path).size;
      if (size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, "r");
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = findRefusals(dir, caps);
  } catch {
    // A file that vanished mid-walk: fall through to buildDossier's words.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? "1 reason" : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join("\n");
}
