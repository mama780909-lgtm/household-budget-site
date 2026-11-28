// Hand-in program for the Household Budget Book entry (Node 22, standard
// library only). The deliverable itself is the static site in app/: plain
// HTML, CSS and ES modules that a browser opens straight from the files,
// with no build step and no network request. This program's only job is to
// hand the site in the way the bounty asks: copy app/ and screenshots/ into
// the output directory and write dossier.json there, using the vendored
// make.fun frontend library. vendor/makefun-frontend.ts stays exactly as
// the kit ships it, because the gate rebuilds the dossier with its own copy
// and compares the two byte for byte.
//
// Run it the way the grader does, with /output as the target, or point
// MAKEFUN_OUTPUT_DIR at a scratch folder to rehearse locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps are the gate's own numbers for this competition: at
// most 4 screenshots of at most 256 KiB each, at most 993 files and
// directories in app/ totalling at most 16 MiB, and a text budget of
// 163840 bytes for the source outline. Passing the same caps here means
// the dossier written now is the one the gate rebuilds later.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'app'), join(outputDir, 'app'), { recursive: true });

const shotsDir = join(outputDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
const localShots = join(repoDir, 'screenshots');
if (existsSync(localShots)) {
  cpSync(localShots, shotsDir, { recursive: true });
}

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`handed in: app/ + screenshots/ + dossier.json (${dossier.length} bytes) in ${outputDir}`);
