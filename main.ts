// SUNGAI API — The Lantern Archipelago: hand-in program (Node 22, stdlib only).
//
// The game itself is the static site under game/ (index.html plus ES modules,
// no build step, no network). This program copies game/ and screenshots/
// from beside this file into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there with the
// vendored make.fun library, under the same caps the kit starter uses.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse anyway (over 4 screenshots or one
// over 256 KiB, over 993 entries in game/, over 48 MiB of game files, or a
// game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoDir, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): number {
  const bytes = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), bytes);
  return bytes.length;
}

// Count what was copied, so a local run shows the entry's shape at a glance.
function treeSummary(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = treeSummary(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

copyEntryTree();
try {
  const dossierBytes = writeDossier();
  const game = treeSummary(join(outputDir, 'game'));
  const shots = treeSummary(join(outputDir, 'screenshots'));
  console.log(
    `SUNGAI API handed in: game/ ${game.files} files (${game.bytes} bytes), `
    + `screenshots/ ${shots.files} files (${shots.bytes} bytes), `
    + `dossier.json ${dossierBytes} bytes -> ${outputDir}`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused (${err.limit ?? 'rule'}): ${err.message}`);
    console.error('Fix the entry so it fits the caps, then run main.ts again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
