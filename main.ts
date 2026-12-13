// main.ts — hands Emberline in: copies game/ and screenshots/ to the
// output directory and writes dossier.json with the kit's buildDossier.
// Deterministic: sorted walks, no timestamps, same bytes on every run.

import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  const names = readdirSync(src, { recursive: true })
    .map(String)
    .sort();
  if (names.length === 0) throw new Error(`${part}/ is empty — nothing to hand in`);
  cpSync(src, join(out, part), { recursive: true });
  console.log(`${part}/: ${names.length} entries copied`);
}

const dossier = buildDossier(here, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dossier.json: ${dossier.length} bytes`);
console.log('Emberline handed in. Keep the lanterns lit.');
