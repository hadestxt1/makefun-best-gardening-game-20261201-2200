// Sunpatch Hollow hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html in a
// desktop browser and it plays offline. This program's one job is delivery:
// it mirrors game/ and screenshots/ into the output folder and writes the
// dossier.json the judge reads, built by the vendored make.fun library.
//
// Local run:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DossierError, buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

// The scorer's ceilings, restated so a local run refuses exactly what the
// sealed gate would refuse: dossier text 160 KiB, at most 4 screenshots of
// 256 KiB each, game/ within 993 entries and 48 MiB, paths within 1000 bytes.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function outputDir(): string {
  const named = process.env.MAKEFUN_OUTPUT_DIR;
  return named !== undefined && named !== "" ? named : "/output";
}

function mirrorInto(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  cpSync(fromDir, toDir, { recursive: true });
}

function countTreeBytes(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const walk = (at: string): void => {
    for (const name of readdirSync(at)) {
      const full = join(at, name);
      const info = statSync(full);
      entries += 1;
      if (info.isDirectory()) walk(full);
      else bytes += info.size;
    }
  };
  walk(dir);
  return { entries, bytes };
}

function preflightNotes(root: string): string[] {
  const notes: string[] = [];
  const gameDir = join(root, "game");
  if (!existsSync(join(gameDir, "index.html"))) notes.push("game/index.html is missing");
  const tree = countTreeBytes(gameDir);
  if (tree.entries > 993) notes.push(`game/ holds ${tree.entries} entries (max 993)`);
  if (tree.bytes > 50331648) notes.push(`game/ files total ${tree.bytes} bytes (max 50331648)`);
  const shots = readdirSync(join(root, "screenshots")).filter((name) => !name.startsWith("."));
  if (shots.length < 3 || shots.length > 4) notes.push(`screenshots/ holds ${shots.length} images (want 3 or 4)`);
  for (const name of shots) {
    const size = statSync(join(root, "screenshots", name)).size;
    if (size > 262144) notes.push(`screenshots/${name} is ${size} bytes (max 262144)`);
  }
  return notes;
}

function main(): void {
  const root = dirname(fileURLToPath(import.meta.url));
  const out = outputDir();
  mkdirSync(out, { recursive: true });
  mirrorInto(join(root, "game"), join(out, "game"));
  mirrorInto(join(root, "screenshots"), join(out, "screenshots"));
  try {
    const dossier = buildDossier(out, GATE_CAPS);
    writeFileSync(join(out, "dossier.json"), dossier);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const notes = preflightNotes(root);
    console.error(`main.ts: dossier refused — ${err.message}`);
    for (const note of notes) console.error(`  also: ${note}`);
    process.exitCode = 1;
  }
}

main();
