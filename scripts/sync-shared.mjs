// Skills install one folder at a time (`npx skills add --skill`, ClawHub), so a skill that runs a shared script needs
// its own copy. The source of each copy is listed here; edit only the source and run `npm run sync`.
// `npm test` fails when a copy differs from its source (tests/check-skills.mjs calls staleCopies()); so does
// `node scripts/sync-shared.mjs --check`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const COPIES = [
  { source: 'skills/youtube-transcript/scripts/transcript.mjs', copy: 'skills/tubetranscript/scripts/transcript.mjs' },
];

// Compare with LF endings: a Windows checkout with core.autocrlf=true has CRLF, the public repository has LF.
const read = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');

export function staleCopies() {
  return COPIES.filter(({ source, copy }) => {
    try { return read(source) !== read(copy); } catch { return true; }
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes('--check')) {
    const stale = staleCopies();
    for (const { source, copy } of stale) console.error(`${copy} differs from ${source}: run npm run sync`);
    if (stale.length) process.exit(1);
    console.log('shared copies ok');
  } else {
    for (const { source, copy } of COPIES) {
      mkdirSync(dirname(join(root, copy)), { recursive: true });
      writeFileSync(join(root, copy), read(source));
      console.log(`${source} -> ${copy}`);
    }
  }
}
