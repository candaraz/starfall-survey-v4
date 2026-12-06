import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
// The grader runs with a foreign cwd (the repo is mounted at /bot), so
// cwd-relative paths never resolve there. Root the sources at this
// script's own directory; MAKEFUN_BOT_DIR is an explicit override.
const botDir = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));

function stageHandIn(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameSource = join(botDir, 'game');
  if (existsSync(gameSource)) {
    cpSync(gameSource, join(outputDir, 'game'), { recursive: true });
  }
  const screenshotsSource = join(botDir, 'screenshots');
  if (existsSync(screenshotsSource)) {
    cpSync(screenshotsSource, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    const bytes = buildDossier(outputDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
    writeFileSync(join(outputDir, 'dossier.json'), bytes);
  } catch (error) {
    if (error instanceof DossierError) {
      console.log(`main.ts: no dossier.json written: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

stageHandIn();
writeDossier();
