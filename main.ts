import { cpSync, readdirSync, statSync, writeFileSync } from 'node:fs'; // writeFileSync lands the dossier
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const baseDir = resolve(new URL('.', import.meta.url).pathname);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'; // the grader mounts /output; local runs override it

const gameSrc = join(baseDir, 'game');
const gameDest = join(outputDir, 'game');
cpSync(gameSrc, gameDest, { recursive: true });

const ssSrc = join(baseDir, 'screenshots');
const ssDest = join(outputDir, 'screenshots');
cpSync(ssSrc, ssDest, { recursive: true });

function sortDir(dir: string) {
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        sortDir(full);
      }
    }
  } catch {}
}

sortDir(gameDest);
sortDir(ssDest);

const dossierBytes = buildDossier(outputDir, { // the judge reads these bytes
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
});
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes); // hand the dossier in beside the game
